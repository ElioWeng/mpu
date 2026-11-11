// MUSE PERSONAL UNIVERSE 2.0 Phase 1 — 世界注册表（单一事实来源）
//
// 来源：Phase 0 报告 §2.1–2.2。25 个空间 = main-hub（大厅本身，第 0 号）
// + 8 个 1.0 房间 + 16 个新房间（任务书写的“17 个新房间”是笔误：
// 8 + 16 + 1 = 25，名单实际只有 16 个新 id）。
//
// 8 个旧房间的 id / 中文名 / 英文名 / 主题色 / tagline / plan 必须与
// rooms.ts 一字不差——本文件直接从 rooms.ts 导入复用，不复制副本，
// 并用 validateWorld() 在开发期逐字段比对，漂移即报错。
//
// Phase 1 状态说明：
// - 25 个房间全部“已注册”，但除大厅外只有 8 个旧房间有传送门、
//   其余 16 个新房间在 Phase 1 没有真实建筑（真实建筑是 Phase 2 的事）。
// - 进入新房间时显示诚实的 RoomShell 占位（名称 + 计划），不编造功能。
// - 大厅 → 分区广场之间 Phase 1 只做传送；走廊真实几何体是 Phase 3 的事，
//   本文件与场景代码里凡涉及走廊处均明确标 NOT IMPLEMENTED，不伪装成已建成。

import type { ComponentType } from 'react';
import { ROOMS, roomAngle, roomPosition, type RoomId } from './rooms';

// ---------------------------------------------------------------------------
// 类型
// ---------------------------------------------------------------------------

export type DistrictId = 'central' | 'living' | 'entertainment' | 'intelligence' | 'world';

/** 广场伪 id：只用于 exits 引用与导航目标，不是房间 id */
export type PlazaId = 'plaza-living' | 'plaza-entertainment' | 'plaza-intelligence' | 'plaza-world';

export type Permission = 'open' | 'locked' | 'hidden';

export type WorldRoomId =
  | 'main-hub'
  | RoomId
  | 'life-garden'
  | 'finance'
  | 'dream-room'
  | 'explorer'
  | 'cinema'
  | 'arcade'
  | 'creative'
  | 'sound-lab'
  | 'builders'
  | 'agent-city'
  | 'cyber-center'
  | 'world-simulation'
  | 'observatory'
  | 'vault'
  | 'research'
  | 'living-world';

export interface DistrictDef {
  id: DistrictId;
  nameEn: string;
  nameZh: string;
  color: string;
  /** 广场中心相对大厅中心的方向角（弧度；0 = +X 东，逆时针为正） */
  angle: number;
  /** 广场中心世界坐标（大厅外约 20–28m，本文件定稿为 24m） */
  plaza: [number, number, number];
  /** 大厅内通往本广场的传送门位置（方向角 × 8.5m，大厅地面圆盘半径 11.5m 内） */
  portalPosition: [number, number, number];
}

export interface RoomSceneProps {
  roomId: WorldRoomId;
}

export interface WorldRoomDef {
  id: WorldRoomId;
  district: DistrictId;
  nameEn: string;
  nameZh: string;
  color: string;
  tagline: string;
  /** 世界坐标（房间中心） */
  position: [number, number, number];
  /** 长 / 宽 / 高（碰撞与边界用，Phase 3 生效） */
  size: [number, number, number];
  /** 入口传送点：进入房间后相机落位 */
  entry: { position: [number, number, number]; yaw: number };
  /** 可达目标 id：房间 id 或广场伪 id（走廊/传送）。走廊本身 Phase 3 才建，
      Phase 1 的 exits 只表示“传送可达”，不表示走廊已建成。 */
  exits: string[];
  /** 环境预设 id（Phase 7 才有真实预设；Phase 1 只是占位字符串） */
  envPreset: string;
  permission: Permission;
  /** 未完成时显示的建设计划（诚实占位，绝不写成已实现的功能） */
  plan: string[];
  /** 懒加载场景组件。Phase 1 全部房间共用同一个占位场景模块
      （src/scene/RoomScene.tsx，内含 RoomShell）；Phase 2 起按房间拆分。 */
  scene: () => Promise<{ default: ComponentType<RoomSceneProps> }>;
}

