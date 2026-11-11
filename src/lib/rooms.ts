// 8 个房间的定义（Phase 1 只做导航与占位壳，房间功能在 Phase 3+ 建设）

export type RoomId =
  | 'ai-core'
  | 'command'
  | 'archive'
  | 'lab'
  | 'music'
  | 'memory'
  | 'automation'
  | 'settings';

export interface RoomDef {
  id: RoomId;
  index: number; // 0–7，决定在圆环上的位置
  nameEn: string;
  nameZh: string;
  color: string; // 传送门主题色（hex）
  tagline: string; // 一句话说明
  plan: string[]; // Phase 3+ 的建设计划（只写计划，不编造已实现的功能）
}

export const ROOMS: RoomDef[] = [
  {
    id: 'ai-core',
    index: 0,
    nameEn: 'AI CORE',
    nameZh: 'AI 核心',
    color: '#22d3ee',
    tagline: '和 AI 对话、执行任务的中央大脑',
    plan: [
      '接入 DeepSeek（deepseek-flash），真实流式对话',
      '无 Key 时只显示配置引导，绝不伪造 AI 回复',
      '多轮上下文与历史对话保存',
    ],
  },
  {
    id: 'command',
    index: 1,
    nameEn: 'COMMAND',
    nameZh: '指挥中心',
    color: '#f59e0b',
    tagline: '日程、通知与今日总览',
    plan: [
      '今日日程与待办总览',
      '通知中心与最近活动',
      '真实天气（Open-Meteo，免 Key）',
    ],
  },
  {
    id: 'archive',
    index: 2,
    nameEn: 'ARCHIVE',
    nameZh: '档案馆',
    color: '#a78bfa',
    tagline: '文件、资料的私人仓库',
    plan: [
      '文件真实上传、下载与分类',
      '全文搜索与标签管理',
      '容量统计与备份导出',
    ],
  },
  {
    id: 'lab',
    index: 3,
    nameEn: 'LAB',
    nameZh: '实验室',
    color: '#34d399',
    tagline: '项目、实验与开发记录',
    plan: [
      '项目管理与任务清单',
      '开发日志与版本记录',
      '创意草稿与实验田',
    ],
  },
  {
    id: 'music',
    index: 4,
    nameEn: 'MUSIC',
    nameZh: '音乐厅',
    color: '#f472b6',
    tagline: '私人音乐播放空间',
    plan: [
      '内置 NEON 19 首合法音频（PD / CC）',
      '播放器、歌词同步与可视化',
      '播放列表与收藏（存后端）',
    ],
  },
  {
    id: 'memory',
    index: 5,
    nameEn: 'MEMORY',
    nameZh: '记忆馆',
    color: '#facc15',
    tagline: '笔记、记忆与知识库',
    plan: [
      '笔记增删改查与全文搜索',
      '标签与时间线浏览',
      'AI 辅助检索（Phase 4 之后）',
    ],
  },
  {
    id: 'automation',
    index: 6,
    nameEn: 'AUTOMATION',
    nameZh: '自动化',
    color: '#fb7185',
    tagline: '定时任务与自动工作流',
    plan: [
      '定时任务与触发条件编辑',
      '工作流执行历史与失败重试',
      '危险操作需本人确认后执行',
    ],
  },
  {
    id: 'settings',
    index: 7,
    nameEn: 'SETTINGS',
    nameZh: '设置',
    color: '#94a3b8',
    tagline: '账号、画质与偏好设置',
    plan: [
      '画质三档与偏好设置',
      '账号安全、密码修改与登出',
      '数据导出、备份与恢复',
    ],
  },
];

export const ROOM_MAP: Record<RoomId, RoomDef> = Object.fromEntries(
  ROOMS.map((r) => [r.id, r]),
) as Record<RoomId, RoomDef>;

/** 传送门圆环半径：5.5m——离出生点足够远，最近两门不再贴脸切过画面边缘。
    飞行、场景、标签三处共用同一常量，改一处即全改。 */
export const PORTAL_RADIUS = 5.5;

/** 房间 i 在圆环上的角度（弧度）。整体偏移 22.5°，避免传送门正挡在大厅出生点视线正前方 */
export function roomAngle(index: number): number {
  return (index / ROOMS.length) * Math.PI * 2 + Math.PI / 8;
}

/** 房间 i 在圆环上的位置（圆心为原点，半径 radius） */
export function roomPosition(index: number, radius: number): [number, number, number] {
  const a = roomAngle(index);
  return [Math.sin(a) * radius, 2.2, Math.cos(a) * radius];
}
