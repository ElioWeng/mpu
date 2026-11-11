import { Suspense, useEffect, useState } from 'react';
import { useNav } from './store/nav';
import { getRoomSceneComponent } from './scene/roomScenes';
import { isWebGLAvailable } from './lib/webgl';
import { MainHub } from './scene/MainHub';
import { HubHud } from './ui/HubHud';
import { PlazaShell } from './ui/PlazaShell';
import { TransitionOverlay } from './ui/TransitionOverlay';
import { SceneErrorBoundary } from './ui/SceneErrorBoundary';

const SCENE_TIMEOUT_MS = 20000;

function LoadingOverlay() {
  return (
    <div className="absolute inset-0 z-50 flex flex-col items-center justify-center gap-4 bg-[#050510]">
      <div className="h-10 w-10 animate-spin rounded-full border-2 border-cyan-400/30 border-t-cyan-300" />
      <p className="text-sm tracking-widest text-white/70">正在加载 3D 场景 …</p>
    </div>
  );
}

function ErrorPanel({
  title,
  message,
  onRetry,
}: {
  title: string;
  message: string;
  onRetry: () => void;
}) {
  return (
    <div className="absolute inset-0 z-50 flex items-center justify-center bg-[#050510] p-4">
      <div className="w-full max-w-md rounded-3xl border border-white/15 bg-[#0d0d24] p-6 text-center">
        <p className="text-4xl">⚠️</p>
        <h2 className="mt-3 text-lg font-bold text-white">{title}</h2>
        <p className="mt-2 text-sm leading-relaxed text-white/65">{message}</p>
        <button
          type="button"
          onClick={onRetry}
          className="mt-5 w-full rounded-2xl bg-cyan-400 py-3 text-base font-bold text-black hover:bg-cyan-300"
        >
          重新加载
        </button>
      </div>
    </div>
  );
}

export default function App() {
  const [webglOk] = useState(() => isWebGLAvailable());
  const [sceneReady, setSceneReady] = useState(false);
  const [sceneTimedOut, setSceneTimedOut] = useState(false);
  const [contextLost, setContextLost] = useState(false);
  const view = useNav((s) => s.view);
  const plaza = useNav((s) => s.plaza);
  const transition = useNav((s) => s.transition);
  // 房间视图才取懒加载场景组件（缓存的 React.lazy 组件；离开房间即卸载）
  const isRoomView = view !== 'hub' && view !== 'plaza';
  const RoomSceneComponent = isRoomView ? getRoomSceneComponent(view) : null;
  const finishEntering = useNav((s) => s.finishEntering);
  const finishLeaving = useNav((s) => s.finishLeaving);

  // 过渡动画定时器：只是后备（正常情况下落位 snap 会先完成过渡）。
  // 进入 / 返回各 2000ms 后强制切换视图，防止极端情况下过渡卡住。
  useEffect(() => {
    if (transition === 'entering') {
      const t = window.setTimeout(finishEntering, 2000);
      return () => window.clearTimeout(t);
    }
    if (transition === 'leaving') {
      const t = window.setTimeout(finishLeaving, 2000);
      return () => window.clearTimeout(t);
    }
    return undefined;
  }, [transition, finishEntering, finishLeaving]);

  // 场景加载超时：20 秒未就绪则显示错误状态（而不是一直转圈）
  useEffect(() => {
    if (sceneReady) return;
    const t = window.setTimeout(() => setSceneTimedOut(true), SCENE_TIMEOUT_MS);
    return () => window.clearTimeout(t);
  }, [sceneReady]);

  if (!webglOk) {
    return (
      <div className="relative h-dvh w-screen overflow-hidden bg-[#050510]">
        <ErrorPanel
          title="当前设备不支持 WebGL"
          message="MPU 中央大厅需要 WebGL 才能渲染 3D 场景。请使用支持 WebGL 的现代浏览器（Chrome / Safari / Edge 最新版），或开启硬件加速后重试。"
          onRetry={() => window.location.reload()}
        />
      </div>
    );
  }

  return (
    <div className="relative h-dvh w-screen overflow-hidden bg-[#050510]">
      <SceneErrorBoundary>
        <MainHub onReady={() => setSceneReady(true)} onContextLost={() => setContextLost(true)} />
      </SceneErrorBoundary>
      {!sceneReady && !sceneTimedOut && !contextLost && <LoadingOverlay />}
      {sceneTimedOut && !sceneReady && (
        <ErrorPanel
          title="3D 场景加载超时"
          message="场景在 20 秒内没有加载完成，可能是网络或设备性能问题。请检查网络后重新加载。"
          onRetry={() => window.location.reload()}
        />
      )}
      {contextLost && (
        <ErrorPanel
          title="3D 渲染上下文丢失"
          message="浏览器回收了 WebGL 上下文（常见于切换到后台或内存紧张时），画面无法继续渲染。请重新加载页面恢复。"
          onRetry={() => window.location.reload()}
        />
      )}
      {sceneReady && view === 'hub' && <HubHud />}
      {view === 'plaza' && plaza && <PlazaShell district={plaza} />}
      {isRoomView && RoomSceneComponent && (
        <Suspense
          fallback={
            <div className="absolute inset-0 z-30 flex items-center justify-center bg-[#050510]/72 p-4 backdrop-blur-sm">
              <p className="animate-pulse text-sm tracking-widest text-white/70">
                正在加载房间 …
              </p>
            </div>
          }
        >
          <RoomSceneComponent roomId={view} />
        </Suspense>
      )}
      <TransitionOverlay />
    </div>
  );
}
