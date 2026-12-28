package expo.modules.yoplayerview

import android.webkit.JavascriptInterface

class YoJsInterface(private val view: YoPlayerView) {
  @JavascriptInterface
  fun onMessage(payload: String) {
    view.emitMessage(payload)
  }

  @JavascriptInterface
  fun notifyMetadata(title: String, author: String, durationMs: Long, thumbnailUrl: String) {
    view.notifyMetadata(title, author, durationMs, thumbnailUrl)
  }

  @JavascriptInterface
  fun notifyProgress(playing: Boolean, positionMs: Long) {
    view.notifyProgress(playing, positionMs)
  }
}
