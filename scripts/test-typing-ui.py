"""Optional browser regression for the built Zotero practice page.
Run npm run build; install Python Playwright + Chromium; python scripts/test-typing-ui.py.
TYPEPAPERS_CHROMIUM may point to a local Chromium binary.
"""
from pathlib import Path
import os
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
SCREENSHOTS = os.getenv('TYPEPAPERS_UI_SCREENSHOTS')
SOURCE = """A bright bird sits on the fence.

WOMAN: The weather is lovely today.

We will walk through the quiet garden.

The small cat waits near the gate."""
SETTINGS = dict(layout=5, outline=False, notes=False, typewriter=False,
                articleSound=False, wordSound=False, speakerLabels=True,
                autoAdvance=True, autoPlayFirstSentence=False, hideWith="dictation")

with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.getenv("TYPEPAPERS_CHROMIUM"),
                                headless=True, args=["--no-sandbox", "--disable-dev-shm-usage"])
    page = browser.new_page(viewport={"width":1440,"height":1000})
    hide_key = "Control+d" if page.evaluate("navigator.platform.includes('Mac')") else "Alt+d"
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.goto((ROOT / "addon/content/practice.html").as_uri())
    page.wait_for_function("typeof window.startPractice === 'function'")

    def configure(**values):
        page.evaluate("opts=>window.configure(JSON.stringify(opts),()=>{})", {**SETTINGS, **values})

    def screenshot(name):
        if SCREENSHOTS:
            page.screenshot(path=str(Path(SCREENSHOTS)/name))

    def rows():
        return page.locator(".line[data-id]").evaluate_all("""els=>els.map(e=>({
          id:e.dataset.id, active:e.classList.contains('sentence'), done:e.classList.contains('typed'),
          underlines:[...e.querySelectorAll('.hide,.veil,.masked-context-word')].filter(w=>getComputedStyle(w).textDecorationLine.includes('underline')).map(w=>({
            text:w.textContent, color:getComputedStyle(w).color, width:w.getBoundingClientRect().width
          }))
        }))""")

    def blank(word):
        return word['color']=='rgba(0, 0, 0, 0)' and word['width']>0

    configure(mask=False, veil=False)
    page.evaluate("async text=>window.startPractice(text,0,()=>{})", SOURCE)
    page.wait_for_selector(".line.sentence")
    page.mouse.move(1150, 80)
    assert len(rows())==4 and all(not r['underlines'] for r in rows()),rows()
    screenshot("normal.png")
    print("Normal Type: no underlines in all four sentences")

    page.keyboard.press(hide_key)
    page.wait_for_selector(".article-content.dictation")
    page.wait_for_selector(".line[data-id='3'] .masked-context-word")
    a=rows()
    assert len(a)==4 and all(r['underlines'] for r in a),a
    assert all(blank(w) for r in a for w in r['underlines']),a
    assert all(w['text']!='WOMAN:' for w in a[1]['underlines'])
    assert page.locator(".line[data-id='1']").get_attribute("aria-label")=="Hidden sentence 2"
    screenshot("dictation.png")
    # Inactive masked words cannot be revealed by hover or by the normal source context menu.
    page.locator(".line[data-id='2'] .masked-context-word").first.hover()
    assert all(blank(w) for w in rows()[2]['underlines'])
    page.locator(".line[data-id='2'] .masked-context-word").first.click(button="right")
    assert page.locator(".mx-context-menu").count()==0
    page.mouse.move(1150, 80)
    print("Dictation: all unfinished sentences are masked with blanks, no hover/context-menu reveal")

    # Progress clears completed words, then advances and preserves the other placeholders.
    page.locator("#input").focus()
    page.keyboard.type("A bright ",delay=18)
    page.wait_for_function("document.querySelectorAll('#target .hide').length === 5")
    assert len(rows()[0]['underlines'])==5
    page.keyboard.type("bird sits on the fence.",delay=18)
    page.wait_for_function("document.querySelector('.line.sentence')?.dataset.id==='1'")
    b=rows()
    assert b[0]['done'] and not b[0]['underlines']
    assert b[1]['active'] and b[1]['underlines'] and all(r['underlines'] for r in b[2:])
    screenshot("progress.png")
    # Jump past a sentence; it stays hidden, not counted complete, and can still be selected.
    page.locator(".line[data-id='2']").click()
    page.wait_for_function("document.querySelector('.line.sentence')?.dataset.id==='2'")
    page.mouse.move(1150, 80)
    configure(mask=True, veil=False, speakerLabels=False)
    page.wait_for_function("[...document.querySelectorAll('.line[data-id=\"1\"] .masked-context-word')].some(e=>e.textContent==='WOMAN:')")
    c=rows()
    assert not c[0]['underlines'] and not c[1]['done']
    assert any(w['text']=='WOMAN:' for w in c[1]['underlines'])
    print("Progress, jumping and changed speaker filters preserve correct blanks")

    page.keyboard.press(hide_key)
    page.wait_for_selector(".article-content:not(.dictation)")
    page.wait_for_function("!document.querySelector('.masked-context-word,.hide,.veil')")
    assert all(not r['underlines'] for r in rows())

    # Memory hides the chosen range of the active sentence only; readable text has no lines.
    configure(mask=False, veil=True, wordsAhead=2)
    page.locator("#input").focus()
    page.keyboard.type("We ",delay=18)
    page.wait_for_selector("#target .veil")
    m=rows()
    assert all(not r['underlines'] for r in m if not r['active'])
    assert any(r['underlines'] for r in m if r['active'])
    screenshot("memory.png")
    page.keyboard.press(hide_key)
    page.wait_for_function("!document.querySelector('.masked-context-word,.hide,.veil')")
    assert all(not r['underlines'] for r in rows())
    assert not errors,errors
    print("Memory: only actually hidden words are underlined; normal mode stays unlined")
    def current_start():
        return int(page.locator("#target .current .word-wrap").get_attribute("data-start"))

    for mode in ("type", "dictation", "memory"):
        page.reload()
        page.wait_for_function("typeof window.startPractice === 'function'")
        configure(mask=mode=="dictation", veil=mode=="memory", skipSpace=True)
        page.evaluate("async text=>window.startPractice(text,0,()=>{})", SOURCE)
        page.locator("#input").focus()
        page.keyboard.type("A")
        page.keyboard.press("Tab")
        assert current_start()==9  # pending space, skip "bright"
        page.keyboard.press("Shift+Tab")
        assert current_start()==2
        page.keyboard.type("br ")
        assert current_start()==2 and not page.locator("#target .input-missed").count()
        page.keyboard.press("Tab")
        assert current_start()==9
        missed=page.locator("#target .input-missed").all_text_contents()
        assert "".join(missed)==("" if mode=="type" else "ight")
        page.keyboard.press("Shift+Tab")
        page.keyboard.press("Shift+Tab")
        assert current_start()==0
        page.keyboard.type("A  ")
        assert current_start()==2
        if mode!="type":
            configure(mask=mode=="dictation", veil=mode=="memory", spaceSkipsWord=True)
            page.keyboard.press("Space")
            assert current_start()==9
    assert not errors,errors
    print("Word navigation and optional Space skipping work across typing modes")
    browser.close()
