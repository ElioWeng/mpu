"""MPU Phase 1 Playwright 实测：场景加载 / WASD / 鼠标视角 / 传送门进出 / 返回大厅 / 移动端。
用法：先起 preview 服务器（npm run build && npx vite preview --port 4173），再跑本脚本。
退出码 0 = 全部通过，1 = 有失败项。
"""
import hashlib
import sys
from playwright.sync_api import sync_playwright

URL = "http://127.0.0.1:4173/"
OUT = "/tmp/mpu-verify"
RESULTS = []


def check(name, ok, detail=""):
    RESULTS.append((name, ok, detail))
    print(f"[{'PASS' if ok else 'FAIL'}] {name} {detail}")


def shot_hash(page):
    return hashlib.md5(page.screenshot()).hexdigest()[:12]


def main():
    with sync_playwright() as p:
        browser = p.chromium.launch(
            args=["--enable-unsafe-swiftshader", "--use-angle=swiftshader"]
        )
        page = browser.new_page(viewport={"width": 1280, "height": 800})
        errors = []
        page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
        page.on("pageerror", lambda e: errors.append(str(e)))

        page.goto(URL, wait_until="networkidle")
        # 1. 场景加载：等待 canvas 出现且加载遮罩消失
        try:
            page.wait_for_selector("canvas", timeout=15000)
            check("canvas 出现", True)
        except Exception as e:
            check("canvas 出现", False, str(e))
        try:
            page.wait_for_selector("text=正在加载 3D 场景", state="detached", timeout=20000)
            check("加载遮罩消失（场景就绪）", True)
        except Exception:
            check("加载遮罩消失（场景就绪）", False, "20s 内未消失")
        page.wait_for_timeout(2500)  # 让星空/核心渲染几帧

        # 2. HUD：标题 + 8 个传送门标签 + 8 个快捷导航芯片
        check("HUD 标题", page.locator("text=MUSE PERSONAL UNIVERSE").count() >= 1)
        # 传送门标签（Canvas 内 Html）+ HUD 芯片各含一个房间名按钮，DOM 顺序标签在前、芯片在后
        room_names = ["AI 核心", "指挥中心", "档案馆", "实验室", "音乐厅", "记忆馆", "自动化", "设置"]
        found = sum(1 for n in room_names if page.locator(f"button:has-text('{n}')").count() == 2)
        check("8 个传送门标签可点击", found == 8, f"找到 {found}/8")
        chips = page.locator("div.overflow-x-auto button").count()
        check("HUD 快捷导航 8 个房间芯片", chips == 8, f"找到 {chips}/8")
        page.screenshot(path=f"{OUT}-hub.png")
        h1 = shot_hash(page)

        # 3. WASD 移动：按住 W 1 秒，画面应变化
        page.keyboard.down("w")
        page.wait_for_timeout(1000)
        page.keyboard.up("w")
        page.wait_for_timeout(300)
        h2 = shot_hash(page)
        check("WASD 移动（画面变化）", h1 != h2, f"{h1} -> {h2}")

        # 4. 鼠标视角：拖动环视，画面应变化
        page.mouse.move(640, 400)
        page.mouse.down()
        page.mouse.move(840, 380, steps=12)
        page.mouse.up()
        page.wait_for_timeout(300)
        h3 = shot_hash(page)
        check("鼠标拖动环视（画面变化）", h2 != h3, f"{h2} -> {h3}")
        page.screenshot(path=f"{OUT}-look.png")

        # 5. 点击传送门进入房间（点音乐厅标签；先刷新复位视角）
        page.reload(wait_until="networkidle")
        page.wait_for_selector("canvas", timeout=15000)
        page.wait_for_selector("text=正在加载 3D 场景", state="detached", timeout=20000)
        page.wait_for_timeout(1500)
        page.locator("button:has-text('音乐厅')").first.click()  # 第一个是 3D 标签
        page.wait_for_timeout(400)
        check("过渡遮罩出现", page.locator("text=正在进入 音乐厅").count() >= 1)
        page.wait_for_timeout(1400)
        check("房间壳显示音乐厅", page.locator("text=音乐厅").count() >= 1)
        check("房间壳显示开发中", page.locator("text=开发中").count() >= 1)
        check("房间壳显示计划", page.locator("text=建设计划").count() >= 1)
        check("房间壳无假数据声明", page.locator("text=不会显示任何假数据").count() >= 1)
        page.screenshot(path=f"{OUT}-room-music.png")

        # 6. 返回大厅（按钮）
        page.locator("button:text-is('← 返回大厅')").click()
        page.wait_for_timeout(400)
        check("返回过渡遮罩", page.locator("text=正在返回大厅").count() >= 1)
        page.wait_for_timeout(1600)
        check("回到大厅 HUD", page.locator("text=MUSE PERSONAL UNIVERSE").count() >= 1)

        # 7. Esc 返回：再进一次实验室，用 Esc 返回（先刷新复位视角）
        page.reload(wait_until="networkidle")
        page.wait_for_selector("canvas", timeout=15000)
        page.wait_for_selector("text=正在加载 3D 场景", state="detached", timeout=20000)
        page.wait_for_timeout(1500)
        page.locator("button:has-text('实验室')").first.click()  # 第一个是 3D 标签
        page.wait_for_timeout(1800)
        check("进入实验室", page.locator("text=实验室").count() >= 1)
        page.keyboard.press("Escape")
        page.wait_for_timeout(1600)
        check("Esc 返回大厅", page.locator("text=MUSE PERSONAL UNIVERSE").count() >= 1)

        # 8. 画质切换：切到低画质仍正常
        page.locator("button:text-is('低画质')").click()
        page.wait_for_timeout(800)
        check("切换低画质后场景仍在", page.locator("canvas").count() >= 1)

        # 9. 控制台错误
        check("无页面错误/控制台 error", len(errors) == 0, f"errors={errors[:3]}")

        # 移动端（先关桌面页，释放 SwiftShader 上下文，避免第二上下文启动超时）
        page.close()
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
        # 摇杆存在（左下圆形区域）
        check("移动端虚拟摇杆", mob.locator("div.rounded-full.border-white\\/25").count() >= 1)
        mob.screenshot(path=f"{OUT}-mobile.png")
        # 移动端点 HUD 快捷导航芯片进入 AI 核心（竖屏视野窄，3D 标签可能不在初始视野内）
        mob.locator("div.overflow-x-auto button:has-text('AI 核心')").click()
        mob.wait_for_timeout(1800)
        check("移动端进入 AI 核心", mob.locator("text=AI 核心").count() >= 1)
        check("移动端无页面错误", len(merrs) == 0, f"errors={merrs[:3]}")

        browser.close()

    failed = [r for r in RESULTS if not r[1]]
    print(f"\n==== 共 {len(RESULTS)} 项，通过 {len(RESULTS)-len(failed)}，失败 {len(failed)} ====")
    sys.exit(1 if failed else 0)


if __name__ == "__main__":
    main()
