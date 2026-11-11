import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { useNav } from '../store/nav';
import { DISTRICT_MAP, WORLD_MAP } from '../lib/world';
import { pointerDrag } from './pointerState';

const SPAWN: [number, number, number] = [0, 2.2, 9.5];
const EYE_HEIGHT = 2.2;
const MOVE_SPEED = 4.5;
const ARENA_RADIUS = 10.2;

function clampAngle(a: number): number {
  return Math.atan2(Math.sin(a), Math.cos(a));
}

/** 目标朝向角：从 from 看向 to 时的 yaw（YXZ 顺序，yaw=0 朝 -Z） */
function yawToTarget(from: [number, number, number], to: [number, number, number]): number {
  const dx = to[0] - from[0];
  const dz = to[2] - from[2];
  return Math.atan2(-dx, -dz);
}

// 第一人称控制器：WASD / 方向键移动 + 拖动鼠标环视 + 虚拟摇杆 + 进出房间镜头飞行
export function Controls() {
  const camera = useThree((s) => s.camera);
  const gl = useThree((s) => s.gl);
  const yawRef = useRef(0);
  const pitchRef = useRef(0);
  const keysRef = useRef<Set<string>>(new Set());
  const draggingRef = useRef(false);
  const lastRef = useRef({ x: 0, y: 0 });
  const dragDistRef = useRef(0);

  // 键盘
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      keysRef.current.add(e.code);
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
        e.preventDefault();
      }
    };
    const up = (e: KeyboardEvent) => {
      keysRef.current.delete(e.code);
    };
    const blur = () => keysRef.current.clear();
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    window.addEventListener('blur', blur);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
      window.removeEventListener('blur', blur);
    };
  }, []);

  // 拖动环视（鼠标与触屏共用 pointer 事件）
  useEffect(() => {
    const el = gl.domElement;
    const onDown = (e: PointerEvent) => {
      draggingRef.current = true;
      dragDistRef.current = 0;
      pointerDrag.moved = false;
      lastRef.current = { x: e.clientX, y: e.clientY };
      el.setPointerCapture(e.pointerId);
    };
    const onMove = (e: PointerEvent) => {
      if (!draggingRef.current) return;
      // 过渡期间锁定环视输入，避免与镜头飞行插值打架；
      // 同时同步 lastRef，否则松锁瞬间会把过渡期间的累计位移一次性算进 yaw
      if (useNav.getState().transition !== 'idle') {
        lastRef.current = { x: e.clientX, y: e.clientY };
        return;
      }
      const dx = e.clientX - lastRef.current.x;
      const dy = e.clientY - lastRef.current.y;
      lastRef.current = { x: e.clientX, y: e.clientY };
      dragDistRef.current += Math.abs(dx) + Math.abs(dy);
      if (dragDistRef.current > 6) pointerDrag.moved = true;
      yawRef.current -= dx * 0.0035;
      pitchRef.current = Math.max(
        -1.45,
        Math.min(1.45, pitchRef.current - dy * 0.0035),
      );
    };
    const onUp = () => {
      draggingRef.current = false;
    };
    el.addEventListener('pointerdown', onDown);
    el.addEventListener('pointermove', onMove);
    el.addEventListener('pointerup', onUp);
    el.addEventListener('pointercancel', onUp);
    return () => {
      el.removeEventListener('pointerdown', onDown);
      el.removeEventListener('pointermove', onMove);
      el.removeEventListener('pointerup', onUp);
      el.removeEventListener('pointercancel', onUp);
    };
  }, [gl]);

  useFrame((_, delta) => {
    const nav = useNav.getState();
    const dt = Math.min(delta, 0.05);
    // 过渡飞行用真实帧间隔（上限 1s）：指数插值本身无超调，大步长也安全；
    // 若像自由移动那样钳制到 0.05，低帧率下模拟时间会远远慢于墙钟时间，定时器到时也飞不到落位点。
    const flightDt = Math.min(delta, 1.0);
    camera.rotation.order = 'YXZ';

    // 过渡动画：镜头飞向传送门 / 广场 / 飞回大厅出生点
    // 目标统一取自世界注册表 world.ts 的 entry（房间）或广场中心（广场）。
    // 注意：大厅→广场、广场→房间之间 Phase 1 只做传送飞行；走廊真实几何体
    // 是 Phase 3 的事（NOT IMPLEMENTED），飞行穿越的空白处不是走廊。
    if (nav.transition === 'entering' && (nav.pendingRoom || nav.pendingPlaza)) {
      let tx: number;
      let tz: number;
      let targetYaw: number;
      if (nav.pendingRoom) {
        const entry = WORLD_MAP[nav.pendingRoom].entry;
        [tx, , tz] = entry.position;
        targetYaw = entry.yaw;
      } else {
        // 广场：停在广场中心朝大厅方向 8m 处（广场半径 7m 的外缘），面向广场中心
        const plaza = DISTRICT_MAP[nav.pendingPlaza!].plaza;
        const len = Math.hypot(plaza[0], plaza[2]) || 1;
        tx = plaza[0] - (plaza[0] / len) * 8;
        tz = plaza[2] - (plaza[2] / len) * 8;
        targetYaw = yawToTarget([tx, EYE_HEIGHT, tz], [plaza[0], EYE_HEIGHT, plaza[2]]);
      }
      // 速率 5.5/s：最远约 24m 的飞行在 2s 内收敛到 0.01m 量级，落位 snap 一定能触发
      const k = 1 - Math.exp(-5.5 * flightDt);
      camera.position.x += (tx - camera.position.x) * k;
      camera.position.z += (tz - camera.position.z) * k;
      camera.position.y += (EYE_HEIGHT - camera.position.y) * k;
      yawRef.current += clampAngle(targetYaw - yawRef.current) * k;
      pitchRef.current += (0 - pitchRef.current) * k;
      // 快到时直接落位，避免过渡结束时停在目标前几十厘米
      if (Math.hypot(tx - camera.position.x, tz - camera.position.z) < 0.08) {
        camera.position.set(tx, EYE_HEIGHT, tz);
        yawRef.current = targetYaw;
        pitchRef.current = 0;
        // 落位即完成过渡（到达驱动）：定时器只是后备，避免低帧率下定时器先到、相机停在半路
        useNav.getState().finishEntering();
      }
      camera.rotation.y = yawRef.current;
      camera.rotation.x = pitchRef.current;
      return;
    }
    if (nav.transition === 'leaving') {
      const k = 1 - Math.exp(-5.5 * flightDt);
      camera.position.x += (SPAWN[0] - camera.position.x) * k;
      camera.position.y += (SPAWN[1] - camera.position.y) * k;
      camera.position.z += (SPAWN[2] - camera.position.z) * k;
      yawRef.current += clampAngle(0 - yawRef.current) * k;
      pitchRef.current += (0 - pitchRef.current) * k;
      // 快到时直接落位到出生点，避免每次落点偏差
      if (
        Math.hypot(
          SPAWN[0] - camera.position.x,
          SPAWN[1] - camera.position.y,
          SPAWN[2] - camera.position.z,
        ) < 0.08
      ) {
        camera.position.set(SPAWN[0], SPAWN[1], SPAWN[2]);
        yawRef.current = 0;
        pitchRef.current = 0;
        // 落位即完成过渡（到达驱动）：定时器只是后备，避免低帧率下定时器先到、相机停在半路
        useNav.getState().finishLeaving();
      }
      camera.rotation.y = yawRef.current;
      camera.rotation.x = pitchRef.current;
      return;
    }

    // 房间内：锁定视角（房间壳是 2D 覆盖层）
    if (nav.view !== 'hub') {
      camera.rotation.y = yawRef.current;
      camera.rotation.x = pitchRef.current;
      return;
    }

    // 大厅自由移动
    const keys = keysRef.current;
    const joy = nav.moveVector;
    let fwd =
      (keys.has('KeyW') || keys.has('ArrowUp') ? 1 : 0) -
      (keys.has('KeyS') || keys.has('ArrowDown') ? 1 : 0) +
      joy.y;
    let str =
      (keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0) -
      (keys.has('KeyA') || keys.has('ArrowLeft') ? 1 : 0) +
      joy.x;
    const len = Math.hypot(fwd, str);
    if (len > 1) {
      fwd /= len;
      str /= len;
    }
    const sin = Math.sin(yawRef.current);
    const cos = Math.cos(yawRef.current);
    // 前进方向 (-sin, 0, -cos)，右方向 (cos, 0, -sin)
    const mx = -sin * fwd + cos * str;
    const mz = -cos * fwd - sin * str;
    camera.position.x += mx * MOVE_SPEED * dt;
    camera.position.z += mz * MOVE_SPEED * dt;
    // 限制在圆形场地内
    const r = Math.hypot(camera.position.x, camera.position.z);
    if (r > ARENA_RADIUS) {
      camera.position.x *= ARENA_RADIUS / r;
      camera.position.z *= ARENA_RADIUS / r;
    }
    camera.position.y = EYE_HEIGHT;
    camera.rotation.y = yawRef.current;
    camera.rotation.x = pitchRef.current;
  });

  return null;
}
