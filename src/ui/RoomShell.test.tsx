import { describe, expect, it, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { RoomShell } from './RoomShell';
import { useNav } from '../store/nav';
import { ROOM_MAP } from '../lib/rooms';

describe('RoomShell（房间占位壳）', () => {
  beforeEach(() => {
    useNav.setState({ view: 'hub', transition: 'idle', pendingRoom: null });
  });

  it('显示房间名、开发中标识与建设计划，不编造功能', () => {
    render(<RoomShell room={ROOM_MAP.music} />);
    expect(screen.getByText('音乐厅')).toBeTruthy();
    expect(screen.getByText('MUSIC')).toBeTruthy();
    expect(screen.getByText(/开发中/)).toBeTruthy();
    expect(screen.getByText(/NEON 19 首合法音频/)).toBeTruthy();
    // 明确说明没有假数据
    expect(screen.getByText(/不会显示任何假数据/)).toBeTruthy();
  });

  it('点击“返回大厅”触发 leaving 过渡', () => {
    useNav.setState({ view: 'music', transition: 'idle', pendingRoom: null });
    render(<RoomShell room={ROOM_MAP.music} />);
    fireEvent.click(screen.getByRole('button', { name: /返回大厅/ }));
    expect(useNav.getState().transition).toBe('leaving');
  });

  it('按 Esc 触发 leaving 过渡', () => {
    useNav.setState({ view: 'lab', transition: 'idle', pendingRoom: null });
    render(<RoomShell room={ROOM_MAP.lab} />);
    fireEvent.keyDown(window, { code: 'Escape' });
    expect(useNav.getState().transition).toBe('leaving');
  });
});
