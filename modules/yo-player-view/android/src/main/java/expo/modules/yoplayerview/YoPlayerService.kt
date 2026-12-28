package expo.modules.yoplayerview

import android.app.Activity
import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.bluetooth.BluetoothDevice
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.content.pm.ServiceInfo
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.media.AudioManager
import android.os.Binder
import android.os.Build
import android.os.IBinder
import android.os.Handler
import android.os.Looper
import android.os.SystemClock
import android.support.v4.media.MediaMetadataCompat
import android.support.v4.media.session.MediaSessionCompat
import android.support.v4.media.session.PlaybackStateCompat
import android.util.Log
import androidx.core.app.NotificationCompat
import androidx.core.content.ContextCompat
import androidx.media.app.NotificationCompat.MediaStyle
import androidx.media.session.MediaButtonReceiver
import java.net.URL
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.cancel
import kotlinx.coroutines.launch

private const val TAG = "YoPlayerService"
private const val NOTIFICATION_ID = 777
private const val CHANNEL_ID = "yo_player_playback"
private const val CHANNEL_NAME = "YoMusic Playback"
private const val FOREGROUND_REASSERT_INTERVAL_MS = 60_000L

class NoisyAudioReceiver(private val onPauseRequested: () -> Unit) : BroadcastReceiver() {
  override fun onReceive(context: Context, intent: Intent) {
    if (intent.action == AudioManager.ACTION_AUDIO_BECOMING_NOISY ||
      intent.action == BluetoothDevice.ACTION_ACL_DISCONNECTED
    ) {
      onPauseRequested()
    }
  }
}

class YoPlayerService : Service() {
  private val binder = YoBinder()
  private val mainHandler = Handler(Looper.getMainLooper())
  private val ioScope = CoroutineScope(SupervisorJob() + Dispatchers.IO)

  private var webView: YoWebView? = null
  private var activityClass: Class<*>? = null
  private var onMediaEvent: ((String) -> Unit)? = null

  private var mediaSession: MediaSessionCompat? = null
  private var notificationManager: NotificationManager? = null
  private var noisyReceiver: NoisyAudioReceiver? = null

  private var lastTitle: String = "YoMusic"
  private var lastAuthor: String = ""
  private var lastDurationMs: Long = 0L
  private var lastThumbnailUrl: String = ""
  private var lastThumbnailBitmap: Bitmap? = null
  private var isPlaying: Boolean = false
  private var lastPositionMs: Long = 0L

  private var lastForegroundAttemptMs: Long = 0L
  private var hasAttemptedForeground: Boolean = false
  private var notificationDismissed: Boolean = false

  inner class YoBinder : Binder() {
    fun getService(): YoPlayerService = this@YoPlayerService
  }

  override fun onBind(intent: Intent): IBinder = binder