// ---------------------------------------------------------------------------
// 分区定义：中央区 + 4 个分区广场
//
// 定稿角度（从大厅中心看，plazaAt 用 [sin a, cos a]）：生活区东（90°）、
// 娱乐区南（0°，+Z 出生点方向）、智能区西（270°）、世界区北（180°）。
// 广场中心距大厅 24m。
// ---------------------------------------------------------------------------

function plazaAt(angle: number, distance: number): [number, number, number] {
  return [Math.sin(angle) * distance, 0, Math.cos(angle) * distance];
}

export const DISTRICTS: DistrictDef[] = [
  {
    id: 'central',
    nameEn: 'CENTRAL',
    nameZh: '中央区',
    color: '#facc15',
    angle: 0,
    plaza: [0, 0, 0], // 中央区没有独立广场，广场即大厅本身
    portalPosition: [0, 0, 0],
  },
  {
    id: 'living',
    nameEn: 'LIVING',
    nameZh: '生活区',
    color: '#4ade80',
    angle: Math.PI / 2, // 东（+X）：plazaAt 用 [sin a, cos a]，a=π/2 时 x=+24
    plaza: plazaAt(Math.PI / 2, 24),
    portalPosition: plazaAt(Math.PI / 2, 8.5),
  },
  {
    id: 'entertainment',
    nameEn: 'ENTERTAINMENT',
    nameZh: '娱乐区',
    color: '#fb7185',
    angle: 0, // 南（+Z，出生点方向）
    plaza: plazaAt(0, 24),
    portalPosition: plazaAt(0, 8.5),
  },
  {
    id: 'intelligence',
    nameEn: 'INTELLIGENCE',
    nameZh: '智能区',
    color: '#22d3ee',
    angle: -Math.PI / 2, // 西（-X）
    plaza: plazaAt(-Math.PI / 2, 24),
    portalPosition: plazaAt(-Math.PI / 2, 8.5),
  },
  {
    id: 'world',
    nameEn: 'WORLD',
    nameZh: '世界区',
    color: '#a78bfa',
    angle: Math.PI, // 北（-Z）
    plaza: plazaAt(Math.PI, 24),
    portalPosition: plazaAt(Math.PI, 8.5),
  },
];

export const DISTRICT_MAP: Record<DistrictId, DistrictDef> = Object.fromEntries(
  DISTRICTS.map((d) => [d.id, d]),
) as Record<DistrictId, DistrictDef>;

export const PLAZA_IDS: PlazaId[] = [
  'plaza-living',
  'plaza-entertainment',
  'plaza-intelligence',
  'plaza-world',
];

export function plazaIdOf(district: DistrictId): PlazaId | null {
  return district === 'central' ? null : (`plaza-${district}` as PlazaId);
}

// ---------------------------------------------------------------------------
// 坐标助手：分区广场周围的房间按圆环分布（复用 1.0 的 roomAngle 模式）
// 广场半径 7m，房间沿圆环分布；入口在房间位置朝广场中心内移 2m 处。
// ---------------------------------------------------------------------------

const PLAZA_RING_RADIUS = 7;

function plazaRoomPosition(
  district: DistrictId,
  index: number,
  count: number,
): [number, number, number] {
  const d = DISTRICT_MAP[district];
  // 偏移半个间隔，避免房间正挡在广场 → 大厅的视线方向上
  const a = d.angle + ((index + 0.5) / count) * Math.PI * 2;
  return [
    d.plaza[0] + Math.sin(a) * PLAZA_RING_RADIUS,
    0,
    d.plaza[2] + Math.cos(a) * PLAZA_RING_RADIUS,
  ];
}

function entryToward(
  pos: [number, number, number],
  target: [number, number, number],
  inset: number,
): { position: [number, number, number]; yaw: number } {
  const dx = target[0] - pos[0];
  const dz = target[2] - pos[2];
  const len = Math.hypot(dx, dz) || 1;
  const position: [number, number, number] = [
    pos[0] + (dx / len) * inset,
    2.2,
    pos[2] + (dz / len) * inset,
  ];
  // yaw=0 朝 -Z；从入口看向目标点的 yaw
  const yaw = Math.atan2(-dx, -dz);
  return { position, yaw };
}

