import { Suspense } from 'react';
import { Canvas } from '@react-three/fiber';
import { Grid, Stars } from '@react-three/drei';
import { useNav } from '../store/nav';
import { ROOMS, roomAngle, roomPosition } from '../lib/rooms';
import { HoloCore } from './HoloCore';
import { RoomPortal } from './RoomPortal';
import { Controls } from './Controls';

const PORTAL_RADIUS = 7;

interface MainHubProps {
  onReady: () => void;
}

// 中央大厅 3D 场景：地面网格 + 全息核心 + 8 个传送门 + 星空
export function MainHub({ onReady }: MainHubProps) {
  const quality = useNav((s) => s.quality);
  const enterRoom = useNav((s) => s.enterRoom);

  const dpr: [number, number] =
    quality === 'high' ? [1, 2] : quality === 'medium' ? [1, 1.5] : [1, 1];
  const starCount = quality === 'high' ? 3000 : quality === 'medium' ? 1800 : 800;
  // 竖屏手机视野窄，适当放宽视场角
  const isPortrait =
    typeof window !== 'undefined' && window.innerHeight > window.innerWidth;
  const fov = isPortrait ? 72 : 60;

  return (
    <Canvas
      dpr={dpr}
      camera={{ fov, near: 0.1, far: 140, position: [0, 2.2, 9] }}
      gl={{ antialias: true, powerPreference: 'high-performance' }}
      onCreated={() => onReady()}
      className="!absolute !inset-0"
    >
      <color attach="background" args={['#050510']} />
      <fog attach="fog" args={['#050510', 20, 60]} />
      <ambientLight intensity={0.55} />
      <directionalLight position={[6, 12, 4]} intensity={0.9} />
      <Suspense fallback={null}>
        {/* 地面圆盘 */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]}>
          <circleGeometry args={[11.5, 64]} />
          <meshStandardMaterial color="#0b0b1e" roughness={0.85} metalness={0.25} />
        </mesh>
        {/* 地面网格 */}
        <Grid
          position={[0, 0.02, 0]}
          args={[24, 24]}
          cellSize={1}
          cellThickness={0.6}
          cellColor="#1a1a3a"
          sectionSize={5}
          sectionThickness={1}
          sectionColor="#2e2e66"
          fadeDistance={32}
          fadeStrength={2}
          infiniteGrid
        />
        <HoloCore />
        {ROOMS.map((room) => {
          const pos = roomPosition(room.index, PORTAL_RADIUS);
          // 传送门 +Z 朝向大厅中心
          const rotationY = roomAngle(room.index) + Math.PI;
          return (
            <RoomPortal
              key={room.id}
              room={room}
              position={pos}
              rotationY={rotationY}
              onEnter={enterRoom}
            />
          );
        })}
        <Stars radius={70} depth={40} count={starCount} factor={3.2} saturation={0.4} fade speed={0.6} />
        <Controls />
      </Suspense>
    </Canvas>
  );
}
