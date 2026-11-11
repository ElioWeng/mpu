"""MPU 2.0 Phase 1 Playwright 实测（第二部分，独立浏览器进程）：
GLB 探针 + 移动端。拆出来是因为与桌面主流程同浏览器跑时，
SwiftShader 下第二个 WebGL 上下文会把浏览器拖垮（zygote 崩溃）。
用法：preview 服务器跑在 4173 时直接跑本脚本。退出码 0 = 全部通过。
"""
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright

URL = "http://127.0.0.1:4173/"
OUT = Path("/home/hatch/workspace/your_files/mpu-2.0-phase1/screenshots")
OUT.mkdir(parents=True, exist_ok=True)
CHROME = "/home/hatch/.cache/ms-playwright/chromium-1248/chrome-linux64/chrome"
RESULTS = []


def check(name, ok, detail=""):
    RESULTS.append((name, ok, detail))
    print(f"[{'PASS' if ok else 'FAIL'}] {name} {detail}")


def wait_ready(page):
    page.wait_for_selector("canvas", timeout=15000)
    try:
        page.wait_for_selector("text=正在加载 3D 场景", state="detached", timeout=20000)
    except Exception:
        pass
    page.wait_for_timeout(1500)


def main():
    with sync_playwright() as p:
        browser = p.chromium.launch(
            executable_path=CHROME,
            args=["--enable-unsafe-swiftshader", "--use-angle=swiftshader"],
        )
        # GLB 探针
        probe = browser.new_page(viewport={"width": 1280, "height": 800})
        perrs = []
        probe.on("console", lambda m: perrs.append(m.text) if m.type == "error" else None)
        probe.on("pageerror", lambda e: perrs.append(str(e)))
        probe.goto(URL + "?probe=glb", wait_until="networkidle")
        wait_ready(probe)
        try:
            probe.wait_for_function("window.__mpuGlbProbe === 'loaded'", timeout=15000)
            check("GLB 探针加载成功（window 标记 loaded）", True)
        except Exception:
            check(
                "GLB 探针加载成功（window 标记 loaded）",
                False,
                f"标记={probe.evaluate('window.__mpuGlbProbe')}",
            )
        probe.wait_for_timeout(1000)
        probe.screenshot(path=str(OUT / "glb-probe-desktop.png"))
        check("GLB 探针页无页面错误", len(perrs) == 0, f"errors={perrs[:3]}")
        probe.close()

        # 移动端
        mob = browser.new_page(
            viewport={"width": 390, "height": 844},
            device_scale_factor=2,
            has_touch=True,
            is_mobile=True,
        )
        merrs = []
        mob.on("pageerror", lambda e: merrs.append(str(e)))
        mob.on("console", lambda m: merrs.append(m.text) if m.type == "error" else None)
        mob.goto(URL, wait_until="networkidle")
        mob.wait_for_selector("canvas", timeout=60000)
        try:
            mob.wait_for_selector("text=正在加载 3D 场景", state="detached", timeout=20000)
        except Exception:
            pass
        mob.wait_for_timeout(2000)
        check("移动端 canvas 加载", mob.locator("canvas").count() >= 1)
        check("移动端默认中画质", mob.locator("button:text-is('中画质')").count() >= 1)
        check("移动端虚拟摇杆", mob.locator("div.rounded-full.border-white\\/25").count() >= 1)
        mob.screenshot(path=str(OUT / "hub-mobile.png"))
        mob.locator("div.overflow-x-auto button:has-text('AI 核心')").click()
        mob.wait_for_timeout(1800)
        check("移动端进入 AI 核心", mob.locator("text=AI 核心").count() >= 1)
        check("移动端懒加载标记挂载（ai-core）", mob.locator('[data-room-scene="ai-core"]').count() == 1)
        mob.locator("button:text-is('← 返回大厅')").click()
        try:
            mob.wait_for_selector("text=MUSE PERSONAL UNIVERSE", timeout=8000)
            check("移动端返回大厅", True)
        except Exception:
            check("移动端返回大厅", False, "8s 内未回到大厅")
        mob.locator("div.overflow-x-auto button:has-text('生活区广场')").click()
        mob.wait_for_timeout(2200)
        check("移动端进入生活区广场", mob.locator("text=生活区广场").count() >= 1)
        check(
            "移动端生活区广场列出 4 个房间",
            mob.locator(".z-30 button:has-text('生活花园')").count() == 1
            and mob.locator(".z-30 button:has-text('财务室')").count() == 1
            and mob.locator(".z-30 button:has-text('梦境小屋')").count() == 1
            and mob.locator(".z-30 button:has-text('探索者驿站')").count() == 1,
        )
        mob.screenshot(path=str(OUT / "plaza-living-mobile.png"))
        check("移动端无页面错误", len(merrs) == 0, f"errors={merrs[:3]}")
        browser.close()

    failed = [r for r in RESULTS if not r[1]]
    print(f"\n==== 共 {len(RESULTS)} 项，通过 {len(RESULTS)-len(failed)}，失败 {len(failed)} ====")
    sys.exit(1 if failed else 0)


if __name__ == "__main__":
    main()
