// Turns on the dictation that belongs to the Mac, as its own shortcut or menu item would.
// Zotero for Mac may not use the microphone, but dictation can write into any text field.
// Elsewhere the plugin listens itself (src/ear.js). Returns false when dictation could not be asked.
function startDictation({ctypes}) {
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
