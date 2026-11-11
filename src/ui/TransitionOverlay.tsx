import { useNav } from '../store/nav';
import { DISTRICT_MAP, WORLD_MAP } from '../lib/world';

// 进出房间/广场的过渡遮罩：淡入淡出 + 目标提示
export function TransitionOverlay() {
  const transition = useNav((s) => s.transition);
  const pendingRoom = useNav((s) => s.pendingRoom);
  const pendingPlaza = useNav((s) => s.pendingPlaza);

  const active = transition !== 'idle';
  let label = '';
  if (transition === 'entering' && pendingRoom) {
    label = `正在进入 ${WORLD_MAP[pendingRoom].nameZh} …`;
  } else if (transition === 'entering' && pendingPlaza) {
    label = `正在进入 ${DISTRICT_MAP[pendingPlaza].nameZh}广场 …`;
  } else if (transition === 'leaving') {
    label = '正在返回大厅 …';
  }

  return (
    <div
      className={`pointer-events-none absolute inset-0 z-40 flex items-center justify-center bg-[#050510] transition-opacity duration-500 ${
        active ? 'opacity-70' : 'opacity-0'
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
