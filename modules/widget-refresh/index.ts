import { requireOptionalNativeModule } from 'expo';

const native = requireOptionalNativeModule<{ schedule(atMs: number): void }>('WidgetRefresh');

/** 이 시각(ms)에 홈 화면 위젯을 다시 그리도록 예약한다. 예약은 하나뿐이라 새로 부르면 바뀐다. */
export function scheduleWidgetRefresh(atMs: number): void {
  native?.schedule(atMs);
}
