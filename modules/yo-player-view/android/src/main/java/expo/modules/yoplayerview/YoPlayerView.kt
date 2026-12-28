package expo.modules.yoplayerview

import android.Manifest
import android.annotation.SuppressLint
import android.app.Activity
import android.content.ActivityNotFoundException
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.content.ServiceConnection
import android.content.pm.ActivityInfo
import android.content.pm.PackageManager
import android.graphics.Bitmap
import android.graphics.Color
import android.net.Uri
import android.os.Build
import android.os.IBinder
import android.os.Message
import android.util.AttributeSet
import android.view.View
import android.view.ViewGroup
import android.webkit.CookieManager
import android.webkit.JsResult
import android.webkit.WebChromeClient
import android.webkit.WebResourceRequest
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.FrameLayout
import androidx.activity.ComponentActivity
import androidx.activity.OnBackPressedCallback
import androidx.core.view.WindowCompat
import androidx.core.view.WindowInsetsCompat
import androidx.core.view.WindowInsetsControllerCompat
import expo.modules.kotlin.AppContext
import expo.modules.kotlin.viewevent.EventDispatcher
import expo.modules.kotlin.views.ExpoView
import kotlinx.coroutines.suspendCancellableCoroutine

internal const val DEFAULT_BASE_URL = "https://com.yomusic.app"

// When the WebView enters fullscreen, it renders into a separate custom view
// that YoWebView's overridden onWindowVisibilityChanged does not cover.
// Wrapping it here keeps fullscreen playback alive in the background.
private class FullscreenContainer(context: Context) : FrameLayout(context) {
  override fun dispatchWindowVisibilityChanged(visibility: Int) {
    super.dispatchWindowVisibilityChanged(VISIBLE)
  }
}

@SuppressLint("SetJavaScriptEnabled")
class YoWebView @JvmOverloads constructor(
  context: Context,
  attrs: AttributeSet? = null,
  defStyleAttr: Int = 0
) : WebView(context, attrs, defStyleAttr) {

  override fun onWindowVisibilityChanged(visibility: Int) {
    super.onWindowVisibilityChanged(VISIBLE)
  }

  // Exiting fullscreen hands the page back to this WebView, which reads the real
  // window visibility; re-assert VISIBLE so a background exit does not pause.
  fun keepPageVisible() {
    onWindowVisibilityChanged(windowVisibility)
  }

  init {
    settings.apply {
      javaScriptEnabled = true
      domStorageEnabled = true
      mediaPlaybackRequiresUserGesture = false
      mixedContentMode = WebSettings.MIXED_CONTENT_ALWAYS_ALLOW
      setSupportMultipleWindows(true)
    }

    val cookieManager = CookieManager.getInstance()
    cookieManager.setAcceptCookie(true)
    cookieManager.setAcceptThirdPartyCookies(this, true)

    // Keep the renderer process at IMPORTANT priority even when backgrounded
    // so Android does not throttle or kill it while playing audio.
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
      setRendererPriorityPolicy(RENDERER_PRIORITY_IMPORTANT, false)
    }

    isFocusable = true
    isFocusableInTouchMode = true
  }

  suspend fun eval(script: String): String? = suspendCancellableCoroutine { cont ->
    post {
      evaluateJavascript(script) { result ->
        if (!cont.isActive) return@evaluateJavascript
        if (result == "null") {
          cont.resume(null, null)
        } else {
          cont.resume(result?.removeSurrounding("\""), null)
        }
      }
    }
  }
}

class YoPlayerView(context: Context, appContext: AppContext) : ExpoView(context, appContext) {
  private val onLoad by EventDispatcher()
  private val onMessage by EventDispatcher()

  private var htmlProp: String? = null
  private var baseUrlProp: String = DEFAULT_BASE_URL
  private var lastLoadedHtml: String? = null
  private var lastLoadedBaseUrl: String? = null

  private var isWindowInBackground = false
  private var customView: View? = null
  private var customViewCallback: WebChromeClient.CustomViewCallback? = null
  private var previousOrientation: Int? = null
  private var fullscreenBackCallback: OnBackPressedCallback? = null
  private var service: YoPlayerService? = null
  private var serviceConnection: ServiceConnection? = null

  companion object {
    private const val REQUEST_POST_NOTIFICATIONS = 102
    private var notificationPermissionRequested = false
    private var activeServiceConnection: ServiceConnection? = null
  }

  private val currentActivity: Activity?
    get() = appContext.activityProvider?.currentActivity

