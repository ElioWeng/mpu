import { useRef, useState } from 'react';
import { Html } from '@react-three/drei';
import type { ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import type { RoomDef } from '../lib/rooms';
import { pointerDrag } from './pointerState';

interface RoomPortalProps {
  room: RoomDef;
  position: [number, number, number];
  /** 圆环朝向：+Z 朝向大厅中心 */
  rotationY: number;
  onEnter: (id: RoomDef['id']) => void;
  /** 标签是否挂载：drei Html 在首批挂载时可能丢渲染，故等场景首帧后再挂标签 */
  showLabel: boolean;
}

// 房间传送门：发光圆环 + 半透明光盘 + 名称标签，点击进入房间
export function RoomPortal({ room, position, rotationY, onEnter, showLabel }: RoomPortalProps) {
  const [hovered, setHovered] = useState(false);
  const groupRef = useRef<THREE.Group>(null);

  const handleClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    // 拖动环视后松开鼠标也会触发 click，这里过滤掉
    if (pointerDrag.moved) return;
    onEnter(room.id);
  };

  return (
    <group
      ref={groupRef}
      position={position}
      rotation={[0, rotationY, 0]}
      scale={hovered ? 1.07 : 1}
    >
      {/* 圆环 */}
      <mesh
        onClick={handleClick}
        onPointerOver={(e) => {
          e.stopPropagation();
          setHovered(true);
          document.body.style.cursor = 'pointer';
        }}
        onPointerOut={() => {
          setHovered(false);
          document.body.style.cursor = 'auto';
        }}
      >
        <torusGeometry args={[0.85, 0.07, 16, 64]} />
        <meshStandardMaterial
          color={room.color}
          emissive={room.color}
          emissiveIntensity={hovered ? 2.4 : 1.4}
          roughness={0.3}
          metalness={0.4}
        />
      </mesh>
      {/* 半透明光盘 */}
      <mesh
        onClick={handleClick}
        onPointerOver={(e) => {
          e.stopPropagation();
          setHovered(true);
          document.body.style.cursor = 'pointer';
        }}
        onPointerOut={() => {
          setHovered(false);
          document.body.style.cursor = 'auto';
        }}
      >
        <circleGeometry args={[0.75, 48]} />
        <meshBasicMaterial
          color={room.color}
          transparent
          opacity={hovered ? 0.32 : 0.16}
          side={THREE.DoubleSide}
          depthWrite={false}
        />
      </mesh>
      {/* 底座 */}
      <mesh position={[0, -1.28, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.66, 0.92, 48]} />
        <meshBasicMaterial color={room.color} transparent opacity={0.35} side={THREE.DoubleSide} />
      </mesh>
      {/* 名称标签（DOM 覆盖层，可点击）；场景首帧后再挂载，绕开 drei Html 首批挂载丢渲染的问题 */}
      {showLabel && (
        <Html position={[0, 1.4, 0]} center distanceFactor={9} zIndexRange={[10, 0]}>
        <button
          type="button"
          onClick={() => onEnter(room.id)}
          className="pointer-events-auto flex flex-col items-center gap-0.5 rounded-xl border border-white/20 bg-black/55 px-3 py-1.5 text-white backdrop-blur-md transition-colors hover:border-white/50"
          style={{ boxShadow: `0 0 18px ${room.color}55` }}
        >
          <span className="whitespace-nowrap text-sm font-bold leading-none tracking-wide">{room.nameZh}</span>
          <span className="whitespace-nowrap text-[10px] leading-none tracking-[0.2em] opacity-70">
            {room.nameEn}
          </span>
        </button>
        </Html>
      )}
    </group>
  );
}
