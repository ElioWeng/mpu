import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

// 中央全息核心：发光内核 + 线框外壳 + 两道旋转光环
export function HoloCore() {
  const innerRef = useRef<THREE.Mesh>(null);
  const shellRef = useRef<THREE.Mesh>(null);
  const ringARef = useRef<THREE.Mesh>(null);
  const ringBRef = useRef<THREE.Mesh>(null);
  const lightRef = useRef<THREE.PointLight>(null);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (innerRef.current) {
      innerRef.current.rotation.y = t * 0.25;
      innerRef.current.rotation.x = t * 0.12;
      // 呼吸式脉动
      const s = 1 + Math.sin(t * 1.6) * 0.05;
      innerRef.current.scale.setScalar(s);
    }
    if (shellRef.current) {
      shellRef.current.rotation.y = -t * 0.15;
      shellRef.current.rotation.z = t * 0.08;
    }
    if (ringARef.current) {
      ringARef.current.rotation.x = Math.PI / 2.6 + Math.sin(t * 0.4) * 0.12;
      ringARef.current.rotation.y = t * 0.3;
    }
    if (ringBRef.current) {
      ringBRef.current.rotation.x = Math.PI / 1.9 + Math.cos(t * 0.3) * 0.1;
      ringBRef.current.rotation.y = -t * 0.22;
    }
    if (lightRef.current) {
      lightRef.current.intensity = 28 + Math.sin(t * 1.6) * 5;
    }
  });

  return (
    <group position={[0, 2.6, 0]}>
      {/* 发光内核 */}
      <mesh ref={innerRef}>
        <icosahedronGeometry args={[0.85, 2]} />
        <meshStandardMaterial
          color="#0e7490"
          emissive="#22d3ee"
          emissiveIntensity={2.2}
          roughness={0.25}
          metalness={0.1}
        />
      </mesh>
      {/* 线框外壳 */}
      <mesh ref={shellRef}>
        <icosahedronGeometry args={[1.35, 1]} />
        <meshBasicMaterial color="#67e8f9" wireframe transparent opacity={0.35} />
      </mesh>
      {/* 两道旋转光环 */}
      <mesh ref={ringARef}>
        <torusGeometry args={[2.1, 0.03, 8, 80]} />
        <meshBasicMaterial color="#22d3ee" transparent opacity={0.7} />
      </mesh>
      <mesh ref={ringBRef}>
        <torusGeometry args={[2.5, 0.02, 8, 80]} />
        <meshBasicMaterial color="#a78bfa" transparent opacity={0.45} />
      </mesh>
      <pointLight ref={lightRef} color="#22d3ee" intensity={28} distance={20} decay={1.6} />
      {/* 底座光柱 */}
      <mesh position={[0, -2.1, 0]}>
        <cylinderGeometry args={[0.5, 1.4, 0.5, 32]} />
        <meshStandardMaterial color="#0f172a" emissive="#164e63" emissiveIntensity={0.8} roughness={0.4} metalness={0.6} />
      </mesh>
    </group>
  );
}
