import { create } from 'zustand';
import type { RoomId } from '../lib/rooms';

export type Quality = 'high' | 'medium' | 'low';
export type ViewState = 'hub' | RoomId;
export type Transition = 'idle' | 'entering' | 'leaving';

/** 默认画质：桌面默认高，手机（粗指针或小屏）默认中 */
export function detectDefaultQuality(): Quality {
  if (typeof window === 'undefined') return 'high';
  const coarse = window.matchMedia?.('(pointer: coarse)').matches ?? false;
  const small = window.innerWidth < 768;
  return coarse || small ? 'medium' : 'high';
}

export const QUALITY_LABEL: Record<Quality, string> = {
  high: '高画质',
  medium: '中画质',
  low: '低画质',
};

interface NavState {
  /** 当前视图：大厅或某个房间 */
  view: ViewState;
  /** 进出房间的过渡状态（过渡期间锁定导航输入） */
  transition: Transition;
  /** 正在进入的房间（过渡动画的目标） */
  pendingRoom: RoomId | null;
  quality: Quality;
  /** 虚拟摇杆输入：x 左右，y 前后，范围 -1..1 */
  moveVector: { x: number; y: number };
  enterRoom: (id: RoomId) => void;
  finishEntering: () => void;
  returnToHub: () => void;
  finishLeaving: () => void;
  setQuality: (q: Quality) => void;
  setMoveVector: (v: { x: number; y: number }) => void;
}

export const useNav = create<NavState>()((set, get) => ({
  view: 'hub',
  transition: 'idle',
  pendingRoom: null,
  quality: detectDefaultQuality(),
  moveVector: { x: 0, y: 0 },
  enterRoom: (id) => {
    // 只有在大厅且无过渡进行时才能进入房间
    if (get().view !== 'hub' || get().transition !== 'idle') return;
    set({ transition: 'entering', pendingRoom: id });
  },
  finishEntering: () => {
    if (get().transition !== 'entering') return;
    const { pendingRoom } = get();
    if (!pendingRoom) return;
    set({ view: pendingRoom, transition: 'idle', pendingRoom: null });
  },
  returnToHub: () => {
    if (get().view === 'hub' || get().transition !== 'idle') return;
    set({ transition: 'leaving' });
  },
  finishLeaving: () => {
    if (get().transition !== 'leaving') return;
    set({ view: 'hub', transition: 'idle' });
  },
  setQuality: (quality) => set({ quality }),
  setMoveVector: (moveVector) => set({ moveVector }),
}));
