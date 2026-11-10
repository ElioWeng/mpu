import { useNav } from '../store/nav';
import { ROOM_MAP } from '../lib/rooms';

// 进出房间的过渡遮罩：淡入淡出 + 目标提示
export function TransitionOverlay() {
  const transition = useNav((s) => s.transition);
  const pendingRoom = useNav((s) => s.pendingRoom);

  const active = transition !== 'idle';
  const label =
    transition === 'entering' && pendingRoom
      ? `正在进入 ${ROOM_MAP[pendingRoom].nameZh} …`
      : transition === 'leaving'
        ? '正在返回大厅 …'
        : '';

  return (
    <div
      className={`pointer-events-none absolute inset-0 z-40 flex items-center justify-center bg-[#050510] transition-opacity duration-500 ${
        active ? 'opacity-100' : 'opacity-0'
      }`}
      aria-hidden={!active}
    >
      {active && (
        <p className="animate-pulse text-base font-bold tracking-widest text-cyan-200 sm:text-lg">
          {label}
        </p>
      )}
    </div>
  );
}
