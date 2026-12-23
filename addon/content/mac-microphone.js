// Zotero for Mac may not use the microphone, and macOS holds everything it starts directly to the same rule.
// A separate app has its own permission, so macOS itself makes a small one from mac-recorder.js, on this Mac.
// It asks once whether "Type Papers" may use the microphone, and records while Speak listens.
// The sound passes through a private temporary folder, which is removed when listening ends.
var openMacMicrophone = async function ({IOUtils, PathUtils, run, source, home, setTimeout, onSound, onEnd, onAsk}) {
  const wait = ms => new Promise(done => setTimeout(done, ms));
  const error = (name, message) => Object.assign(new Error(message), {name});
  const app = PathUtils.join(home, "Type Papers.app"), made = PathUtils.join(home, "mac-recorder.js");
  const ID = "org.typepapers.microphone";

  async function make() {
    const compile = async () => {
      await IOUtils.remove(app, {recursive: true, ignoreAbsent: true});
      await run("/usr/bin/osacompile", ["-l", "JavaScript", "-o", app, draft]);
    };
    const draft = PathUtils.join(home, "draft.js"), inside = (...path) => PathUtils.join(app, "Contents", ...path);
    await IOUtils.makeDirectory(home, {ignoreExisting: true});
    await IOUtils.writeUTF8(draft, source);
    await compile();
    try {
      // Its name and reason in the question of macOS. The change needs a new signature.
      await IOUtils.move(inside("MacOS", "applet"), inside("MacOS", "Type Papers"));
      const settings = [["CFBundleExecutable", "-string", "Type Papers"], ["CFBundleIdentifier", "-string", ID], ["LSUIElement", "-bool", "true"],
        ["NSMicrophoneUsageDescription", "-string", "Type Papers listens while you practice speaking. Your voice stays on this Mac."]];
      for (const setting of settings) await run("/usr/bin/plutil", ["-replace", ...setting, inside("Info.plist")]);
      await run("/usr/bin/codesign", ["--force", "--sign", "-", app]);
      // A permission given to an earlier version of the helper does not fit this one.
      await run("/usr/bin/tccutil", ["reset", "Microphone", ID]).catch(() => {});
    } catch (err) { await compile() }
    await IOUtils.move(draft, made);
  }
  const current = await IOUtils.readUTF8(made).catch(() => "") === source && await IOUtils.exists(app);
  if (!current) await make();

  const folder = await IOUtils.createUniqueDirectory(PathUtils.tempDir, "typepapers-microphone", 0o700);
  const file = name => PathUtils.join(folder, name);
  const state = () => IOUtils.readUTF8(file("state")).catch(() => "");
  let open = true, renewed = 0;
  const close = async () => {
    if (!open) return;
    open = false;
    await IOUtils.remove(file("alive"), {ignoreAbsent: true});
    await wait(1500);
    await IOUtils.remove(folder, {recursive: true, ignoreAbsent: true});
  };
  const renew = async () => {
    if (Date.now() - renewed < 1000) return;
    renewed = Date.now();
    await IOUtils.writeUTF8(file("alive"), "");
  };
  try {
    await renew();
    await run("/usr/bin/open", ["-g", "-n", app, "--args", folder]);
    for (let started = Date.now(), now; (now = await state()) !== "on"; await wait(60)) {
      if (now === "asking") { onAsk(); started = Date.now() }
      if (now === "denied") throw error("NotAllowedError", "not allowed by macOS");
      if (now === "missing") throw error("NotFoundError", "no microphone");
      if (Date.now() - started > 12000) throw error("NotReadableError", "the helper did not answer");
      await renew();
    }
  } catch (err) { close(); throw err }

  (async () => {
    let at = 0;
    while (open) {
      await renew();
      const bytes = await IOUtils.read(file("sound.wav"), {offset: at}).catch(() => null);
      if (!open) break;
      if (bytes && !at) at = soundStart(bytes);
      else if (bytes?.length > 1) {
        const count = bytes.length >> 1, view = new DataView(bytes.buffer, bytes.byteOffset), sound = new Float32Array(count);
        for (let i = 0; i < count; i++) sound[i] = view.getInt16(i * 2, true) / 32768;
        at += count * 2;
        onSound(sound);
        continue;
      } else if (!bytes || await state() === "gone") { close(); return onEnd() }
      await wait(60);
    }
  })().catch(err => { close(); onEnd(err) });
  return {rate: 24000, close};

  // Where the sound begins in a WAV file, or 0 while its header is not complete.
  function soundStart(bytes) {
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.length);
    for (let i = 12; i + 8 <= bytes.length; i += 8 + view.getUint32(i + 4, true) + (view.getUint32(i + 4, true) & 1))
      if (view.getUint32(i) === 0x64617461) return i + 8;  // "data"
    return 0;
  }
};
