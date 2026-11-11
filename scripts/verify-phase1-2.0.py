"""MPU 2.0 Phase 1 Playwright 实测（桌面段）：
1.0 回归（场景加载 / WASD / 鼠标视角 / 传送门进出 / 返回 / Esc / 画质三档）
+ 2.0 新增（4 分区广场传送、广场面板、新房间占位壳、懒加载挂载/卸载 DOM 标记）。
用法：先起 preview 服务器（npm run build && npx vite preview --port 4173），再跑本脚本。
python3 scripts/verify-phase1-2.0.py [a|b]：a = 1.0 回归段（HUD/移动/旧房间/Esc），
b = 2.0 新增段（广场/新房间/画质）；不传参数 = 全部。分段是因为 SwiftShader 下
长会话会随机拖垮浏览器（TargetClosedError），每段用全新浏览器进程。
GLB 探针与移动端见 scripts/verify-phase1-2.0-part2.py（独立浏览器进程）。
退出码 0 = 全部通过，1 = 有失败项。
"""
import hashlib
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


def shot_hash(page):
    return hashlib.md5(page.screenshot()).hexdigest()[:12]


def wait_ready(page):
    page.wait_for_selector("canvas", timeout=15000)
    try:
        page.wait_for_selector("text=正在加载 3D 场景", state="detached", timeout=20000)
    except Exception:
        pass
    page.wait_for_timeout(1500)


def run_part_a(page):
    # 1. HUD：标题 + 8 房间标签 + 4 广场标签 + 12 快捷芯片
    check("HUD 标题", page.locator("text=MUSE PERSONAL UNIVERSE").count() >= 1)
    room_names = ["AI 核心", "指挥中心", "档案馆", "实验室", "音乐厅", "记忆馆", "自动化", "设置"]
    found = sum(1 for n in room_names if page.locator(f"button:has-text('{n}')").count() == 2)
    check("8 个传送门标签可点击", found == 8, f"找到 {found}/8")
    plaza_names = ["生活区广场", "娱乐区广场", "智能区广场", "世界区广场"]
    pfound = sum(1 for n in plaza_names if page.locator(f"button:has-text('{n}')").count() == 2)
    check("4 个分区广场标签可点击", pfound == 4, f"找到 {pfound}/4")
    chips = page.locator("div.overflow-x-auto button").count()
    check("HUD 快捷导航 12 个芯片（8 房间 + 4 广场）", chips == 12, f"找到 {chips}/12")
    page.screenshot(path=str(OUT / "hub-desktop.png"))
    h1 = shot_hash(page)

    # 2. WASD 移动 + 鼠标环视
    page.keyboard.down("w")
    page.wait_for_timeout(1000)
    page.keyboard.up("w")
    page.wait_for_timeout(300)
    h2 = shot_hash(page)
    check("WASD 移动（画面变化）", h1 != h2, f"{h1} -> {h2}")
    page.mouse.move(640, 400)
    page.mouse.down()
    page.mouse.move(840, 380, steps=12)
    page.mouse.up()
    page.wait_for_timeout(300)
    h3 = shot_hash(page)
    check("鼠标拖动环视（画面变化）", h2 != h3, f"{h2} -> {h3}")

    # 3. 旧房间回归：进音乐厅 → 返回大厅
    page.reload(wait_until="networkidle")
    wait_ready(page)
    page.locator("button:has-text('音乐厅')").first.click()
    page.wait_for_timeout(400)
    check("过渡遮罩出现（音乐厅）", page.locator("text=正在进入 音乐厅").count() >= 1)
    page.wait_for_timeout(1600)
    check("房间壳显示音乐厅", page.locator("text=音乐厅").count() >= 1)
    check("房间壳显示开发中", page.locator("text=开发中").count() >= 1)
    check("懒加载标记挂载（music）", page.locator('[data-room-scene="music"]').count() == 1)
    page.screenshot(path=str(OUT / "room-music-desktop.png"))
    page.locator("button:text-is('← 返回大厅')").click()
    page.wait_for_timeout(400)
    check("返回过渡遮罩", page.locator("text=正在返回大厅").count() >= 1)
    try:
        page.wait_for_selector("text=MUSE PERSONAL UNIVERSE", timeout=8000)
        check("回到大厅 HUD", True)
    except Exception:
        check("回到大厅 HUD", False, "8s 内未回到大厅")
    check("懒加载标记卸载（music）", page.locator('[data-room-scene="music"]').count() == 0)

    # 4. Esc 返回：再进实验室，用 Esc 返回
    page.reload(wait_until="networkidle")
    wait_ready(page)
    page.locator("button:has-text('实验室')").first.click()
    page.wait_for_timeout(1800)
    check("进入实验室", page.locator("text=实验室").count() >= 1)
    page.keyboard.press("Escape")
    try:
        page.wait_for_selector("text=MUSE PERSONAL UNIVERSE", timeout=8000)
        check("Esc 返回大厅", True)
    except Exception:
        check("Esc 返回大厅", False, "8s 内未回到大厅")


