// 共享的指针拖动状态：区分“拖动环视”与“点击传送门”。
// Controls 在拖动超过阈值时置 true；RoomPortal 点击时若为拖动则忽略。
export const pointerDrag = {
  moved: false,
};
