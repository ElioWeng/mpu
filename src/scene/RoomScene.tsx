import { useEffect } from 'react';
import { WORLD_MAP, type RoomSceneProps, type WorldRoomId } from '../lib/world';
import { RoomShell } from '../ui/RoomShell';

// 房间懒加载场景（Phase 1 占位版）
//
// Phase 1 的 25 个房间都没有真实 3D 内景（真实建筑是 Phase 2 的事），
// 所以这个懒加载模块只挂载 2D 的 RoomShell 占位（名称 + 建设计划），
// 不编造任何功能与数据。Phase 2 起按房间拆分为各自的真实场景模块。
//
// 挂载/卸载证明：外层 div 带 data-room-scene={roomId} 标记——
// 进入房间时挂载、返回大厅时卸载（见 src/scene/roomScenes.test.tsx 与
// Playwright 验证脚本）。R3F 场景的 GPU 资源释放（dispose）随 Phase 2
// 的真实 3D 场景一并落地；当前模块不持有任何 WebGL 资源。

export function RoomScene({ roomId }: RoomSceneProps) {
  const room = WORLD_MAP[roomId];

  // 卸载时清理（当前无 WebGL 资源；Phase 2 在此加 dispose 兜底）
  useEffect(() => {
    return () => {
      // 占位场景无 GPU 资源需要释放
    };
  }, []);

  if (!room) return null;

  return (
    <div data-room-scene={roomId} data-testid={`room-scene-${roomId}`} className="contents">
      <RoomShell room={room} />
    </div>
  );
}

export default RoomScene;
export type { WorldRoomId };
