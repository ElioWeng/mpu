import { Suspense, useEffect, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Grid, Stars } from '@react-three/drei';
import * as THREE from 'three';
import { useNav } from '../store/nav';
import { PORTAL_RADIUS, ROOMS, roomAngle, roomPosition } from '../lib/rooms';
import { HoloCore } from './HoloCore';
import { RoomPortal } from './RoomPortal';
import { Controls } from './Controls';
import { PortalLabels } from './PortalLabels';
import { DistrictPlaza } from './DistrictPlaza';
import { GlbProbe } from './GlbProbe';

// GLB 探针只在 ?probe=glb 时挂载（默认大厅不带探针，避免污染正常画面）
const GLB_PROBE_ENABLED =
  typeof window !== 'undefined' &&
  new URLSearchParams(window.location.search).get('probe') === 'glb';

// 传送门圆环半径见 lib/rooms.ts 的 PORTAL_RADIUS（5.5m）

interface MainHubProps {
  /** 首帧绘制成功后调用（而非渲染器刚创建时） */
  onReady: () => void;
  /** WebGL 上下文丢失时调用（切后台/内存紧张导致画布变黑） */
  onContextLost: () => void;
}

// 首帧上报器：第一帧渲染完成后才置 sceneReady，避免“渲染器建好了但首帧失败”也算就绪
function FirstFrameReporter({ onReady }: { onReady: () => void }) {
  const reported = useRef(false);
  useFrame(() => {
    if (!reported.current) {
      reported.current = true;
      onReady();
    }
  });
  return null;
}

// 视场角同步：窗口尺寸变化 / 手机旋转时更新 camera.fov（R3F 只自动更新 aspect）
function FovSync() {
  const camera = useThree((s) => s.camera);
  useEffect(() => {
    const update = () => {
      const portrait = window.innerHeight > window.innerWidth;
      const cam = camera as THREE.PerspectiveCamera;
      cam.fov = portrait ? 72 : 60;
      cam.updateProjectionMatrix();
    };
    update();
    window.addEventListener('resize', update);
    window.addEventListener('orientationchange', update);
    return () => {
      window.removeEventListener('resize', update);
      window.removeEventListener('orientationchange', update);
    };
  }, [camera]);
  return null;
}

// 中央大厅 3D 场景：地面网格 + 全息核心 + 8 个传送门 + 星空
export function MainHub({ onReady, onContextLost }: MainHubProps) {
  const quality = useNav((s) => s.quality);
  const enterRoom = useNav((s) => s.enterRoom);

  const dpr: [number, number] =
    quality === 'high' ? [1, 2] : quality === 'medium' ? [1, 1.5] : [1, 1];
  const starCount = quality === 'high' ? 3000 : quality === 'medium' ? 1800 : 800;

  return (
    <Canvas
      dpr={dpr}
      camera={{ fov: 60, near: 0.1, far: 140, position: [0, 2.2, 9.5] }}
      gl={{ antialias: true, powerPreference: 'high-performance' }}
      onCreated={({ gl }) => {
        gl.domElement.addEventListener('webglcontextlost', (e) => {
          e.preventDefault();
          onContextLost();
        });
      }}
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
        {/* 4 个分区广场（程序化几何体；大厅→广场的走廊真实几何体是 Phase 3，NOT IMPLEMENTED） */}
        <DistrictPlaza />
        {GLB_PROBE_ENABLED && <GlbProbe />}
        <Stars radius={70} depth={40} count={starCount} factor={3.2} saturation={0.4} fade speed={0.6} />
        <Controls />
        <PortalLabels />
        <FovSync />
        <FirstFrameReporter onReady={onReady} />
      </Suspense>
    </Canvas>
  );
}
