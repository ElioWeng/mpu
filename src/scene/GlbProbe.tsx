import { Component, type ReactNode } from 'react';
import { useRef, useEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import * as THREE from 'three';

// 最小 GLB 加载探针（Phase 1，零成本）：
// 加载 public/probe/box.glb（本地 GLTFExporter 从立方体导出，见 scripts/make-probe-glb.mjs），
// 渲染为一个缓慢旋转的小立方体；加载成功后在 window 上写标记
// window.__mpuGlbProbe = 'loaded'，供 Playwright 探针测试读取。
// 加载失败时由 ProbeErrorBoundary 捕获并写 'error'，绝不拖垮整个大厅。

declare global {
  interface Window {
    __mpuGlbProbe?: string;
  }
}

function ProbeModel({ position }: { position: [number, number, number] }) {
  const { scene } = useGLTF('/probe/box.glb');
  const ref = useRef<THREE.Group>(null);

  useEffect(() => {
    window.__mpuGlbProbe = 'loaded';
    return () => {
      window.__mpuGlbProbe = undefined;
    };
  }, []);

  useFrame((_, delta) => {
    if (ref.current) ref.current.rotation.y += delta * 0.5;
  });

  return (
    <group ref={ref} position={position} scale={0.8}>
      <primitive object={scene} />
    </group>
  );
}

class ProbeErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch() {
    window.__mpuGlbProbe = 'error';
  }

  render() {
    return this.state.failed ? null : this.props.children;
  }
}

/** 探针立方体放在出生点正前方视野内 [-1.2, 1.0, 5.5]：
 * 出生点 [0, 2.2, 9.5] 朝 -Z 看，探针偏左约 17°、俯约 16°，
 * 在 60° 视场内，探针截图 glb-probe-desktop.png 能直接看见立方体
 * （审查 M3：原位置 [-3.2, 0.8, 6.8] 偏左约 50°，在视野外，截图看不见）。
 * 只在 ?probe=glb 时挂载，不影响正常大厅画面。 */
export function GlbProbe() {
  return (
    <ProbeErrorBoundary>
      <ProbeModel position={[-1.2, 1.0, 5.5]} />
    </ProbeErrorBoundary>
  );
}