  internal val webView: YoWebView = YoWebView(context).apply {
    layoutParams = LayoutParams(LayoutParams.MATCH_PARENT, LayoutParams.MATCH_PARENT)
    setBackgroundColor(Color.BLACK)

    webViewClient = object : WebViewClient() {
      override fun onPageStarted(view: WebView, url: String, favicon: Bitmap?) {
        super.onPageStarted(view, url, favicon)
        evaluateJavascript("window.YoPlayerBackground = $isWindowInBackground;", null)
      }

      override fun onPageFinished(view: WebView, url: String) {
        super.onPageFinished(view, url)
        onLoad(mapOf("url" to url))
      }

      override fun shouldOverrideUrlLoading(
        view: WebView,
        request: WebResourceRequest
      ): Boolean {
        val url = request.url.toString()
        if (isAllowedInternalUrl(request.url, request.isForMainFrame)) {
          return false
        }
        openExternalUrl(url)
        return true
      }
    }

    webChromeClient = object : WebChromeClient() {
      override fun getDefaultVideoPoster(): Bitmap {
        return Bitmap.createBitmap(intArrayOf(Color.BLACK), 1, 1, Bitmap.Config.ARGB_8888)
      }

      override fun onJsBeforeUnload(
        view: WebView,
        url: String,
        message: String,
        result: JsResult
      ): Boolean {
        result.confirm()
        return true
      }

      override fun onCreateWindow(
        view: WebView,
        isDialog: Boolean,
        isUserGesture: Boolean,
        resultMsg: Message?
      ): Boolean {
        val hitUrl = view.hitTestResult.extra
        if (!hitUrl.isNullOrBlank()) {
          openExternalUrl(hitUrl)
          return false
        }
        val transport = resultMsg?.obj as? WebView.WebViewTransport ?: return false
        val tempWebView = WebView(view.context).apply {
          webViewClient = object : WebViewClient() {
            override fun shouldOverrideUrlLoading(
              tempView: WebView,
              request: WebResourceRequest
            ): Boolean {
              openExternalUrl(request.url.toString())
              tempView.destroy()
              return true
            }
          }
        }
        transport.webView = tempWebView
        resultMsg.sendToTarget()
        return true
      }

      override fun onShowCustomView(view: View, callback: CustomViewCallback) {
        if (customView != null) {
          callback.onCustomViewHidden()
          return
        }
        customView = view
        customViewCallback = callback
        view.keepScreenOn = true
        val activity = currentActivity ?: return
        if (previousOrientation == null) {
          previousOrientation = activity.requestedOrientation
        }
        activity.requestedOrientation = ActivityInfo.SCREEN_ORIENTATION_SENSOR_LANDSCAPE
        val window = activity.window
        val container = FullscreenContainer(activity)
        container.addView(
          view,
          FrameLayout.LayoutParams(
            ViewGroup.LayoutParams.MATCH_PARENT,
            ViewGroup.LayoutParams.MATCH_PARENT
          )
        )
        (window.decorView as FrameLayout).addView(
          container,
          FrameLayout.LayoutParams(
            ViewGroup.LayoutParams.MATCH_PARENT,
            ViewGroup.LayoutParams.MATCH_PARENT
          )
        )
        val controller = WindowCompat.getInsetsController(window, window.decorView)
        controller.hide(WindowInsetsCompat.Type.systemBars())
        controller.systemBarsBehavior =
          WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE
        registerFullscreenBackCallback(activity)
      }

      override fun onHideCustomView() {
        unregisterFullscreenBackCallback()
        customViewCallback = null
        val fullscreenView = customView
        fullscreenView?.keepScreenOn = false
        customView = null
        val container = fullscreenView?.parent as? ViewGroup
        (container?.parent as? ViewGroup)?.removeView(container)
        this@apply.keepPageVisible()

        val activity = currentActivity ?: return
        activity.requestedOrientation = previousOrientation ?: ActivityInfo.SCREEN_ORIENTATION_PORTRAIT
        previousOrientation = null
        val window = activity.window
        val controller = WindowCompat.getInsetsController(window, window.decorView)
        controller.show(WindowInsetsCompat.Type.systemBars())
        controller.systemBarsBehavior = WindowInsetsControllerCompat.BEHAVIOR_DEFAULT

        this@apply.clearFocus()
        this@apply.requestFocus()
      }
    }
  }

  init {
    setBackgroundColor(Color.BLACK)
    webView.addJavascriptInterface(YoJsInterface(this), "YoPlayerBridge")
    addView(webView)
    initService()
  }

  override fun onAttachedToWindow() {
    super.onAttachedToWindow()
    if (serviceConnection == null) {
      initService()
    }
  }