// ---------------------------------------------------------------------------
// 房间注册
// ---------------------------------------------------------------------------

const lazyRoomScene = () => import('../scene/RoomScene');

interface NewRoomSpec {
  id: Exclude<WorldRoomId, 'main-hub' | RoomId>;
  district: Exclude<DistrictId, 'central'>;
  nameEn: string;
  nameZh: string;
  color: string;
  tagline: string;
  size?: [number, number, number];
  envPreset: string;
  permission: Permission;
  plan: string[];
}

// 16 个新房间。permission 说明：
// - locked：已注册、未开放——真实建筑在 Phase 2 建设，在此之前只能看占位壳。
//   锁定不是“需要解锁条件”，只是“还没建好”；Phase 2 建成后改为 open。
// - hidden：仅 vault（保险库）——秘密/隐藏区域，Phase 8 发现机制未建，
//   在此之前不在地图与广场列表上显示。
const NEW_ROOM_SPECS: NewRoomSpec[] = [
  {
    id: 'life-garden',
    district: 'living',
    nameEn: 'LIFE GARDEN',
    nameZh: '生活花园',
    color: '#4ade80',
    tagline: '习惯、日程与生活记录的花园',
    envPreset: 'garden-day',
    permission: 'locked',
    plan: ['习惯打卡与生活记录（Phase 9 Batch B）', '日程与提醒管理', '生活数据统计'],
  },
  {
    id: 'finance',
    district: 'living',
    nameEn: 'FINANCE',
    nameZh: '财务室',
    color: '#fbbf24',
    tagline: '收支、预算与资产一览',
    envPreset: 'finance-clean',
    permission: 'locked',
    plan: ['收支记录与月度预算（Phase 9 Batch B）', '资产与账单总览', '报表与导出'],
  },
  {
    id: 'dream-room',
    district: 'living',
    nameEn: 'DREAM ROOM',
    nameZh: '梦境小屋',
    color: '#c084fc',
    tagline: '梦境、日记与灵感碎片',
    envPreset: 'dream-night',
    permission: 'locked',
    plan: ['梦境与日记记录（Phase 9 Batch E）', '灵感碎片收集', '时间线回顾'],
  },
  {
    id: 'cinema',
    district: 'entertainment',
    nameEn: 'CINEMA',
    nameZh: '影院',
    color: '#f43f5e',
    tagline: '私人影院：影片库与放映',
    size: [14, 6, 12],
    envPreset: 'cinema-dark',
    permission: 'locked',
    plan: ['影片库（引用 Cinema One 目录，Phase 9 Batch C）', '放映与观影记录', '收藏与评分'],
  },
  {
    id: 'arcade',
    district: 'entertainment',
    nameEn: 'ARCADE',
    nameZh: '游戏厅',
    color: '#eab308',
    tagline: '小游戏与街机收藏',
    envPreset: 'arcade-neon',
    permission: 'locked',
    plan: ['内置小游戏（Phase 9 Batch C）', '游戏分数记录', '街机收藏展示'],
  },
  {
    id: 'creative',
    district: 'entertainment',
    nameEn: 'CREATIVE',
    nameZh: '创意工坊',
    color: '#fb923c',
    tagline: '设计、绘画与创意产出',
    envPreset: 'creative-studio',
    permission: 'locked',
    plan: ['设计稿管理（Phase 9 Batch C）', '创意草稿与灵感板', '素材库'],
  },
  {
    id: 'sound-lab',
    district: 'entertainment',
    nameEn: 'SOUND LAB',
    nameZh: '声音实验室',
    color: '#2dd4bf',
    tagline: '音频剪辑、混音与声音实验',
    envPreset: 'soundlab-studio',
    permission: 'locked',
    plan: ['音频剪辑与混音（Phase 9 Batch C）', '音效收藏', '录音与导出'],
  },
  {
    id: 'builders',
    district: 'entertainment',
    nameEn: 'BUILDERS',
    nameZh: '建造工坊',
    color: '#a3e635',
    tagline: '自由建造与装修的主场',
    envPreset: 'builders-workshop',
    permission: 'locked',
    plan: ['家具放置与拖动旋转（Phase 5）', '装修方案保存与回滚', '房间模板一键应用'],
  },
  {
    id: 'agent-city',
    district: 'intelligence',
    nameEn: 'AGENT CITY',
    nameZh: '智能体都市',
    color: '#60a5fa',
    tagline: '六名 AI 居民的工作站集中展示',
    size: [16, 7, 14],
    envPreset: 'agentcity-hub',
    permission: 'locked',
    plan: ['六名 AI 工作站集中展示（Phase 4）', '任务队列与执行记录', '与各 AI 对话入口'],
  },
  {
    id: 'cyber-center',
    district: 'intelligence',
    nameEn: 'CYBER CENTER',
    nameZh: '网络安全中心',
    color: '#ef4444',
    tagline: '安全事件、访问日志与防护',
    envPreset: 'cyber-dark',
    permission: 'locked',
    plan: ['安全事件与访问日志展示（Phase 9 Batch D）', '登录与越权记录', '防护状态总览'],
  },
  {
    id: 'research',
    district: 'intelligence',
    nameEn: 'RESEARCH',
    nameZh: '研究室',
    color: '#14b8a6',
    tagline: '资料搜索、分析与研究报告',
    envPreset: 'research-library',
    permission: 'locked',
    plan: ['研究资料收集与整理（Phase 9 Batch D）', '研究报告生成（Phase 4 之后）', '引用与来源管理'],
  },
  {
    id: 'explorer',
    district: 'living',
    nameEn: 'EXPLORER',
    nameZh: '探索者驿站',
    color: '#38bdf8',
    tagline: '旅行计划、地点收藏与足迹',
    envPreset: 'explorer-map',
    permission: 'locked',
    plan: ['旅行计划与地点收藏（Phase 9 Batch E）', '足迹地图', '行程回顾'],
  },
  {
    id: 'world-simulation',
    district: 'intelligence',
    nameEn: 'WORLD SIMULATION',
    nameZh: '世界模拟室',
    color: '#818cf8',
    tagline: '世界推演与模拟实验',
    size: [14, 7, 12],
    envPreset: 'simulation-void',
    permission: 'locked',
    plan: ['世界推演模拟（Phase 9 Batch E）', '模拟参数与结果记录', '多方案对比'],
  },
  {
    id: 'observatory',
    district: 'intelligence',
    nameEn: 'OBSERVATORY',
    nameZh: '天文台',
    color: '#e879f9',
    tagline: '星空、星表与天文观测',
    envPreset: 'observatory-night',
    permission: 'locked',
    plan: ['程序化星空与公开星表（Phase 9 Batch E）', '观测记录', '天文事件提醒'],
  },
  {
    id: 'vault',
    district: 'intelligence',
    nameEn: 'VAULT',
    nameZh: '保险库',
    color: '#f59e0b',
    tagline: '加密文件与重要物品保管',
    envPreset: 'vault-secure',
    permission: 'hidden',
    plan: ['加密文件保管（Phase 9 Batch D）', '服务端加密元数据（Phase 10）', '访问审计'],
  },
  {
    id: 'living-world',
    district: 'world',
    nameEn: 'LIVING WORLD',
    nameZh: '生态世界',
    color: '#84cc16',
    tagline: '生态总览：世界状态一览',
    size: [16, 7, 14],
    envPreset: 'ecosystem-day',
    permission: 'locked',
    plan: ['生态状态总览（Phase 9 Batch E）', '各房间状态聚合', '世界成长记录'],
  },
];

