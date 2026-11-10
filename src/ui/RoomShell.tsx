import { useEffect } from 'react';
import { useNav } from '../store/nav';
import type { RoomDef } from '../lib/rooms';

interface RoomShellProps {
  room: RoomDef;
}

// 房间占位壳：Phase 1 只显示“开发中 + 计划”，不编造任何功能与数据
export function RoomShell({ room }: RoomShellProps) {
  const returnToHub = useNav((s) => s.returnToHub);

  // Esc 返回大厅
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Escape') returnToHub();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [returnToHub]);

  return (
    <div className="absolute inset-0 z-30 flex items-center justify-center bg-[#050510]/72 p-4 backdrop-blur-sm">
      <div className="w-full max-w-lg rounded-3xl border border-white/15 bg-[#0d0d24]/90 p-6 shadow-2xl sm:p-8">
        <div className="flex items-center gap-3">
          <span
            className="inline-block h-3.5 w-3.5 rounded-full"
            style={{ backgroundColor: room.color, boxShadow: `0 0 14px ${room.color}` }}
          />
          <span className="rounded-full border border-amber-300/40 bg-amber-400/10 px-2.5 py-0.5 text-xs font-bold text-amber-300">
            开发中 · Phase 3 建设
          </span>
        </div>
        <h2 className="mt-4 text-2xl font-bold text-white sm:text-3xl">
          {room.nameZh}
          <span className="ml-3 text-sm font-normal tracking-[0.25em] text-white/50">
            {room.nameEn}
          </span>
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-white/70">{room.tagline}</p>

        <div className="mt-5 rounded-2xl border border-white/10 bg-white/5 p-4">
          <p className="text-xs font-bold tracking-widest text-white/50">建设计划</p>
          <ul className="mt-2 space-y-1.5">
            {room.plan.map((item) => (
              <li key={item} className="flex gap-2 text-sm leading-relaxed text-white/85">
                <span className="mt-0.5 shrink-0 text-cyan-300">▸</span>
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        <p className="mt-4 text-xs leading-relaxed text-white/45">
          这里还没有真实功能——在功能真正上线之前，不会显示任何假数据或假界面。
        </p>

        <button
          type="button"
          onClick={returnToHub}
          className="mt-6 w-full rounded-2xl bg-cyan-400 py-3 text-base font-bold text-black transition-colors hover:bg-cyan-300"
        >
          ← 返回大厅
        </button>
        <p className="mt-3 text-center text-xs text-white/40">也可以按 Esc 键返回大厅</p>
      </div>
    </div>
  );
}
