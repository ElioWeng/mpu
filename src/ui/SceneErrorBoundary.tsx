import { Component, type ReactNode } from 'react';

// 3D 场景错误边界：Canvas 渲染期抛错（着色器编译失败等）时，
// 不让整个应用白屏，而是显示中文错误面板 + 重新加载按钮。
interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class SceneErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(error: unknown): State {
    return {
      hasError: true,
      message: error instanceof Error ? error.message : '未知错误',
    };
  }

  componentDidCatch(error: unknown) {
    console.error('[MPU] 3D 场景渲染错误：', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="absolute inset-0 z-50 flex items-center justify-center bg-[#050510] p-4">
          <div className="w-full max-w-md rounded-3xl border border-white/15 bg-[#0d0d24] p-6 text-center">
            <p className="text-4xl">⚠️</p>
            <h2 className="mt-3 text-lg font-bold text-white">3D 场景出现错误</h2>
            <p className="mt-2 text-sm leading-relaxed text-white/65">
              中央大厅渲染时出现问题（{this.state.message}）。请重新加载页面重试。
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-5 w-full rounded-2xl bg-cyan-400 py-3 text-base font-bold text-black hover:bg-cyan-300"
            >
              重新加载
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
