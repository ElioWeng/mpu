import { create } from 'zustand';
import type { WorldRoomId, DistrictId } from '../lib/world';

export type Quality = 'high' | 'medium' | 'low';
/** 'hub' = 中央大厅（即注册表里的 main-hub）；'plaza' = 某个分区广场 */
export type ViewState = 'hub' | WorldRoomId | 'plaza';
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
  /** 当前视图：大厅、某个房间，或某个分区广场 */
  view: ViewState;
  /** 当前所在的分区广场（view === 'plaza' 时有效，其余为 null） */
  plaza: DistrictId | null;
  /** 进出房间/广场的过渡状态（过渡期间锁定导航输入） */
  transition: Transition;
  /** 正在进入的房间（过渡动画的目标） */
  pendingRoom: WorldRoomId | null;
  /** 正在进入的分区广场（过渡动画的目标） */
  pendingPlaza: DistrictId | null;
  quality: Quality;
  /** 虚拟摇杆输入：x 左右，y 前后，范围 -1..1 */
  moveVector: { x: number; y: number };
  enterRoom: (id: WorldRoomId) => void;
  enterPlaza: (id: DistrictId) => void;
  finishEntering: () => void;
  returnToHub: () => void;
  finishLeaving: () => void;
  setQuality: (q: Quality) => void;
  setMoveVector: (v: { x: number; y: number }) => void;
}

export const useNav = create<NavState>()((set, get) => ({
  view: 'hub',
  plaza: null,
  transition: 'idle',
  pendingRoom: null,
  pendingPlaza: null,
  quality: detectDefaultQuality(),
  moveVector: { x: 0, y: 0 },
  enterRoom: (id) => {
    // main-hub 就是大厅本身：进入它 = 返回大厅
    if (id === 'main-hub') {
      get().returnToHub();
      return;
    }
    // 只能从大厅或广场进入房间，且无过渡进行时
    if ((get().view !== 'hub' && get().view !== 'plaza') || get().transition !== 'idle') return;
    set({ transition: 'entering', pendingRoom: id, pendingPlaza: null });
  },
  enterPlaza: (id) => {
    // 中央区没有独立广场；只能从大厅进入广场，且无过渡进行时
    if (id === 'central') return;
    if (get().view !== 'hub' || get().transition !== 'idle') return;
    set({ transition: 'entering', pendingPlaza: id, pendingRoom: null });
  },
  finishEntering: () => {
    if (get().transition !== 'entering') return;
    const { pendingRoom, pendingPlaza } = get();
    if (pendingRoom) {
      set({ view: pendingRoom, transition: 'idle', pendingRoom: null, pendingPlaza: null });
      return;
    }
    if (pendingPlaza) {
      set({
        view: 'plaza',
        plaza: pendingPlaza,
        transition: 'idle',
        pendingRoom: null,
        pendingPlaza: null,
      });
    }
  },
  returnToHub: () => {
    if (get().view === 'hub' || get().transition !== 'idle') return;
    set({ transition: 'leaving' });
  },
  finishLeaving: () => {
    if (get().transition !== 'leaving') return;
    set({ view: 'hub', plaza: null, transition: 'idle' });
  },
  setQuality: (quality) => set({ quality }),
  setMoveVector: (moveVector) => set({ moveVector }),
}));
