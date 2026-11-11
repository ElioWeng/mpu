import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { PORTAL_RADIUS, ROOMS, roomPosition } from '../lib/rooms';
import { DISTRICTS } from '../lib/world';
import { useNav } from '../store/nav';

// 传送门标签：不使用 drei Html。
// 原因：drei Html 首批挂载时第一个标签会丢渲染（root 未创建），且任何让它重新挂载
// 的尝试都会触发其卸载清理的 removeChild 异常；只让它重新渲染也修不好（root 为 null）。
// 改为每帧把 3D 锚点投影到屏幕坐标，直接写 DOM 按钮的位置：确定性高，无竞态，
// 卸载时只是普通的 container.remove()。
export function PortalLabels() {
  const gl = useThree((s) => s.gl);
  const camera = useThree((s) => s.camera);
  const size = useThree((s) => s.size);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const buttonsRef = useRef<(HTMLButtonElement | null)[]>([]);
  const plazaButtonsRef = useRef<(HTMLButtonElement | null)[]>([]);
  const vecRef = useRef(new THREE.Vector3());
  const anchorRef = useRef(new THREE.Vector3());
  const plazas = DISTRICTS.filter((d) => d.id !== 'central');

  // 创建覆盖层容器 + 8 个按钮（命令式 DOM，不经过 React/drei）
  useEffect(() => {
    const parent = gl.domElement.parentElement;
    if (!parent) return;
    const container = document.createElement('div');
    container.style.cssText =
      'position:absolute;inset:0;overflow:hidden;pointer-events:none;z-index:10;';
    const enterRoom = useNav.getState().enterRoom;
    const enterPlaza = useNav.getState().enterPlaza;
    ROOMS.forEach((room, i) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className =
        'pointer-events-auto flex flex-col items-center gap-0.5 rounded-xl border border-white/20 bg-black/55 px-3 py-1.5 text-white backdrop-blur-md transition-colors hover:border-white/50';
      btn.style.cssText = `position:absolute;left:0;top:0;box-shadow:0 0 18px ${room.color}55;will-change:transform;`;
      const nameZh = document.createElement('span');
      nameZh.className = 'whitespace-nowrap text-sm font-bold leading-none tracking-wide';
      nameZh.textContent = room.nameZh;
      const nameEn = document.createElement('span');
      nameEn.className = 'whitespace-nowrap text-[10px] leading-none tracking-[0.2em] opacity-70';
      nameEn.textContent = room.nameEn;
      btn.append(nameZh, nameEn);
      btn.addEventListener('click', () => enterRoom(room.id));
      container.appendChild(btn);
      buttonsRef.current[i] = btn;
    });
    // 4 个分区广场标签（大厅内传送门，8.5m 处；点击传送到广场）
    plazas.forEach((district, i) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className =
        'pointer-events-auto flex flex-col items-center gap-0.5 rounded-xl border border-white/20 bg-black/55 px-3 py-1.5 text-white backdrop-blur-md transition-colors hover:border-white/50';
      btn.style.cssText = `position:absolute;left:0;top:0;box-shadow:0 0 18px ${district.color}55;will-change:transform;`;
      const nameZh = document.createElement('span');
      nameZh.className = 'whitespace-nowrap text-sm font-bold leading-none tracking-wide';
      nameZh.textContent = `${district.nameZh}广场`;
      const nameEn = document.createElement('span');
      nameEn.className = 'whitespace-nowrap text-[10px] leading-none tracking-[0.2em] opacity-70';
      nameEn.textContent = `${district.nameEn} PLAZA`;
      btn.append(nameZh, nameEn);
      btn.addEventListener('click', () => enterPlaza(district.id));
      container.appendChild(btn);
      plazaButtonsRef.current[i] = btn;
    });
    parent.appendChild(container);
    containerRef.current = container;
    return () => {
      container.remove();
      containerRef.current = null;
      buttonsRef.current = [];
      plazaButtonsRef.current = [];
    };
  }, [gl]);

  // 每帧投影：锚点 = 传送门位置 + 1.4m 高；只在大厅视图显示
  useFrame(() => {
    const container = containerRef.current;
    if (!container) return;
    const nav = useNav.getState();
    const inHub = nav.view === 'hub';
    container.style.display = inHub ? 'block' : 'none';
    if (!inHub) return;
    camera.updateMatrixWorld();
    const { width, height } = size;
    const v = vecRef.current;
    const anchor = anchorRef.current;
    ROOMS.forEach((room, i) => {
      const btn = buttonsRef.current[i];
      if (!btn) return;
      // 锚点 = 传送门中心（高 2.2m）上方 1.4m，与之前 drei Html 的 position=[0, 1.4, 0] 等价
      const [px, py, pz] = roomPosition(room.index, PORTAL_RADIUS);
      anchor.set(px, py + 1.4, pz);
      // 相机空间 z > -0.1 说明锚点在相机后方或太近，隐藏
      v.copy(anchor).applyMatrix4(camera.matrixWorldInverse);
      if (v.z > -0.1) {
        btn.style.visibility = 'hidden';
        return;
      }
      v.copy(anchor).project(camera);
      const x = (v.x * 0.5 + 0.5) * width;
      const y = (-v.y * 0.5 + 0.5) * height;
      // 出视野较多时隐藏，避免半切的标签
      if (x < -80 || x > width + 80 || y < -40 || y > height + 40) {
        btn.style.visibility = 'hidden';
        return;
      }
      // 按距离缩放（约等于之前 distanceFactor=9 的效果），夹在 0.75–1.4 之间
      const dist = camera.position.distanceTo(anchor);
      const scale = Math.min(1.4, Math.max(0.75, 9 / dist));
      btn.style.visibility = 'visible';
      btn.style.left = `${x.toFixed(1)}px`;
      btn.style.top = `${y.toFixed(1)}px`;
      btn.style.transform = `translate(-50%,-50%) scale(${scale.toFixed(3)})`;
    });
    // 分区广场标签：锚点 = 大厅内广场传送门（8.5m 处）上方 1.4m
    plazas.forEach((district, i) => {
      const btn = plazaButtonsRef.current[i];
      if (!btn) return;
      const [px, py, pz] = district.portalPosition;
      anchor.set(px, py + 1.4, pz);
      v.copy(anchor).applyMatrix4(camera.matrixWorldInverse);
      if (v.z > -0.1) {
        btn.style.visibility = 'hidden';
        return;
      }
      v.copy(anchor).project(camera);
      const x = (v.x * 0.5 + 0.5) * width;
      const y = (-v.y * 0.5 + 0.5) * height;
      if (x < -80 || x > width + 80 || y < -40 || y > height + 40) {
        btn.style.visibility = 'hidden';
        return;
      }
      const dist = camera.position.distanceTo(anchor);
      const scale = Math.min(1.4, Math.max(0.75, 9 / dist));
      btn.style.visibility = 'visible';
      btn.style.left = `${x.toFixed(1)}px`;
      btn.style.top = `${y.toFixed(1)}px`;
      btn.style.transform = `translate(-50%,-50%) scale(${scale.toFixed(3)})`;
    });
  });

  return null;
}
