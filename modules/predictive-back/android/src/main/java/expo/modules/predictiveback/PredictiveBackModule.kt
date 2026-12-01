package expo.modules.predictiveback

import androidx.activity.BackEventCompat
import androidx.activity.ComponentActivity
import androidx.activity.OnBackPressedCallback
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

// While JS enables it, this callback sits on top of React Native's own back handling and reports the
// predictive back gesture (progress, cancel, commit) so a sheet can follow it.
class PredictiveBackModule : Module() {
  private var callback: OnBackPressedCallback? = null

  override fun definition() = ModuleDefinition {
    Name("PredictiveBack")

    Events("onBackProgress", "onBackCancelled", "onBackCommitted")

    Function("setEnabled") { enabled: Boolean ->
      val activity = appContext.currentActivity as? ComponentActivity ?: return@Function
      activity.runOnUiThread {
        callback?.remove()
        callback = null
        if (enabled) {
          val cb = object : OnBackPressedCallback(true) {
            override fun handleOnBackStarted(backEvent: BackEventCompat) {
              sendEvent("onBackProgress", mapOf("progress" to 0.0))
            }

            override fun handleOnBackProgressed(backEvent: BackEventCompat) {
              sendEvent("onBackProgress", mapOf("progress" to backEvent.progress.toDouble()))
            }

            override fun handleOnBackCancelled() {
              sendEvent("onBackCancelled")
            }

            override fun handleOnBackPressed() {
              sendEvent("onBackCommitted")
            }
          }
          activity.onBackPressedDispatcher.addCallback(activity, cb)
          callback = cb
        }
      }
    }

    OnDestroy {
      callback?.remove()
      callback = null
    }
  }
}