function buildNewRooms(): WorldRoomDef[] {
  // 按分区统计本区房间数，用于圆环角度分配
  const counts = new Map<DistrictId, number>();
  for (const spec of NEW_ROOM_SPECS) {
    counts.set(spec.district, (counts.get(spec.district) ?? 0) + 1);
  }
  const seen = new Map<DistrictId, number>();
  return NEW_ROOM_SPECS.map((spec) => {
    const count = counts.get(spec.district) ?? 1;
    const index = seen.get(spec.district) ?? 0;
    seen.set(spec.district, index + 1);
    const district = DISTRICT_MAP[spec.district];
    const position = plazaRoomPosition(spec.district, index, count);
    return {
      id: spec.id,
      district: spec.district,
      nameEn: spec.nameEn,
      nameZh: spec.nameZh,
      color: spec.color,
      tagline: spec.tagline,
      position,
      size: spec.size ?? [10, 5, 10],
      entry: entryToward(position, district.plaza, 2),
      exits: ['main-hub', `plaza-${spec.district}`],
      envPreset: spec.envPreset,
      permission: spec.permission,
      plan: spec.plan,
      scene: lazyRoomScene,
    };
  });
}

// 大厅本身：第 0 号空间。出生点 [0, 2.2, 9.5] 与 5.5m 圆环不动（1.0 已验证）。
const MAIN_HUB: WorldRoomDef = {
  id: 'main-hub',
  district: 'central',
  nameEn: 'MAIN HUB',
  nameZh: '中央大厅',
  color: '#facc15',
  tagline: '私人宇宙的中心：通往全部 25 个空间的起点',
  position: [0, 0, 0],
  size: [23, 8, 23],
  entry: { position: [0, 2.2, 9.5], yaw: 0 },
  exits: [
    ...ROOMS.map((r) => r.id),
    'plaza-living',
    'plaza-entertainment',
    'plaza-intelligence',
    'plaza-world',
  ],
  envPreset: 'hub-default',
  permission: 'open',
  plan: ['中央大厅已建成（1.0 Phase 1）', '分区广场传送（2.0 Phase 1）', '走廊真实几何体（Phase 3，NOT IMPLEMENTED）'],
  scene: lazyRoomScene,
};

