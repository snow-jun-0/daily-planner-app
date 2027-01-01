package expo.modules.widgetrefresh

import android.appwidget.AppWidgetManager
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent

/** 예약한 시각이 되면 이 앱의 홈 화면 위젯을 모두 새로 그리게 한다 */
class WidgetRefreshReceiver : BroadcastReceiver() {
  override fun onReceive(context: Context, intent: Intent?) {
    val manager = AppWidgetManager.getInstance(context)
    for (info in manager.installedProviders) {
      if (info.provider.packageName != context.packageName) continue
      val ids = manager.getAppWidgetIds(info.provider)
      if (ids.isEmpty()) continue
      context.sendBroadcast(
        Intent(AppWidgetManager.ACTION_APPWIDGET_UPDATE)
          .setComponent(info.provider)
          .putExtra(AppWidgetManager.EXTRA_APPWIDGET_IDS, ids)
      )
    }
  }
}