  override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
    if (intent?.action == Intent.ACTION_MEDIA_BUTTON) {
      if (mediaSession == null) {
        settleForegroundDeadline()
        stopSelf()
        return START_NOT_STICKY
      }
      if (notificationDismissed) {
        settleForegroundDeadline()
      } else {
        ensureForeground(force = true)
      }
      MediaButtonReceiver.handleIntent(mediaSession, intent)
    }
    return START_NOT_STICKY
  }

  fun initialize(
    view: YoWebView,
    activity: Activity,
    eventEmitter: (String) -> Unit
  ) {
    unregisterNoisyReceiver()
    webView = view
    activityClass = activity.javaClass
    onMediaEvent = eventEmitter

    mediaSession?.setActive(false)
    mediaSession?.release()

    val session = MediaSessionCompat(this, TAG)
    session.setCallback(object : MediaSessionCompat.Callback() {
      override fun onPlay() {
        evalPlayer("window.YoPlayer && window.YoPlayer.play()")
      }

      override fun onPause() {
        evalPlayer("window.YoPlayer && window.YoPlayer.pause()")
      }

      override fun onSeekTo(pos: Long) {
        val seconds = maxOf(0L, pos) / 1000.0
        evalPlayer("window.YoPlayer && window.YoPlayer.seekTo($seconds)")
      }

      override fun onRewind() {
        evalPlayer("window.YoPlayer && window.YoPlayer.seekBy(-10)")
      }

      override fun onFastForward() {
        evalPlayer("window.YoPlayer && window.YoPlayer.seekBy(10)")
      }

      override fun onSkipToPrevious() {
        onMediaEvent?.invoke("{\"type\":\"media-prev\"}")
      }

      override fun onSkipToNext() {
        onMediaEvent?.invoke("{\"type\":\"media-next\"}")
      }

      override fun onStop() {
        evalPlayer("window.YoPlayer && window.YoPlayer.pause()")
        dismissNotification()
      }
    })
    session.isActive = true
    mediaSession = session

    val filter = IntentFilter().apply {
      addAction(AudioManager.ACTION_AUDIO_BECOMING_NOISY)
      addAction(BluetoothDevice.ACTION_ACL_DISCONNECTED)
    }
    val receiver = NoisyAudioReceiver {
      evalPlayer("window.YoPlayer && window.YoPlayer.pause()")
      onMediaEvent?.invoke("{\"type\":\"audio-noisy-pause\"}")
    }
    ContextCompat.registerReceiver(this, receiver, filter, ContextCompat.RECEIVER_NOT_EXPORTED)
    noisyReceiver = receiver

    updatePlaybackState(isPlaying, lastPositionMs)
    applyMetadata()
  }

  private fun evalPlayer(script: String) {
    val target = webView ?: return
    mainHandler.post {
      try {
        target.evaluateJavascript(script, null)
      } catch (e: Exception) {
        Log.w(TAG, "evaluateJavascript failed: ${e.message}")
      }
    }
  }

  private fun unregisterNoisyReceiver() {
    val receiver = noisyReceiver ?: return
    noisyReceiver = null
    try {
      unregisterReceiver(receiver)
    } catch (_: IllegalArgumentException) {
      // Already unregistered.
    }
  }

  private fun ensureNotificationManager() {
    if (notificationManager != null) return
    val channel = NotificationChannel(
      CHANNEL_ID,
      CHANNEL_NAME,
      NotificationManager.IMPORTANCE_LOW
    ).apply {
      lockscreenVisibility = Notification.VISIBILITY_PUBLIC
    }
    val manager = getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
    manager.createNotificationChannel(channel)
    notificationManager = manager
  }

  private fun getContentIntent(): PendingIntent? {
    val cls = activityClass ?: return null
    val launchIntent = Intent(this, cls).apply {
      flags = Intent.FLAG_ACTIVITY_CLEAR_TOP or Intent.FLAG_ACTIVITY_SINGLE_TOP
    }
    return PendingIntent.getActivity(
      this,
      0,
      launchIntent,
      PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
    )
  }

  private fun buildNotification(): Notification {
    val session = mediaSession!!
    val playPauseIntent = MediaButtonReceiver.buildMediaButtonPendingIntent(
      this,
      PlaybackStateCompat.ACTION_PLAY_PAUSE
    )
    val prevIntent = MediaButtonReceiver.buildMediaButtonPendingIntent(
      this,
      PlaybackStateCompat.ACTION_SKIP_TO_PREVIOUS
    )
    val nextIntent = MediaButtonReceiver.buildMediaButtonPendingIntent(
      this,
      PlaybackStateCompat.ACTION_SKIP_TO_NEXT
    )
    val rewindIntent = MediaButtonReceiver.buildMediaButtonPendingIntent(
      this,
      PlaybackStateCompat.ACTION_REWIND
    )
    val forwardIntent = MediaButtonReceiver.buildMediaButtonPendingIntent(
      this,
      PlaybackStateCompat.ACTION_FAST_FORWARD
    )

    val builder = NotificationCompat.Builder(this, CHANNEL_ID)
      .setSmallIcon(R.drawable.ic_yo_notification)
      .setLargeIcon(lastThumbnailBitmap)
      .setContentTitle(lastTitle.ifBlank { "YoMusic" })
      .setContentText(lastAuthor)
      .setContentIntent(getContentIntent())
      .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
      .setOnlyAlertOnce(true)
      .setOngoing(isPlaying)
      .addAction(R.drawable.ic_skip_previous, "Previous", prevIntent)
      .addAction(
        if (isPlaying) R.drawable.ic_pause else R.drawable.ic_play,
        if (isPlaying) "Pause" else "Play",
        playPauseIntent
      )
      .addAction(R.drawable.ic_skip_next, "Next", nextIntent)
      .addAction(android.R.drawable.ic_media_rew, "Rewind", rewindIntent)
      .addAction(android.R.drawable.ic_media_ff, "Forward", forwardIntent)
      .setStyle(
        MediaStyle()
          .setMediaSession(session.sessionToken)
          .setShowActionsInCompactView(0, 1, 2)
      )

    return builder.build()
  }

  private fun applyMetadata() {
    val session = mediaSession ?: return
    val metadata = MediaMetadataCompat.Builder()
      .putString(MediaMetadataCompat.METADATA_KEY_TITLE, lastTitle.ifBlank { "YoMusic" })
      .putString(MediaMetadataCompat.METADATA_KEY_ARTIST, lastAuthor)
      .putLong(MediaMetadataCompat.METADATA_KEY_DURATION, maxOf(0L, lastDurationMs))
      .apply {
        lastThumbnailBitmap?.let { putBitmap(MediaMetadataCompat.METADATA_KEY_ALBUM_ART, it) }
      }
      .build()
    session.setMetadata(metadata)
  }

  private fun updatePlaybackState(playing: Boolean, positionMs: Long) {
    val session = mediaSession ?: return
    val actions = PlaybackStateCompat.ACTION_PLAY_PAUSE or
      PlaybackStateCompat.ACTION_PLAY or
      PlaybackStateCompat.ACTION_PAUSE or
      PlaybackStateCompat.ACTION_SEEK_TO or
      PlaybackStateCompat.ACTION_REWIND or
      PlaybackStateCompat.ACTION_FAST_FORWARD or
      PlaybackStateCompat.ACTION_SKIP_TO_PREVIOUS or
      PlaybackStateCompat.ACTION_SKIP_TO_NEXT or
      PlaybackStateCompat.ACTION_STOP

    val state = PlaybackStateCompat.Builder()
      .setActions(actions)
      .setState(
        if (playing) PlaybackStateCompat.STATE_PLAYING else PlaybackStateCompat.STATE_PAUSED,
        maxOf(0L, positionMs),
        if (playing) 1.0f else 0.0f
      )
      .build()

    session.setPlaybackState(state)
  }

  private fun startForegroundNow(notification: Notification) {
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
      startForeground(
        NOTIFICATION_ID,
        notification,
        ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK
      )
    } else {
      startForeground(NOTIFICATION_ID, notification)
    }
  }

  private fun ensureForeground(force: Boolean = false) {
    if (mediaSession == null || notificationDismissed) return
    val now = SystemClock.elapsedRealtime()
    if (!force &&
      hasAttemptedForeground &&
      now - lastForegroundAttemptMs < FOREGROUND_REASSERT_INTERVAL_MS
    ) {
      return
    }
    hasAttemptedForeground = true
    lastForegroundAttemptMs = now
    try {
      ensureNotificationManager()
      startForegroundNow(buildNotification())
    } catch (e: Exception) {
      Log.w(TAG, "startForeground failed: ${e.message}")
    }
  }

  private fun postNotification() {
    if (mediaSession == null || notificationDismissed) return
    ensureNotificationManager()
    try {
      notificationManager?.notify(NOTIFICATION_ID, buildNotification())
    } catch (e: Exception) {
      Log.w(TAG, "notify failed: ${e.message}")
    }
  }

  private fun dismissNotification() {
    notificationDismissed = true
    mediaSession?.isActive = false
    stopForeground(STOP_FOREGROUND_REMOVE)
    notificationManager?.cancel(NOTIFICATION_ID)
    lastForegroundAttemptMs = 0L
    hasAttemptedForeground = false
  }

  private fun settleForegroundDeadline() {
    try {
      ensureNotificationManager()
      startForegroundNow(
        NotificationCompat.Builder(this, CHANNEL_ID)
          .setSmallIcon(R.drawable.ic_yo_notification)
          .setContentTitle("YoMusic")
          .build()
      )
      stopForeground(STOP_FOREGROUND_REMOVE)
    } catch (e: Exception) {
      Log.w(TAG, "settleForegroundDeadline failed: ${e.message}")
    }
  }

  fun notifyMetadata(title: String, author: String, durationMs: Long, thumbnailUrl: String) {
    mainHandler.post {
      val thumbChanged = thumbnailUrl != lastThumbnailUrl
      lastTitle = title
      lastAuthor = author
      lastDurationMs = maxOf(0L, durationMs)
      if (thumbChanged) {
        lastThumbnailUrl = thumbnailUrl
        lastThumbnailBitmap = null
      }

      applyMetadata()
      if (isPlaying) {
        ensureForeground()
      }
      postNotification()

      if (thumbChanged && thumbnailUrl.isNotBlank()) {
        val requestedUrl = thumbnailUrl
        ioScope.launch {
          val bitmap = try {
            URL(requestedUrl).openStream().use { BitmapFactory.decodeStream(it) }
          } catch (e: Exception) {
            Log.w(TAG, "thumbnail load failed: ${e.message}")
            null
          } ?: return@launch

          mainHandler.post {
            if (requestedUrl != lastThumbnailUrl) return@post
            lastThumbnailBitmap = bitmap
            applyMetadata()
            postNotification()
          }
        }
      }
    }
  }

  fun notifyProgress(playing: Boolean, positionMs: Long) {
    mainHandler.post {
      val wasPlaying = isPlaying
      isPlaying = playing
      lastPositionMs = maxOf(0L, positionMs)

      updatePlaybackState(playing, lastPositionMs)

      if (playing) {
        if (notificationDismissed) {
          notificationDismissed = false
          mediaSession?.isActive = true
        }
        ensureForeground()
      }

      if (wasPlaying != playing) {
        postNotification()
      }
    }
  }

  override fun onTaskRemoved(rootIntent: Intent?) {
    exit()
    super.onTaskRemoved(rootIntent)
  }

  override fun onDestroy() {
    ioScope.cancel()
    unregisterNoisyReceiver()
    super.onDestroy()
  }

  fun exit() {
    notificationDismissed = false
    unregisterNoisyReceiver()
    stopForeground(STOP_FOREGROUND_REMOVE)
    lastForegroundAttemptMs = 0L
    hasAttemptedForeground = false
    notificationManager?.cancel(NOTIFICATION_ID)
    notificationManager = null
    mediaSession?.isActive = false
    mediaSession?.release()
    mediaSession = null
    stopSelf()
  }
}