// 8 个 1.0 房间：字段直接取自 rooms.ts，不复制副本。
// 位置沿用 1.0 的 5.5m 圆环；入口在传送门前方 1.6m（与 Controls 飞行落位一致）。
const LEGACY_ROOMS: WorldRoomDef[] = ROOMS.map((room) => {
  const pos = roomPosition(room.index, 5.5);
  const a = roomAngle(room.index);
  return {
    id: room.id,
    district: 'central' as DistrictId,
    nameEn: room.nameEn,
    nameZh: room.nameZh,
    color: room.color,
    tagline: room.tagline,
    position: pos,
    size: [10, 5, 10] as [number, number, number],
    entry: {
      position: [pos[0] - Math.sin(a) * 1.6, 2.2, pos[2] - Math.cos(a) * 1.6] as [number, number, number],
      yaw: a + Math.PI,
    },
    exits: ['main-hub'],
    envPreset: 'hub-default',
    permission: 'open' as Permission,
    plan: room.plan,
    scene: lazyRoomScene,
  };
});

/** 期望分区表（25 个 id → district，单一事实来源）：
 * 权威依据是 Ma 的 2.0 规格分区表——中央区 9（main-hub + 8 个 1.0 房间）、
 * 生活区 4、娱乐区 5、智能区 6、世界区 1（仅 living-world）。
 * Phase 0 报告“每广场 3–6 个房间”只是布局泛述，不能推翻逐房间分区表；
 * WORLD 只有 1 个房间是按规格来的，不是错误。
 * validateWorld() 与 world.test.ts 共用此表逐项比对。 */
export const EXPECTED_DISTRICTS: Record<WorldRoomId, DistrictId> = {
  'main-hub': 'central',
  'ai-core': 'central',
  command: 'central',
  archive: 'central',
  lab: 'central',
  music: 'central',
  memory: 'central',
  automation: 'central',
  settings: 'central',
  'life-garden': 'living',
  finance: 'living',
  'dream-room': 'living',
  explorer: 'living',
  cinema: 'entertainment',
  arcade: 'entertainment',
  creative: 'entertainment',
  'sound-lab': 'entertainment',
  builders: 'entertainment',
  'agent-city': 'intelligence',
  'cyber-center': 'intelligence',
  research: 'intelligence',
  'world-simulation': 'intelligence',
  observatory: 'intelligence',
  vault: 'intelligence',
  'living-world': 'world',
};

/** 世界注册表：恰好 25 行，单一事实来源 */
export const WORLD_ROOMS: WorldRoomDef[] = [MAIN_HUB, ...LEGACY_ROOMS, ...buildNewRooms()];

export const WORLD_MAP: Record<WorldRoomId, WorldRoomDef> = Object.fromEntries(
  WORLD_ROOMS.map((r) => [r.id, r]),
) as Record<WorldRoomId, WorldRoomDef>;

