import { describe, expect, it, beforeEach } from 'vitest';
import { useNav, detectDefaultQuality } from './nav';
import { ROOMS } from '../lib/rooms';

function resetNav() {
  useNav.setState({
    view: 'hub',
    transition: 'idle',
    pendingRoom: null,
    quality: 'high',
    moveVector: { x: 0, y: 0 },
  });
}

describe('导航 store（useNav）', () => {
  beforeEach(resetNav);

  it('初始状态：在大厅、无过渡、画质为 high/medium/low 之一', () => {
    const s = useNav.getState();
    expect(s.view).toBe('hub');
    expect(s.transition).toBe('idle');
    expect(s.pendingRoom).toBeNull();
    expect(['high', 'medium', 'low']).toContain(s.quality);
  });

  it('enterRoom → entering，finishEntering → 进入房间', () => {
    const s = useNav.getState();
    s.enterRoom('music');
    expect(useNav.getState().transition).toBe('entering');
    expect(useNav.getState().pendingRoom).toBe('music');
    expect(useNav.getState().view).toBe('hub'); // 过渡完成前仍在大厅
    useNav.getState().finishEntering();
    expect(useNav.getState().view).toBe('music');
    expect(useNav.getState().transition).toBe('idle');
    expect(useNav.getState().pendingRoom).toBeNull();
  });

  it('returnToHub → leaving，finishLeaving → 回到大厅', () => {
    const s = useNav.getState();
    s.enterRoom('lab');
    useNav.getState().finishEntering();
    expect(useNav.getState().view).toBe('lab');
    useNav.getState().returnToHub();
    expect(useNav.getState().transition).toBe('leaving');
    useNav.getState().finishLeaving();
    expect(useNav.getState().view).toBe('hub');
    expect(useNav.getState().transition).toBe('idle');
  });

  it('过渡进行中再次 enterRoom / returnToHub 会被忽略', () => {
    const s = useNav.getState();
    s.enterRoom('music');
    useNav.getState().enterRoom('lab');
    expect(useNav.getState().pendingRoom).toBe('music');
    useNav.getState().returnToHub();
    expect(useNav.getState().transition).toBe('entering');
  });

  it('在大厅时 returnToHub 不做任何事', () => {
    useNav.getState().returnToHub();
    expect(useNav.getState().view).toBe('hub');
    expect(useNav.getState().transition).toBe('idle');
  });

  it('finishEntering / finishLeaving 带 transition 守卫：状态不对时是空操作', () => {
    // idle 时调用 finishEntering 不应切视图
    useNav.getState().finishEntering();
    expect(useNav.getState().view).toBe('hub');
    // idle 时调用 finishLeaving 不应切视图
    useNav.setState({ view: 'music', transition: 'idle', pendingRoom: null });
    useNav.getState().finishLeaving();
    expect(useNav.getState().view).toBe('music');
  });

  it('setQuality / setMoveVector 正常更新', () => {
    const s = useNav.getState();
    s.setQuality('low');
    expect(useNav.getState().quality).toBe('low');
    s.setMoveVector({ x: 0.5, y: -1 });
    expect(useNav.getState().moveVector).toEqual({ x: 0.5, y: -1 });
  });

  it('detectDefaultQuality 返回合法档位', () => {
    expect(['high', 'medium', 'low']).toContain(detectDefaultQuality());
  });
});

describe('导航 store 扩展：广场与 25 房间（2.0 Phase 1）', () => {
  beforeEach(() => {
    useNav.setState({
      view: 'hub',
      plaza: null,
      transition: 'idle',
      pendingRoom: null,
      pendingPlaza: null,
      quality: 'high',
      moveVector: { x: 0, y: 0 },
    });
  });

  it('enterPlaza → entering，finishEntering → 进入广场视图', () => {
    useNav.getState().enterPlaza('living');
    expect(useNav.getState().transition).toBe('entering');
    expect(useNav.getState().pendingPlaza).toBe('living');
    expect(useNav.getState().view).toBe('hub');
    useNav.getState().finishEntering();
    expect(useNav.getState().view).toBe('plaza');
    expect(useNav.getState().plaza).toBe('living');
    expect(useNav.getState().transition).toBe('idle');
  });

  it('中央区没有独立广场：enterPlaza("central") 是空操作', () => {
    useNav.getState().enterPlaza('central');
    expect(useNav.getState().view).toBe('hub');
    expect(useNav.getState().transition).toBe('idle');
  });

  it('从广场返回大厅：returnToHub → finishLeaving → hub 且 plaza 清空', () => {
    useNav.getState().enterPlaza('world');
    useNav.getState().finishEntering();
    expect(useNav.getState().view).toBe('plaza');
    useNav.getState().returnToHub();
    useNav.getState().finishLeaving();
    expect(useNav.getState().view).toBe('hub');
    expect(useNav.getState().plaza).toBeNull();
  });

  it('从广场可以直接进入本区新房间', () => {
    useNav.getState().enterPlaza('entertainment');
    useNav.getState().finishEntering();
    useNav.getState().enterRoom('cinema');
    expect(useNav.getState().pendingRoom).toBe('cinema');
    useNav.getState().finishEntering();
    expect(useNav.getState().view).toBe('cinema');
  });

  it('enterRoom("main-hub") 等价于返回大厅', () => {
    useNav.getState().enterRoom('lab');
    useNav.getState().finishEntering();
    expect(useNav.getState().view).toBe('lab');
    useNav.getState().enterRoom('main-hub');
    expect(useNav.getState().transition).toBe('leaving');
    useNav.getState().finishLeaving();
    expect(useNav.getState().view).toBe('hub');
  });

  it('从大厅可以直接进入新房间（cinema）', () => {
    useNav.getState().enterRoom('cinema');
    useNav.getState().finishEntering();
    expect(useNav.getState().view).toBe('cinema');
  });
});

describe('房间定义（ROOMS）', () => {
  it('恰好 8 个房间，id 唯一', () => {
    expect(ROOMS).toHaveLength(8);
    const ids = ROOMS.map((r) => r.id);
    expect(new Set(ids).size).toBe(8);
  });

  it('每个房间都有中文名、英文名、合法颜色与至少 2 条建设计划', () => {
    for (const room of ROOMS) {
      expect(room.nameZh.length).toBeGreaterThan(0);
      expect(room.nameEn.length).toBeGreaterThan(0);
      expect(room.color).toMatch(/^#[0-9a-f]{6}$/);
      expect(room.plan.length).toBeGreaterThanOrEqual(2);
      expect(room.tagline.length).toBeGreaterThan(0);
    }
  });

  it('包含全部 8 个规划房间', () => {
    const ids = ROOMS.map((r) => r.id).sort();
    expect(ids).toEqual(
      ['ai-core', 'archive', 'automation', 'command', 'lab', 'memory', 'music', 'settings'].sort(),
    );
  });
});
