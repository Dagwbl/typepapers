// Turns on the dictation that belongs to the computer, as its own shortcut or menu item would.
// Zotero for Mac may not use the microphone, but dictation can write into any text field.
// On Windows it is a choice in Settings; otherwise the plugin listens itself (src/ear.js).
// Returns false when it could not be asked, so the page can name the shortcut instead.
async function startDictation({ctypes,platform,wait}) {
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
    const objc = ctypes.open("/usr/lib/libobjc.A.dylib");
    try {
      const id = ctypes.voidptr_t, text = ctypes.char.ptr, abi = ctypes.default_abi;
      const classNamed = objc.declare("objc_getClass", abi, id, text);
      const selector = objc.declare("sel_registerName", abi, id, text);
      const ask = objc.declare("objc_msgSend", abi, id, id, id);
      const sendAction = objc.declare("objc_msgSend", abi, ctypes.bool, id, id, id, id, id);
      const app = ask(classNamed("NSApplication"), selector("sharedApplication"));
      // The same action as Edit > Start Dictation.
      return !!sendAction(app, selector("sendAction:to:from:"), selector("startDictation:"), null, app);
    } finally { objc.close(); }
  }
  return false;
}
