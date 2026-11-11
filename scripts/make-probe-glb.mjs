// 最小 GLB 加载探针生成器（Phase 1，零成本）：
// 用 three 的 GLTFExporter 在 Node 里从一个立方体导出最小 .glb，
// 写到 public/probe/box.glb。再用 GLTFLoader 读回校验（能解析出 1 个 mesh 才算成功）。
// 不下载任何外部模型；若本地生成失败，脚本以非 0 退出并说明原因（不硬上外部下载）。
import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as THREE from 'three';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

// Node 没有 FileReader；GLTFExporter 内部用它读 Blob。给一个最小 polyfill
//（只覆盖本脚本用到的 readAsArrayBuffer / readAsDataURL）。
if (typeof globalThis.FileReader === 'undefined') {
  class NodeFileReader {
    result = null;
    onload = null;
    onerror = null;
    readAsArrayBuffer(blob) {
      blob
        .arrayBuffer()
        .then((buf) => {
          this.result = buf;
          this.onload?.();
          this.onloadend?.();
        })
        .catch(() => this.onerror?.());
    }
    readAsDataURL(blob) {
      blob
        .arrayBuffer()
        .then((buf) => {
          this.result = `data:${blob.type || 'application/octet-stream'};base64,${Buffer.from(buf).toString('base64')}`;
          this.onload?.();
          this.onloadend?.();
        })
        .catch(() => this.onerror?.());
    }
  }
  (globalThis).FileReader = NodeFileReader;
}

const __dirname = dirname(fileURLToPath(import.meta.url));
const OUT = resolve(__dirname, '../public/probe/box.glb');

const scene = new THREE.Scene();
const mesh = new THREE.Mesh(
  new THREE.BoxGeometry(1, 1, 1),
  new THREE.MeshStandardMaterial({ color: 0x22d3ee, roughness: 0.4, metalness: 0.3 }),
);
mesh.name = 'probe-box';
scene.add(mesh);

const exporter = new GLTFExporter();
const arrayBuffer = await exporter.parseAsync(scene, { binary: true });
const bytes = Buffer.from(arrayBuffer);
mkdirSync(dirname(OUT), { recursive: true });
writeFileSync(OUT, bytes);
console.log(`wrote ${OUT} (${bytes.length} bytes, magic=${bytes.subarray(0, 4).toString('latin1')})`);

// 读回校验
const loader = new GLTFLoader();
const gltf = await loader.parseAsync(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength), '');
let meshCount = 0;
gltf.scene.traverse((o) => {
  if (o.isMesh) meshCount += 1;
});
console.log(`round-trip OK: ${meshCount} mesh(es), children=${gltf.scene.children.length}`);
if (meshCount !== 1) {
  console.error('FAIL: 读回的 mesh 数量不是 1');
  process.exit(1);
}
