import { describe, expect, it } from 'vitest';
import {
  DISTRICTS,
  EXPECTED_DISTRICTS,
  WORLD_MAP,
  WORLD_ROOMS,
  roomsOfDistrict,
  validateWorld,
  visibleRooms,
} from './world';
import { ROOMS } from './rooms';

describe('世界注册表（world.ts）', () => {
  it('恰好 25 个房间，含 main-hub，id 唯一', () => {
    expect(WORLD_ROOMS).toHaveLength(25);
    const ids = WORLD_ROOMS.map((r) => r.id);
    expect(new Set(ids).size).toBe(25);
    expect(ids).toContain('main-hub');
  });

  it('5 个区全部注册，中央区 9 空间、其余 4 区共 16 个新房间', () => {
    expect(DISTRICTS).toHaveLength(5);
    expect(roomsOfDistrict('central')).toHaveLength(8); // main-hub 不计在内
    expect(roomsOfDistrict('living')).toHaveLength(4);
    expect(roomsOfDistrict('entertainment')).toHaveLength(5);
    expect(roomsOfDistrict('intelligence')).toHaveLength(6);
    expect(roomsOfDistrict('world')).toHaveLength(1); // 世界区仅 living-world，按 Ma 规格
  });

  it('25 个房间的 district 逐项与期望分区表一致（与 validateWorld 共用同一张表）', () => {
    expect(Object.keys(EXPECTED_DISTRICTS)).toHaveLength(25);
    for (const room of WORLD_ROOMS) {
      expect(room.district, `房间 ${room.id}`).toBe(EXPECTED_DISTRICTS[room.id]);
    }
  });

  it('自检 validateWorld() 通过；故意破坏的注册表会被抓出', () => {
    expect(() => validateWorld()).not.toThrow();
    // 删一个房间 → 数量不对
    expect(() => validateWorld(WORLD_ROOMS.slice(1))).toThrow(/25/);
    // 改一个旧房间颜色 → 与 rooms.ts 不一致
    const tampered = WORLD_ROOMS.map((r) =>
      r.id === 'music' ? { ...r, color: '#000000' } : r,
    );
    expect(() => validateWorld(tampered)).toThrow(/music/);
    // 改一个 exits 引用 → 无效引用
    const badExit = WORLD_ROOMS.map((r) =>
      r.id === 'lab' ? { ...r, exits: ['no-such-room'] } : r,
    );
    expect(() => validateWorld(badExit)).toThrow(/exits/);
    // 改一个房间的分区 → 期望分区表比对抓出（报错写明期望区与实际区）
    const badDistrict = WORLD_ROOMS.map((r) =>
      r.id === 'builders' ? { ...r, district: 'intelligence' as const } : r,
    );
    expect(() => validateWorld(badDistrict)).toThrow(/builders.*期望 entertainment，实际 intelligence/);
  });

  it('8 个旧房间字段与 rooms.ts 一字不差', () => {
    for (const legacy of ROOMS) {
      const world = WORLD_MAP[legacy.id];
      expect(world.nameEn).toBe(legacy.nameEn);
      expect(world.nameZh).toBe(legacy.nameZh);
      expect(world.color).toBe(legacy.color);
      expect(world.tagline).toBe(legacy.tagline);
      expect(world.plan).toEqual(legacy.plan);
      expect(world.district).toBe('central');
      expect(world.permission).toBe('open');
    }
  });

  it('每个房间都有合法颜色、tagline、至少 1 条计划与懒加载 scene', () => {
    for (const room of WORLD_ROOMS) {
      expect(room.nameZh.length).toBeGreaterThan(0);
      expect(room.nameEn.length).toBeGreaterThan(0);
      expect(room.color).toMatch(/^#[0-9a-f]{6}$/i);
      expect(room.tagline.length).toBeGreaterThan(0);
      expect(room.plan.length).toBeGreaterThanOrEqual(1);
      expect(typeof room.scene).toBe('function');
      expect(room.envPreset.length).toBeGreaterThan(0);
    }
  });

  it('新房间除中央区 8 个 open 外全部 locked，仅 vault 为 hidden', () => {
    const news = WORLD_ROOMS.filter((r) => r.id !== 'main-hub' && !ROOMS.some((o) => o.id === r.id));
    expect(news).toHaveLength(16);
    for (const room of news) {
      if (room.id === 'vault') {
        expect(room.permission).toBe('hidden');
      } else {
        expect(room.permission).toBe('locked');
      }
    }
    // hidden 的房间不在可见列表里
    expect(visibleRooms().some((r) => r.id === 'vault')).toBe(false);
    expect(visibleRooms()).toHaveLength(24);
  });

  it('4 个分区广场中心距大厅 24m（20–28m 范围内），方向东/南/西/北', () => {
    const byId = Object.fromEntries(DISTRICTS.map((d) => [d.id, d]));
    const dist = (p: [number, number, number]) => Math.hypot(p[0], p[2]);
    expect(dist(byId.living.plaza)).toBeCloseTo(24);
    expect(dist(byId.entertainment.plaza)).toBeCloseTo(24);
    expect(dist(byId.intelligence.plaza)).toBeCloseTo(24);
    expect(dist(byId.world.plaza)).toBeCloseTo(24);
    expect(byId.living.plaza[0]).toBeGreaterThan(0); // 东 +X
    expect(byId.entertainment.plaza[2]).toBeGreaterThan(0); // 南 +Z
    expect(byId.intelligence.plaza[0]).toBeLessThan(0); // 西 -X
    expect(byId.world.plaza[2]).toBeLessThan(0); // 北 -Z
  });

  it('大厅出生点与 5.5m 圆环不动：main-hub entry 为 [0, 2.2, 9.5]', () => {
    expect(WORLD_MAP['main-hub'].entry.position).toEqual([0, 2.2, 9.5]);
    expect(WORLD_MAP['main-hub'].entry.yaw).toBe(0);
  });

  it('每个房间的 scene loader 能真实加载出组件', async () => {
    for (const room of WORLD_ROOMS) {
      const mod = await room.scene();
      expect(typeof mod.default).toBe('function');
    }
  });
});
