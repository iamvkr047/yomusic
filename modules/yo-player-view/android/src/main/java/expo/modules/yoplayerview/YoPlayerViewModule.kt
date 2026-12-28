package expo.modules.yoplayerview

import expo.modules.kotlin.functions.Coroutine
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class YoPlayerViewModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("YoPlayerView")

    View(YoPlayerView::class) {
      Events("onLoad", "onMessage")

      Prop("html") { view: YoPlayerView, html: String? ->
        view.setHtmlProp(html)
      }

      Prop("baseUrl") { view: YoPlayerView, baseUrl: String? ->
        view.setBaseUrlProp(baseUrl)
      }

      OnViewDidUpdateProps { view: YoPlayerView ->
        view.reloadIfChanged()
      }

      AsyncFunction("loadHtml") { view: YoPlayerView, html: String, baseUrl: String? ->
        view.loadHtml(html, baseUrl ?: DEFAULT_BASE_URL)
      }

      AsyncFunction("executeJavaScript") Coroutine { view: YoPlayerView, script: String ->
        return@Coroutine view.webView.eval(script)
      }

      OnViewDestroys { view: YoPlayerView ->
        view.destroyPlayer()
      }
    }
  }
}
