// Records the microphone through Windows itself (winmm.dll), because Zotero for Windows is built without
// microphone support: getUserMedia is refused there, or gives a test tone.
// onSound receives Float32Array pieces of 50 ms, onEnd is called if the microphone disappears.
// Returns {rate, close}. Throws an error named NotFoundError without a microphone.
var openMicrophone = function ({ctypes, setInterval, clearInterval, onSound, onEnd}) {
  const RATE = 16000, PIECE = 800, PIECES = 20, DONE = 1, DEFAULT_DEVICE = 0xFFFFFFFF;
  const {uint16_t: word, uint32_t: dword, uintptr_t: pointer, int16_t: sample} = ctypes;
  const Format = new ctypes.StructType("WAVEFORMATEX", [{tag: word}, {channels: word}, {rate: dword}, {bytesPerSecond: dword},
    {blockAlign: word}, {bits: word}, {extra: word}]);
  const Header = new ctypes.StructType("WAVEHDR", [{data: sample.ptr}, {length: dword}, {recorded: dword}, {user: pointer},
    {flags: dword}, {loops: dword}, {next: ctypes.voidptr_t}, {reserved: pointer}]);
  const winmm = ctypes.open("winmm.dll"), kernel = ctypes.open("kernel32.dll");
  const api = (name, ...types) => winmm.declare(name, ctypes.winapi_abi, dword, ...types);
  const count = api("waveInGetNumDevs"), open = api("waveInOpen", ctypes.voidptr_t.ptr, dword, Format.ptr, pointer, pointer, dword);
  const [prepare, unprepare, add] = ["waveInPrepareHeader", "waveInUnprepareHeader", "waveInAddBuffer"].map(name => api(name, ctypes.voidptr_t, Header.ptr, dword));
  const [start, reset, end] = ["waveInStart", "waveInReset", "waveInClose"].map(name => api(name, ctypes.voidptr_t));
  const copy = kernel.declare("RtlMoveMemory", ctypes.winapi_abi, ctypes.void_t, sample.ptr, sample.ptr, ctypes.size_t);
  const fail = (name, message) => { winmm.close(); kernel.close(); throw Object.assign(new Error(message), {name}) };

  if (!count()) fail("NotFoundError", "no microphone");
  const handle = ctypes.voidptr_t(), format = Format(1, 1, RATE, RATE * 2, 2, 16, 0);
  const refused = open(handle.address(), DEFAULT_DEVICE, format.address(), 0, 0, 0);
  if (refused) fail(refused === 2 || refused === 6 ? "NotFoundError" : "NotReadableError", "waveInOpen " + refused);

  // Windows writes into these while recording, so they must stay referenced until close.
  const buffers = Array.from({length: PIECES}, () => {
    const sound = sample.array(PIECE)(), header = Header();
    header.data = sound.addressOfElement(0);
    header.length = PIECE * 2;
    prepare(handle, header.address(), Header.size);
    add(handle, header.address(), Header.size);
    return {sound, header};
  });
  let timer, next = 0;
  const close = () => {
    if (!timer) return;
    clearInterval(timer);
    timer = null;
    reset(handle);
    for (const {header} of buffers) unprepare(handle, header.address(), Header.size);
    end(handle);
    winmm.close();
    kernel.close();
  };
  timer = setInterval(() => {
    while (timer && buffers[next].header.flags & DONE) {
      const {sound, header} = buffers[next], piece = new Int16Array(header.recorded / 2);
      if (piece.length) copy(piece, sound.addressOfElement(0), header.recorded);
      next = (next + 1) % PIECES;
      if (add(handle, header.address(), Header.size)) { close(); return onEnd() }
      if (piece.length) onSound(Float32Array.from(piece, x => x / 32768));
    }
  }, 40);
  const stopped = start(handle);
  if (stopped) { close(); throw Object.assign(new Error("waveInStart " + stopped), {name: "NotReadableError"}) }
  return {rate: RATE, close};
};
