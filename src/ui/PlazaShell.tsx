import { useEffect } from 'react';
import { useNav } from '../store/nav';
import { DISTRICT_MAP, roomsOfDistrict, type DistrictId } from '../lib/world';

// 分区广场占位壳（Phase 1）：
// 广场本身只有程序化几何体（圆盘 + 传送门桩，见 DistrictPlaza），
// 没有真实建筑；本面板列出本区已注册的房间与开放状态。
// hidden 的房间不在此列出（未发现前不在地图上显示）；
// 走廊真实几何体是 Phase 3 的事，此处明确标注 NOT IMPLEMENTED。

export function PlazaShell({ district }: { district: DistrictId }) {
  const returnToHub = useNav((s) => s.returnToHub);
  const enterRoom = useNav((s) => s.enterRoom);
  const def = DISTRICT_MAP[district];
  const rooms = roomsOfDistrict(district).filter((r) => r.permission !== 'hidden');
  const hiddenCount = roomsOfDistrict(district).length - rooms.length;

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
            style={{ backgroundColor: def.color, boxShadow: `0 0 14px ${def.color}` }}
          />
          <span className="rounded-full border border-cyan-300/40 bg-cyan-400/10 px-2.5 py-0.5 text-xs font-bold text-cyan-300">
            分区广场 · Phase 1
          </span>
        </div>
        <h2 className="mt-4 text-2xl font-bold text-white sm:text-3xl">
          {def.nameZh}广场
          <span className="ml-3 text-sm font-normal tracking-[0.25em] text-white/50">
            {def.nameEn} PLAZA
          </span>
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-white/70">
          {def.nameZh}的 {rooms.length} 个房间已在世界注册表登记。广场几何体为程序化占位；
          通往大厅的走廊真实几何体尚未建设（Phase 3，NOT IMPLEMENTED），现阶段往返只用传送。
        </p>

        <div className="mt-5 space-y-2">
          {rooms.map((room) => (
            <button
              key={room.id}
              type="button"
              onClick={() => enterRoom(room.id)}
              className="flex w-full items-center gap-3 rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-left transition-colors hover:bg-white/10"
            >
              <span
                className="inline-block h-2.5 w-2.5 shrink-0 rounded-full"
                style={{ backgroundColor: room.color }}
              />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-bold text-white">{room.nameZh}</span>
                <span className="block truncate text-xs text-white/50">{room.tagline}</span>
              </span>
              <span className="shrink-0 rounded-full border border-slate-300/40 bg-slate-400/10 px-2 py-0.5 text-[11px] font-bold text-slate-300">
                未开放
              </span>
            </button>
          ))}
        </div>
        {hiddenCount > 0 && (
          <p className="mt-3 text-xs leading-relaxed text-white/45">
            本区另有 {hiddenCount} 个未发现的隐藏空间（Phase 8 发现机制），发现前不在此列出。
          </p>
        )}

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
