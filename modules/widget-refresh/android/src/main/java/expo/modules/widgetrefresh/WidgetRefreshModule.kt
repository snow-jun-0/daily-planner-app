package expo.modules.widgetrefresh

import android.app.AlarmManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class WidgetRefreshModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("WidgetRefresh")

    // RTC(화면을 깨우지 않음) + 대략적인 알람이라 권한이 필요 없고 배터리를 거의 쓰지 않는다
    Function("schedule") { atMs: Double ->
      appContext.reactContext?.let { context ->
        val alarm = context.getSystemService(Context.ALARM_SERVICE) as AlarmManager
        val pending = PendingIntent.getBroadcast(
          context,
          0,
          Intent(context, WidgetRefreshReceiver::class.java),
          PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )
        alarm.set(AlarmManager.RTC, atMs.toLong(), pending)
      }
      Unit
    }
  }
}
