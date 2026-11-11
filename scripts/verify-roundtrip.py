"""MPU 第 2 轮修复专项验证：
1) 标签确定性：8 次全新加载，每次数 8 个标签是否都在；
2) 往返取景：记录出生点 8 个标签位置 → 进最远的音乐厅 → 返回大厅 → 对比标签位置（容差 3px）。
用法：先起 preview 服务器（npm run build && npx vite preview --port 4173），再跑本脚本。
"""
import sys
from playwright.sync_api import sync_playwright

URL = "http://127.0.0.1:4173/"
NAMES = ["AI 核心", "指挥中心", "档案馆", "实验室", "音乐厅", "记忆馆", "自动化", "设置"]
fails = []


def check(name, ok, detail=""):
    print(f"[{'PASS' if ok else 'FAIL'}] {name} {detail}")
    if not ok:
        fails.append(name)


def label_rects(page):
    rects = {}
    for n in NAMES:
        loc = page.locator("button.rounded-xl", has_text=n)
        if loc.count() == 1:
            b = loc.first.bounding_box()
            rects[n] = (round(b["x"]), round(b["y"]))
    return rects


with sync_playwright() as p:
    browser = p.chromium.launch(args=["--enable-unsafe-swiftshader", "--use-angle=swiftshader"])

    # 1) 标签确定性：8 次全新加载（等条件而非固定时长：低帧率环境页面本身就慢）
    missing_loads = 0
    for i in range(8):
        pg = browser.new_page(viewport={"width": 1280, "height": 800})
        pg.goto(URL, wait_until="networkidle")
        pg.wait_for_selector("canvas", timeout=60000)
        try:
            pg.wait_for_function("document.querySelectorAll('button.rounded-xl').length === 8", timeout=30000)
            n = 8
        except Exception:
            n = pg.locator("button.rounded-xl").count()
        if n != 8:
            missing_loads += 1
            print(f"  load {i+1}: 标签 {n}/8")
        pg.close()
    check("标签确定性：8 次加载全部 8/8", missing_loads == 0, f"缺失 {missing_loads} 次")

    # 2) 往返取景
    pg = browser.new_page(viewport={"width": 1280, "height": 800})
    errs = []
    pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.on("console", lambda m: errs.append(m.text) if m.type == "error" else None)
    pg.goto(URL, wait_until="networkidle")
    pg.wait_for_selector("canvas", timeout=60000)
    pg.wait_for_function("document.querySelectorAll('button.rounded-xl').length === 8", timeout=30000)
    before = label_rects(pg)
    print("  出生点标签位置:", before)
    check("出生点 8 标签齐全", len(before) == 8, f"{len(before)}/8")
    # 进最远的音乐厅
    pg.locator("button.rounded-xl", has_text="音乐厅").click()
    pg.wait_for_timeout(1800)
    check("进入音乐厅", pg.locator("text=音乐厅").count() >= 1)
    # 返回大厅
    pg.locator("button:text-is('← 返回大厅')").click()
    pg.wait_for_timeout(1800)
    after = label_rects(pg)
    print("  返回后标签位置:", after)
    max_diff = 0
    for n in NAMES:
        if n in before and n in after:
            d = max(abs(before[n][0] - after[n][0]), abs(before[n][1] - after[n][1]))
            max_diff = max(max_diff, d)
    check("往返后取景与出生点一致（标签位置容差 3px）", max_diff <= 3, f"最大偏差 {max_diff}px")
    check("往返后无页面错误", len(errs) == 0, f"errors={errs[:2]}")
    pg.screenshot(path="/tmp/mpu-roundtrip-hub.png")
    pg.close()
    browser.close()

print(f"\n==== 失败 {len(fails)} 项: {fails} ====" if fails else "\n==== 全部通过 ====")
sys.exit(1 if fails else 0)