  private fun initService() {
    val activity = currentActivity ?: return

    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU &&
      !notificationPermissionRequested &&
      activity.checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) !=
      PackageManager.PERMISSION_GRANTED
    ) {
      notificationPermissionRequested = true
      activity.requestPermissions(
        arrayOf(Manifest.permission.POST_NOTIFICATIONS),
        REQUEST_POST_NOTIFICATIONS
      )
    }

    val bindContext = activity.applicationContext
    activeServiceConnection?.let { previous ->
      activeServiceConnection = null
      try {
        bindContext.unbindService(previous)
      } catch (_: IllegalArgumentException) {
        // Already unbound.
      }
    }

    val connection = object : ServiceConnection {
      override fun onServiceConnected(name: ComponentName, binder: IBinder) {
        val yoBinder = binder as YoPlayerService.YoBinder
        val connected = yoBinder.getService()
        service = connected
        val currentAct = currentActivity ?: activity
        connected.initialize(webView, currentAct) { payload ->
          emitMessage(payload)
        }
      }

      override fun onServiceDisconnected(name: ComponentName) {
        service = null
      }
    }

    val intent = Intent(activity, YoPlayerService::class.java)
    try {
      activity.startService(intent)
    } catch (_: Exception) {
      // Background start restrictions; binding below still works.
    }
    bindContext.bindService(intent, connection, Context.BIND_AUTO_CREATE)
    serviceConnection = connection
    activeServiceConnection = connection
  }

  fun notifyMetadata(title: String, author: String, durationMs: Long, thumbnailUrl: String) {
    service?.notifyMetadata(title, author, durationMs, thumbnailUrl)
  }

  fun notifyProgress(playing: Boolean, positionMs: Long) {
    service?.notifyProgress(playing, positionMs)
  }

  // Track real window visibility on the container while YoWebView keeps
  // reporting VISIBLE to Chromium so playback continues in the background.
  override fun onWindowVisibilityChanged(visibility: Int) {
    super.onWindowVisibilityChanged(visibility)
    val inBackground = windowVisibility != View.VISIBLE
    if (inBackground == isWindowInBackground) {
      return
    }
    isWindowInBackground = inBackground
    webView.evaluateJavascript("window.YoPlayerBackground = $isWindowInBackground;", null)
  }

  fun setHtmlProp(html: String?) {
    htmlProp = html
  }

  fun setBaseUrlProp(baseUrl: String?) {
    baseUrlProp = if (baseUrl.isNullOrBlank()) DEFAULT_BASE_URL else baseUrl
  }

  fun reloadIfChanged() {
    val html = htmlProp ?: return
    if (html == lastLoadedHtml && baseUrlProp == lastLoadedBaseUrl) {
      return
    }
    loadHtml(html, baseUrlProp)
  }

  fun loadHtml(html: String, baseUrl: String = DEFAULT_BASE_URL) {
    val resolvedBaseUrl = baseUrl.ifBlank { DEFAULT_BASE_URL }
    lastLoadedHtml = html
    lastLoadedBaseUrl = resolvedBaseUrl
    webView.post {
      webView.loadDataWithBaseURL(resolvedBaseUrl, html, "text/html", "UTF-8", null)
    }
  }

  fun emitMessage(payload: String) {
    onMessage(mapOf("payload" to payload))
  }

  private fun isAllowedInternalUrl(uri: Uri, isForMainFrame: Boolean): Boolean {
    val raw = uri.toString()
    if (raw == "about:blank" || raw.startsWith("data:")) {
      return true
    }
    val host = uri.host?.lowercase() ?: return false
    val baseHost = Uri.parse(baseUrlProp).host?.lowercase()
    if (host == baseHost || host == "com.yomusic.app") {
      return true
    }
    if (!isForMainFrame &&
      (host == "youtube.com" || host == "www.youtube.com" ||
        host == "youtube-nocookie.com" || host == "www.youtube-nocookie.com") &&
      (uri.path?.startsWith("/embed/") == true)
    ) {
      return true
    }
    return false
  }

  private fun openExternalUrl(url: String) {
    val uri = Uri.parse(url)
    val scheme = uri.scheme?.lowercase()
    if (scheme != "http" && scheme != "https") {
      return
    }
    val activity = currentActivity
    val intent = Intent(Intent.ACTION_VIEW, uri).apply {
      if (activity == null) {
        addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
      }
    }
    try {
      (activity ?: context).startActivity(intent)
    } catch (_: ActivityNotFoundException) {
      // No browser available to handle this URL.
    } catch (_: Exception) {
      // Ignore malformed intents or launch restrictions.
    }
  }

  private fun registerFullscreenBackCallback(activity: Activity) {
    unregisterFullscreenBackCallback()
    val componentActivity = activity as? ComponentActivity ?: return
    val callback = object : OnBackPressedCallback(true) {
      override fun handleOnBackPressed() {
        customViewCallback?.onCustomViewHidden()
      }
    }
    componentActivity.onBackPressedDispatcher.addCallback(componentActivity, callback)
    fullscreenBackCallback = callback
  }

  private fun unregisterFullscreenBackCallback() {
    fullscreenBackCallback?.remove()
    fullscreenBackCallback = null
  }

  fun destroyPlayer() {
    unregisterFullscreenBackCallback()
    customViewCallback = null
    val fullscreenView = customView
    customView = null
    val container = fullscreenView?.parent as? ViewGroup
    (container?.parent as? ViewGroup)?.removeView(container)
    if (previousOrientation != null) {
      currentActivity?.requestedOrientation = previousOrientation ?: ActivityInfo.SCREEN_ORIENTATION_PORTRAIT
      previousOrientation = null
    }

    try {
      webView.loadUrl("about:blank")
      webView.onPause()
    } catch (_: Exception) {
      // WebView may already be detached or destroyed.
    }

    val connection = serviceConnection ?: return
    serviceConnection = null
    if (activeServiceConnection === connection) {
      activeServiceConnection = null
    }
    try {
      context.applicationContext.unbindService(connection)
    } catch (_: IllegalArgumentException) {
      // Already unbound.
    }
    service = null
  }
}