def run_part_b(page, errors):
    # 5. 分区广场：进娱乐区广场 → 面板列出 4 个房间 → 进影院占位壳
    page.locator("div.overflow-x-auto button:has-text('娱乐区广场')").click()
    page.wait_for_timeout(400)
    check("过渡遮罩出现（娱乐区广场）", page.locator("text=正在进入 娱乐区广场").count() >= 1)
    page.wait_for_timeout(2000)
    check("广场面板显示娱乐区广场", page.locator("text=娱乐区广场").count() >= 1)
    check("广场面板列出影院", page.locator(".z-30 button:has-text('影院')").count() == 1)
    check("广场面板列出游戏厅", page.locator(".z-30 button:has-text('游戏厅')").count() == 1)
    check("广场面板列出创意工坊", page.locator(".z-30 button:has-text('创意工坊')").count() == 1)
    check("广场面板列出声音实验室", page.locator(".z-30 button:has-text('声音实验室')").count() == 1)
    check("广场面板列出建造工坊", page.locator(".z-30 button:has-text('建造工坊')").count() == 1)
    page.screenshot(path=str(OUT / "plaza-entertainment-desktop.png"))
    page.locator(".z-30 button:has-text('影院')").click()
    page.wait_for_timeout(400)
    check("过渡遮罩出现（影院）", page.locator("text=正在进入 影院").count() >= 1)
    page.wait_for_timeout(1800)
    check("新房间占位壳显示影院", page.locator("text=影院").count() >= 1)
    check("新房间显示未开放", page.locator("text=未开放").count() >= 1)
    check("懒加载标记挂载（cinema）", page.locator('[data-room-scene="cinema"]').count() == 1)
    page.screenshot(path=str(OUT / "room-cinema-desktop.png"))
    page.locator("button:text-is('← 返回大厅')").click()
    try:
        page.wait_for_selector("text=MUSE PERSONAL UNIVERSE", timeout=8000)
        check("从新房间返回大厅", True)
    except Exception:
        check("从新房间返回大厅", False, "8s 内未回到大厅")
    check("懒加载标记卸载（cinema）", page.locator('[data-room-scene="cinema"]').count() == 0)

    # 5b. 智能区广场：保险库（vault）属于智能区且为 hidden——面板不列出它，
    # 但提示“另有 1 个未发现的隐藏空间”。（审查 M2：断言原在娱乐区广场是错的，
    # vault 修复后属于智能区。）
    page.locator("div.overflow-x-auto button:has-text('智能区广场')").click()
    page.wait_for_timeout(400)
    check("过渡遮罩出现（智能区广场）", page.locator("text=正在进入 智能区广场").count() >= 1)
    page.wait_for_timeout(2000)
    check("广场面板显示智能区广场", page.locator("text=智能区广场").count() >= 1)
    check("广场面板列出智能体都市", page.locator(".z-30 button:has-text('智能体都市')").count() == 1)
    check("广场面板列出网络安全中心", page.locator(".z-30 button:has-text('网络安全中心')").count() == 1)
    check("广场面板列出研究室", page.locator(".z-30 button:has-text('研究室')").count() == 1)
    check("广场面板列出世界模拟室", page.locator(".z-30 button:has-text('世界模拟室')").count() == 1)
    check("广场面板列出天文台", page.locator(".z-30 button:has-text('天文台')").count() == 1)
    check("广场面板不列出隐藏房间保险库", page.locator(".z-30 button:has-text('保险库')").count() == 0)
    check(
        "智能区广场提示另有 1 个未发现的隐藏空间",
        page.locator("text=另有 1 个未发现的隐藏空间").count() >= 1,
    )
    page.screenshot(path=str(OUT / "plaza-intelligence-desktop.png"))
    page.locator("button:text-is('← 返回大厅')").click()
    try:
        page.wait_for_selector("text=MUSE PERSONAL UNIVERSE", timeout=8000)
        check("从智能区广场返回大厅", True)
    except Exception:
        check("从智能区广场返回大厅", False, "8s 内未回到大厅")

    # 6. 画质三档：高 → 中 → 低，场景仍在
    for label in ["高画质", "中画质", "低画质"]:
        page.locator(f"button:text-is('{label}')").click()
        page.wait_for_timeout(600)
        check(f"切换{label}后场景仍在", page.locator("canvas").count() >= 1)

    # 7. 控制台错误（主流程）
    check("主流程无页面错误/控制台 error", len(errors) == 0, f"errors={errors[:3]}")


def main():
    part = sys.argv[1] if len(sys.argv) > 1 else "all"
    with sync_playwright() as p:
        browser = p.chromium.launch(
            executable_path=CHROME,
            args=["--enable-unsafe-swiftshader", "--use-angle=swiftshader"],
        )
        page = browser.new_page(viewport={"width": 1280, "height": 800})
        errors = []
        page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
        page.on("pageerror", lambda e: errors.append(str(e)))

        page.goto(URL, wait_until="networkidle")
        wait_ready(page)
        page.wait_for_timeout(1000)
        if part in ("a", "all"):
            run_part_a(page)
        if part in ("b", "all"):
            run_part_b(page, errors)
        browser.close()

    failed = [r for r in RESULTS if not r[1]]
    print(f"\n==== 共 {len(RESULTS)} 项，通过 {len(RESULTS)-len(failed)}，失败 {len(failed)} ====")
    sys.exit(1 if failed else 0)


if __name__ == "__main__":
    main()
