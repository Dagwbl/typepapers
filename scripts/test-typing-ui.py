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
        configure(mask=mode=="dictation", veil=mode=="memory", skipSpace=True, stopOnError=True)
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
            configure(mask=mode=="dictation", veil=mode=="memory", spaceSkipsWord=True, stopOnError=True)
            page.keyboard.press("Space")
            assert current_start()==9
    assert not errors,errors
    print("Word navigation and optional Space skipping work across typing modes")

    for mode in ("type", "dictation", "memory"):
        page.reload()
        page.wait_for_function("typeof window.startPractice === 'function'")
        configure(mask=mode=="dictation", veil=mode=="memory", skipSpace=True,
                  stopOnError=False, spaceSkipsWord=False, hyphens=False)
        page.evaluate("async text=>window.startPractice(text,0,()=>{})",
                      "And this is Chang-woo.\n\nThe next sentence is short.")
        page.locator("#input").focus()
        page.keyboard.type("And this is Chang")
        page.keyboard.press("Space")
        miss = page.locator("#target .input-missed")
        assert miss.all_text_contents() == ["\u00a0"], mode
        assert miss.evaluate("e=>getComputedStyle(e).backgroundColor") != "rgba(0, 0, 0, 0)"
        assert miss.evaluate("e=>getComputedStyle(e).boxShadow") == "none"
        screenshot(f"wrong-space-{mode}.png")
        page.keyboard.type("x")
        assert miss.all_text_contents() == ["\u00a0", "x"], mode
        page.keyboard.type("oo.")
        page.wait_for_function("document.querySelector('.line.sentence')?.dataset.id==='1'")
        assert page.locator(".context[data-id='0'] .input-missed").all_text_contents() == ["-", "w"], mode
    print("An incorrect Space is highlighted while typing and becomes a highlighted hyphen after advancing")

    page.reload()
    page.wait_for_function("typeof window.startPractice === 'function'")
    configure(mask=False, veil=False, stopOnError=True, skipSpace=False)
    page.evaluate("async text=>window.startPractice(text,0,()=>{})", SOURCE)
    page.locator("#input").focus()
    page.keyboard.type("Ax")
    wrong = page.locator("#target .input-wrong")
    assert wrong.all_text_contents() == ["x"]
    page.keyboard.press("Space")
    assert wrong.count() == 0
    page.keyboard.type("x")
    assert wrong.all_text_contents() == ["x"]
    assert wrong.evaluate("e=>getComputedStyle(e).backgroundColor") != "rgba(0, 0, 0, 0)"
    page.keyboard.type("b")
    assert wrong.count() == 0
    assert not errors,errors
    print("Stopping at a wrong key highlights what was typed until corrected")

    page.add_init_script("""(() => {
      Object.defineProperty(navigator,'platform',{get:()=> 'MacIntel'});
      Object.defineProperty(window,'speechSynthesis',{value:{
        getVoices:()=>[{voiceURI:'test',lang:'en-US',localService:true}], addEventListener(){},
        speak(utterance){window.promptAudio=utterance}, cancel(){}
      }});
      window.SpeechSynthesisUtterance=class {constructor(text){this.text=text}};
    })()""")
    page.reload()
    page.wait_for_function("typeof window.startPractice === 'function'")
    configure(mask=True, veil=False, repeatAfter=True, listenWith="system", voice="test")
    page.evaluate("""() => window.connectPaper({
      dictate:()=>{window.dictationStopRequested=false; window.dictationActive=true; return true},
      dictating:()=>!!window.dictationActive,
      stopDictation:()=>window.dictationStopRequested=true
    })""")
    page.evaluate("async text=>window.startPractice(text,0,()=>{})", SOURCE)
    page.keyboard.press("Alt+Enter")
    page.wait_for_function("window.promptAudio?.text === 'A bright bird sits on the fence.'")
    page.evaluate("window.promptAudio.onend()")
    page.wait_for_function("window.dictationActive")
    voice = page.locator("#speak-input")
    voice.evaluate("""e=>e.addEventListener('blur',()=>{
      if(window.dictationStopRequested) window.dictationActive=false
    })""")
    page.evaluate("window.firstPrompt=window.promptAudio")
    page.locator("#play").click()
    page.wait_for_function("window.promptAudio !== window.firstPrompt")
    assert not page.evaluate("window.dictationActive")
    assert not voice.evaluate("e=>e===document.activeElement")
    page.evaluate("window.promptAudio.onend()")
    page.wait_for_function("window.dictationActive")
    voice.fill("A bright bird sits on the fence.")
    page.wait_for_function("window.promptAudio?.text === 'The weather is lovely today.'", timeout=5000)
    assert not page.evaluate("window.dictationActive")
    page.evaluate("window.promptAudio.onend()")
    page.wait_for_function("window.dictationActive")
    voice.fill("The weather is lovely")
    page.wait_for_function("window.promptAudio?.text === 'We will walk through the quiet garden.'", timeout=5000)
    assert page.locator("#repeat-missed").count() == 1
    assert not page.evaluate("window.dictationActive")
    page.evaluate("window.promptAudio.onend()")
    page.wait_for_function("window.dictationActive")
    assert not errors,errors
    print("Repeat releases the dictation field for replay and the next prompt, then resumes listening")

    page.keyboard.press("Alt+Enter")
    page.evaluate("async text=>window.startPractice(text,0,()=>{})", "Yes.\n\nThey are ready.\n\nHere comes the next sentence.")
    page.keyboard.press("Alt+Enter")
    page.wait_for_function("window.promptAudio?.text === 'Yes.'")
    page.evaluate("window.promptAudio.onend()")
    page.wait_for_function("window.dictationActive")
    voice.evaluate("""e=>e.addEventListener('blur',()=>{
      if(window.dictationStopRequested) window.dictationActive=false
    })""")
    page.clock.install()
    noise = "red blue green purple orange"
    voice.fill(noise)
    page.clock.run_for(2000)
    assert page.evaluate("window.promptAudio.text") == "Yes."
    voice.fill(noise + " silver")
    page.clock.run_for(1000)
    assert page.evaluate("window.promptAudio.text") == "Yes."
    page.clock.run_for(1000)
    page.wait_for_function("window.promptAudio?.text === 'They are ready.'", timeout=3000)
    review = page.locator("#repeat-missed")
    assert "1 not caught" in review.get_attribute("title")
    assert "typed" not in page.locator(".context[data-id='0']").get_attribute("class").split()
    page.evaluate("window.promptAudio.onend()")
    page.wait_for_function("window.dictationActive")
    voice.fill(noise + " silver copper violet")
    page.clock.run_for(2000)
    assert page.evaluate("window.promptAudio.text") == "They are ready."
    voice.fill(noise + " silver copper violet black")
    page.clock.run_for(500)
    voice.fill(noise + " silver copper violet black. They are ready.")
    page.clock.run_for(1500)
    page.wait_for_function("window.promptAudio?.text === 'Here comes the next sentence.'", timeout=3000)
    assert "1 not caught" in review.get_attribute("title")
    page.evaluate("window.promptAudio.onend()")
    page.wait_for_function("window.dictationActive")
    review.click()
    page.wait_for_function("window.promptAudio?.text === 'Yes.'", timeout=3000)
    page.evaluate("window.promptAudio.onend()")
    page.wait_for_function("window.dictationActive")
    voice.fill("Yes.")
    page.clock.run_for(1500)
    assert review.count() == 0
    assert not errors,errors
    print("Repeat skips an overlong unmatched attempt after a pause, accepts late matches, and offers review")
    browser.close()
