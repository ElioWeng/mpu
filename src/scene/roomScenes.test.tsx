import { describe, expect, it, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { act, Suspense } from 'react';
import { useNav } from '../store/nav';
import { getRoomSceneComponent } from './roomScenes';
import type { WorldRoomId } from '../lib/world';

// 懒加载挂载/卸载的真实测试：用与 App 相同的机制——
// nav store 驱动 + getRoomSceneComponent() 的 React.lazy 组件 + Suspense。
// 进入房间 → 场景组件挂载（data-room-scene 标记出现）；
// 返回大厅 → 卸载（标记消失）。不 mock import()，加载的是真实 chunk。
function Harness() {
  const view = useNav((s) => s.view);
  if (view === 'hub' || view === 'plaza') return null;
  const Scene = getRoomSceneComponent(view as WorldRoomId);
  return (
    <Suspense fallback={<div>正在加载房间 …</div>}>
      <Scene roomId={view as WorldRoomId} />
    </Suspense>
  );
}

function resetNav() {
  useNav.setState({
    view: 'hub',
    plaza: null,
    transition: 'idle',
    pendingRoom: null,
    pendingPlaza: null,
    quality: 'high',
    moveVector: { x: 0, y: 0 },
  });
}

describe('房间场景懒加载（roomScenes）', () => {
  beforeEach(resetNav);

  it('进入新房间（cinema）后场景挂载，返回大厅后卸载', async () => {
    render(<Harness />);
    expect(screen.queryByTestId('room-scene-cinema')).toBeNull();

    // 直接改 useNav 状态会触发 Harness 重渲染，必须包在 act() 里，
    // 否则 React 报 act() 警告（审查 M5）。
    act(() => {
      useNav.getState().enterRoom('cinema');
      useNav.getState().finishEntering();
    });
    await waitFor(() => {
      expect(screen.getByTestId('room-scene-cinema')).toBeTruthy();
    });
    // 占位壳显示新房间名与“未开放”标识
    expect(screen.getByText('影院')).toBeTruthy();
    expect(screen.getByText(/未开放/)).toBeTruthy();

    act(() => {
      useNav.getState().returnToHub();
      useNav.getState().finishLeaving();
    });
    await waitFor(() => {
      expect(screen.queryByTestId('room-scene-cinema')).toBeNull();
    });
  });

  it('同一房间 id 两次取到的懒加载组件是同一个（缓存稳定，不重复挂载）', () => {
    expect(getRoomSceneComponent('music')).toBe(getRoomSceneComponent('music'));
    expect(getRoomSceneComponent('music')).not.toBe(getRoomSceneComponent('lab'));
  });

  it('进入旧房间（music）同样走懒加载挂载', async () => {
    render(<Harness />);
    act(() => {
      useNav.getState().enterRoom('music');
      useNav.getState().finishEntering();
    });
    await waitFor(() => {
      expect(screen.getByTestId('room-scene-music')).toBeTruthy();
    });
    expect(screen.getByText('音乐厅')).toBeTruthy();
  });
});
