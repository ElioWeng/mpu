import { lazy, type ComponentType, type LazyExoticComponent } from 'react';
import type { RoomSceneProps, WorldRoomId } from '../lib/world';

// 房间场景懒加载组件工厂。
//
// 每个房间 id 对应一个缓存的 React.lazy 组件：进入房间时才触发
// import() 加载场景 chunk，离开房间即卸载（App 只在 view 为该房间时
// 才渲染它）。Phase 1 全部房间共用同一个占位场景模块
//（src/scene/RoomScene.tsx）；Phase 2 起把 world.ts 里各房间的
// scene loader 换成各自的真实场景模块，本工厂无需改动。
//
// 注意：lazy() 必须在模块级缓存，不能在渲染函数里每次新建，
// 否则每次渲染都会重新挂载（丢失状态、重复加载）。

const cache = new Map<WorldRoomId, LazyExoticComponent<ComponentType<RoomSceneProps>>>();

export function getRoomSceneComponent(
  id: WorldRoomId,
): LazyExoticComponent<ComponentType<RoomSceneProps>> {
  const hit = cache.get(id);
  if (hit) return hit;
  // 通过 world.ts 的 scene loader 加载，保证注册表是 loader 的唯一来源
  const component = lazy(async () => {
    const { WORLD_MAP } = await import('../lib/world');
    return WORLD_MAP[id].scene();
  });
  cache.set(id, component);
  return component;
}
