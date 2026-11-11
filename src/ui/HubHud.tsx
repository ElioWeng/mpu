import { useRef, useState } from 'react';
import { useNav, QUALITY_LABEL, type Quality } from '../store/nav';
import { ROOMS } from '../lib/rooms';
import { DISTRICTS } from '../lib/world';

const PLAZAS = DISTRICTS.filter((d) => d.id !== 'central');

const QUALITIES: Quality[] = ['high', 'medium', 'low'];

// 虚拟摇杆（仅触屏显示）：左下角，拖动控制移动方向
function Joystick() {
  const padRef = useRef<HTMLDivElement>(null);
  const [knob, setKnob] = useState({ x: 0, y: 0 });
  const setMoveVector = useNav((s) => s.setMoveVector);
  const activePointer = useRef<number | null>(null);

  const update = (clientX: number, clientY: number) => {
    const pad = padRef.current;
    if (!pad) return;
    const rect = pad.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    let dx = (clientX - cx) / (rect.width / 2);
    let dy = (clientY - cy) / (rect.height / 2);
    const len = Math.hypot(dx, dy);
    if (len > 1) {
      dx /= len;
      dy /= len;
    }
    setKnob({ x: dx * 28, y: dy * 28 });
    // y 取反：向上推 = 前进
    setMoveVector({ x: dx, y: -dy });
  };

  const reset = () => {
    activePointer.current = null;
    setKnob({ x: 0, y: 0 });
    setMoveVector({ x: 0, y: 0 });
  };

  return (
    <div
      ref={padRef}
      className="pointer-events-auto relative h-28 w-28 shrink-0 touch-none rounded-full border border-white/25 bg-white/5 backdrop-blur-md"
      onPointerDown={(e) => {
        // 只在空闲时接管，避免第二根手指抢占第一根手指的摇杆
        if (activePointer.current !== null) return;
        activePointer.current = e.pointerId;
        e.currentTarget.setPointerCapture(e.pointerId);
        update(e.clientX, e.clientY);
      }}
      onPointerMove={(e) => {
        if (activePointer.current === e.pointerId) update(e.clientX, e.clientY);
      }}
      onPointerUp={(e) => {
        // 只响应当前手指的抬起，第二根手指抬起不重置
        if (e.pointerId === activePointer.current) reset();
      }}
      onPointerCancel={(e) => {
        if (e.pointerId === activePointer.current) reset();
      }}
    >
      <div
        className="absolute left-1/2 top-1/2 h-12 w-12 rounded-full border border-white/40 bg-white/25"
        style={{ transform: `translate(calc(-50% + ${knob.x}px), calc(-50% + ${knob.y}px))` }}
      />
    </div>
  );
}

// 大厅 HUD：标题、画质切换、房间快捷导航、操作提示、虚拟摇杆
export function HubHud() {
  const quality = useNav((s) => s.quality);
  const setQuality = useNav((s) => s.setQuality);
  const enterRoom = useNav((s) => s.enterRoom);
  const enterPlaza = useNav((s) => s.enterPlaza);
  const isTouch =
    typeof window !== 'undefined' &&
    (window.matchMedia?.('(pointer: coarse)').matches ?? false);

  return (
    <div className="pointer-events-none absolute inset-0 z-20 flex flex-col justify-between p-4 sm:p-6">
      {/* 顶栏 */}
      <div className="flex items-start justify-between gap-3">
        <div>
          <h1 className="text-base font-bold tracking-[0.18em] text-white sm:text-xl">
            MUSE PERSONAL UNIVERSE
          </h1>
          <p className="mt-1 text-xs text-white/60 sm:text-sm">
            私人 3D 沉浸式 AI 空间 · 2.0 Phase 1 中央大厅
          </p>
        </div>
        {/* 画质切换 */}
        <div className="pointer-events-auto flex shrink-0 rounded-full border border-white/20 bg-black/50 p-1 backdrop-blur-md">
          {QUALITIES.map((q) => (
            <button
              key={q}
              type="button"
              onClick={() => setQuality(q)}
              className={`rounded-full px-2.5 py-1 text-xs transition-colors sm:px-3 ${
                quality === q ? 'bg-cyan-400/90 font-bold text-black' : 'text-white/70 hover:text-white'
              }`}
            >
              {QUALITY_LABEL[q]}
            </button>
          ))}
        </div>
      </div>

      {/* 底栏 */}
      <div className="flex flex-col items-center gap-2">
        {/* 房间快捷导航：竖屏手机视野窄，传送门可能不在初始视野内，点这里直达 */}
        <div className="pointer-events-auto flex max-w-full gap-1.5 overflow-x-auto rounded-full border border-white/15 bg-black/50 p-1.5 backdrop-blur-md">
          {ROOMS.map((room) => (
            <button
              key={room.id}
              type="button"
              onClick={() => enterRoom(room.id)}
              className="flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-xs whitespace-nowrap text-white/85 transition-colors hover:bg-white/15 hover:text-white"
            >
              <span
                className="inline-block h-2 w-2 rounded-full"
                style={{ backgroundColor: room.color }}
              />
              {room.nameZh}
            </button>
          ))}
          {/* 分区广场快捷导航（2.0 Phase 1 新增） */}
          {PLAZAS.map((district) => (
            <button
              key={district.id}
              type="button"
              onClick={() => enterPlaza(district.id)}
              className="flex shrink-0 items-center gap-1.5 rounded-full border border-white/20 px-2.5 py-1 text-xs whitespace-nowrap text-white/85 transition-colors hover:bg-white/15 hover:text-white"
            >
              <span
                className="inline-block h-2 w-2 rounded-full"
                style={{ backgroundColor: district.color }}
              />
              {district.nameZh}广场
            </button>
          ))}
        </div>
        <div className="flex w-full items-end justify-between gap-3">
          {isTouch ? <Joystick /> : <div />}
          <div className="rounded-full border border-white/15 bg-black/50 px-4 py-2 text-center text-[11px] leading-relaxed text-white/70 backdrop-blur-md sm:text-xs">
            {isTouch ? (
              <>拖动屏幕环视 · 左下摇杆移动 · 点击传送门进入房间</>
            ) : (
              <>
                <span className="font-bold text-white/90">WASD</span> 移动 · 拖动鼠标环视 ·
                点击传送门进入房间 · <span className="font-bold text-white/90">Esc</span> 返回大厅
              </>
            )}
          </div>
          {isTouch ? <div className="w-28 shrink-0" /> : null}
        </div>
      </div>
    </div>
  );
}
