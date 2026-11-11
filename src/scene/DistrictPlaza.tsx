import { useState } from 'react';
import type { ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import { DISTRICTS, roomsOfDistrict, type WorldRoomDef } from '../lib/world';
import { useNav } from '../store/nav';
import { pointerDrag } from './pointerState';

// 分区广场程序化几何体（Phase 1）：
// 每个广场 = 地面圆盘 + 发光环 + 中央光柱 + 本区房间的传送门桩。
// 传送门桩可点击进入对应房间（Phase 1 用传送，复用 1.0 的镜头飞行）。
//
// NOT IMPLEMENTED（明确标注，不伪装）：
// - 大厅 → 广场的走廊真实几何体（Phase 3 才建）；广场之间也没有可行走的连接。
// - 房间建筑本身（Phase 2 才建）；传送门桩只是“已注册房间”的占位标记。
// - 碰撞检测（Phase 3）；广场上目前可以自由走出边界（相机在广场视图下锁定，
//   实际走不到广场上——进入广场即锁定视角，只显示 PlazaShell 面板）。

function PlazaPortalPile({ room, plazaCenter }: { room: WorldRoomDef; plazaCenter: [number, number, number] }) {
  const [hovered, setHovered] = useState(false);
  const enterRoom = useNav((s) => s.enterRoom);
  const [px, , pz] = room.position;
  // +Z 朝向广场中心
  const rotationY = Math.atan2(plazaCenter[0] - px, plazaCenter[2] - pz);

  const handleClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    if (pointerDrag.moved) return;
    enterRoom(room.id);
  };

  return (
    <group position={[px, 2.2, pz]} rotation={[0, rotationY, 0]} scale={hovered ? 1.12 : 1}>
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
        <torusGeometry args={[0.6, 0.05, 12, 48]} />
        <meshStandardMaterial
          color={room.color}
          emissive={room.color}
          emissiveIntensity={hovered ? 2.4 : 1.4}
          roughness={0.3}
          metalness={0.4}
        />
      </mesh>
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
        <circleGeometry args={[0.52, 32]} />
        <meshBasicMaterial
          color={room.color}
          transparent
          opacity={hovered ? 0.32 : 0.16}
          side={THREE.DoubleSide}
          depthWrite={false}
        />
      </mesh>
      <mesh position={[0, -1.28, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.46, 0.64, 32]} />
        <meshBasicMaterial color={room.color} transparent opacity={0.35} side={THREE.DoubleSide} />
      </mesh>
    </group>
  );
}

export function DistrictPlaza() {
  const districts = DISTRICTS.filter((d) => d.id !== 'central');
  return (
    <group>
      {districts.map((district) => {
        const [cx, , cz] = district.plaza;
        const rooms = roomsOfDistrict(district.id).filter((r) => r.permission !== 'hidden');
        return (
          <group key={district.id}>
            {/* 广场圆盘 */}
            <mesh rotation={[-Math.PI / 2, 0, 0]} position={[cx, 0.01, cz]}>
              <circleGeometry args={[7, 48]} />
              <meshStandardMaterial color="#0d0d26" roughness={0.85} metalness={0.25} />
            </mesh>
            {/* 广场发光环 */}
            <mesh rotation={[-Math.PI / 2, 0, 0]} position={[cx, 0.03, cz]}>
              <ringGeometry args={[6.7, 7, 64]} />
              <meshBasicMaterial color={district.color} transparent opacity={0.5} side={THREE.DoubleSide} />
            </mesh>
            {/* 中央光柱 */}
            <mesh position={[cx, 2.5, cz]}>
              <cylinderGeometry args={[0.18, 0.18, 5, 16, 1, true]} />
              <meshBasicMaterial
                color={district.color}
                transparent
                opacity={0.35}
                side={THREE.DoubleSide}
                depthWrite={false}
              />
            </mesh>
            {/* 中央悬浮体 */}
            <mesh position={[cx, 3.2, cz]}>
              <octahedronGeometry args={[0.55]} />
              <meshStandardMaterial
                color={district.color}
                emissive={district.color}
                emissiveIntensity={1.6}
                roughness={0.3}
                metalness={0.4}
              />
            </mesh>
            {/* 本区房间传送门桩 */}
            {rooms.map((room) => (
              <PlazaPortalPile key={room.id} room={room} plazaCenter={district.plaza} />
            ))}
          </group>
        );
      })}
    </group>
  );
}