/** 某分区下已注册的房间（不含 main-hub 本身） */
export function roomsOfDistrict(district: DistrictId): WorldRoomDef[] {
  return WORLD_ROOMS.filter((r) => r.district === district && r.id !== 'main-hub');
}

/** 地图上可见的房间：hidden 的不显示（未发现前） */
export function visibleRooms(): WorldRoomDef[] {
  return WORLD_ROOMS.filter((r) => r.permission !== 'hidden');
}

// ---------------------------------------------------------------------------
// 自检：注册表必须恰好 25 个房间 + main-hub、id 唯一、district 引用有效、
// exits 引用有效、8 个旧房间字段与 rooms.ts 一字不差。
// 失败时抛出错误（开发期即报错，不静默通过）。
// ---------------------------------------------------------------------------

export function validateWorld(rooms: WorldRoomDef[] = WORLD_ROOMS): void {
  const errors: string[] = [];

  if (rooms.length !== 25) {
    errors.push(`注册表必须恰好 25 个房间，实际 ${rooms.length} 个`);
  }
  const ids = rooms.map((r) => r.id);
  if (new Set(ids).size !== ids.length) {
    errors.push('房间 id 不唯一');
  }
  if (!ids.includes('main-hub')) {
    errors.push('注册表缺少 main-hub（大厅本身，第 0 号空间）');
  }
  const districtIds = new Set(DISTRICTS.map((d) => d.id));
  const validExits = new Set<string>([...ids, ...PLAZA_IDS]);
  for (const room of rooms) {
    if (!districtIds.has(room.district)) {
      errors.push(`房间 ${room.id} 的 district 引用无效：${room.district}`);
    }
    // 逐房间比对期望分区表（Ma 的 2.0 规格分区表为准）
    const expected = EXPECTED_DISTRICTS[room.id];
    if (expected === undefined) {
      errors.push(`房间 ${room.id} 不在期望分区表里`);
    } else if (room.district !== expected) {
      errors.push(`房间 ${room.id} 的分区错误：期望 ${expected}，实际 ${room.district}`);
    }
    for (const exit of room.exits) {
      if (!validExits.has(exit)) {
        errors.push(`房间 ${room.id} 的 exits 引用无效：${exit}`);
      }
    }
    if (!room.nameEn || !room.nameZh || !room.color || !room.tagline) {
      errors.push(`房间 ${room.id} 缺少名称/颜色/tagline`);
    }
    if (!/^#[0-9a-f]{6}$/i.test(room.color)) {
      errors.push(`房间 ${room.id} 的颜色不是合法 hex：${room.color}`);
    }
    if (room.plan.length < 1) {
      errors.push(`房间 ${room.id} 缺少建设计划`);
    }
  }

  // 8 个旧房间字段必须与 rooms.ts 一字不差
  for (const legacy of ROOMS) {
    const world = rooms.find((r) => r.id === legacy.id);
    if (!world) {
      errors.push(`注册表缺少 1.0 房间：${legacy.id}`);
      continue;
    }
    if (world.nameEn !== legacy.nameEn) errors.push(`房间 ${legacy.id} 的 nameEn 与 rooms.ts 不一致`);
    if (world.nameZh !== legacy.nameZh) errors.push(`房间 ${legacy.id} 的 nameZh 与 rooms.ts 不一致`);
    if (world.color !== legacy.color) errors.push(`房间 ${legacy.id} 的 color 与 rooms.ts 不一致`);
    if (world.tagline !== legacy.tagline) errors.push(`房间 ${legacy.id} 的 tagline 与 rooms.ts 不一致`);
    if (JSON.stringify(world.plan) !== JSON.stringify(legacy.plan)) {
      errors.push(`房间 ${legacy.id} 的 plan 与 rooms.ts 不一致`);
    }
    if (world.district !== 'central') errors.push(`房间 ${legacy.id} 必须属于中央区`);
    if (world.permission !== 'open') errors.push(`房间 ${legacy.id} 必须是 open`);
  }

  if (errors.length > 0) {
    throw new Error(`世界注册表自检失败：\n${errors.map((e) => `- ${e}`).join('\n')}`);
  }
}

// 模块加载即自检：漂移在开发期立刻报错
validateWorld();
