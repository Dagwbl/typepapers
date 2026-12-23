// Turns on the dictation that belongs to the computer, as its own shortcut or menu item would.
// It is the default on the Mac and a choice on Windows; otherwise the plugin listens itself (src/ear.js).
// Returns false when it could not be asked, so the page can name the shortcut instead.
async function startDictation({ctypes,platform,wait,focused}) {
  if (platform === "win") {
    const user32 = ctypes.open("user32.dll");
    try {
      const pressed = user32.declare("GetAsyncKeyState", ctypes.winapi_abi, ctypes.int16_t, ctypes.int);
      const press = user32.declare("keybd_event", ctypes.winapi_abi, ctypes.void_t,
        ctypes.uint8_t, ctypes.uint8_t, ctypes.uint32_t, ctypes.uintptr_t);
      // Shift, Ctrl and Alt: a shortcut's keys must be up first, or Windows sees Alt + Win + H.
      const held = () => [0x10, 0x11, 0x12].some(key => pressed(key) < 0);
      for (let i = 0; held(); i++) {
        if (i === 40) return false;
        await wait(50);
      }
      const WIN = 0x5B, H = 0x48, EXTENDED = 1, UP = 2;
      press(WIN, 0, EXTENDED, 0);
      press(H, 0, 0, 0);
      press(H, 0, UP, 0);
      press(WIN, 0, EXTENDED | UP, 0);
      return true;
    } finally { user32.close(); }
  }
  if (platform === "mac") {
    const mine = ++macDictationRound;
    const active = () => macDictation(ctypes, "state");
    // macOS ignores a start while an earlier dictation still runs, so that one has to end first.
    // It may also ignore the first start, which only launches its dictation. So this looks whether it listens.
    for (let attempt = 0; attempt < 3; attempt++) {
      macDictation(ctypes, "stop");
      for (let i = 0; i < 20 && active(); i++) await wait(50);
      await wait(100);
      if (mine !== macDictationRound || !macDictation(ctypes, "start")) return false;
      for (let i = 0; i < 25; i++) {
        await wait(100);
        if (active() !== false) return true;
        // Another window means that macOS is asking whether to turn on its dictation. Leave that to the reader.
        if (mine !== macDictationRound || !focused()) return false;
      }
    }
  }
  return false;
}
// Only the Mac can be told to stop. Its dictation would otherwise go on, and write into the next field.
function stopDictation({ctypes,platform}) {
  if (platform !== "mac") return;
  macDictationRound++;
  macDictation(ctypes, "stop");
}
// Whether the computer's dictation is listening: true, false, or null where it cannot be known.
function dictationActive({ctypes,platform}) {
  return platform === "mac" ? macDictation(ctypes, "state") : null;
}
var macDictationRound = 0;
// start: the action of Edit > Start Dictation. AppKit's stopDictation: is the same toggle and can start it instead.
// stop: takes the text field away from macOS for a moment, as another window would. That ends dictation at once.
// state: whether it listens, from what the Edit menu goes by. null if this macOS does not tell.
function macDictation(ctypes, what) {
  const objc = ctypes.open("/usr/lib/libobjc.A.dylib");
  try {
    const id = ctypes.voidptr_t, text = ctypes.char.ptr, abi = ctypes.default_abi;
    const classNamed = objc.declare("objc_getClass", abi, id, text);
    const selector = objc.declare("sel_registerName", abi, id, text);
    const ask = objc.declare("objc_msgSend", abi, id, id, id);
    if (what === "state") {
      const manager = classNamed("NSDictationManager");
      if (manager.isNull()) return null;
      const field = objc.declare("class_getInstanceVariable", abi, id, id, text)(manager, "_lastDictationState");
      const known = objc.declare("class_getClassMethod", abi, id, id, id)(manager, selector("defaultManager"));
      if (field.isNull() || known.isNull()) return null;
      const offset = objc.declare("ivar_getOffset", abi, ctypes.intptr_t, id)(field);
      const whole = value => BigInt(ctypes.cast(value, ctypes.intptr_t).value.toString());
      const place = whole(ask(manager, selector("defaultManager"))) + BigInt(offset.toString());
      return String(ctypes.cast(ctypes.voidptr_t(ctypes.UInt64(String(place))), ctypes.int64_t.ptr).contents) !== "0";
    }
    if (what === "stop") {
      const field = ask(classNamed("NSTextInputContext"), selector("currentInputContext"));
      if (!field.isNull()) for (const step of ["deactivate", "activate"]) ask(field, selector(step));
      return true;
    }
    const sendAction = objc.declare("objc_msgSend", abi, ctypes.bool, id, id, id, id, id);
    const app = ask(classNamed("NSApplication"), selector("sharedApplication"));
    return !!sendAction(app, selector("sendAction:to:from:"), selector("startDictation:"), null, app);
  } finally { objc.close(); }
}
