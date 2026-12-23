import { I as b, _ as A, a as D, b as I, v as _, f as g, W as O } from "./shared.js";
const k = "JonaWhisper/jonawhisper-gec-t5-small-onnx", v = "240e0e34d7638690212367d9ecfcd501c9327cc9", x = (e) => `https://huggingface.co/${k}/resolve/${v}/${e}`, E = [x("encoder_model_int8.onnx"), 35518119], M = [x("decoder_model_int8.onnx"), 58449240], T = new URL("../kokoro/", self.location.href).href;
for (const e of [b.wasm, A.backends.onnx.wasm])
  e.wasmPaths = T, e.numThreads = 1, e.proxy = !1;
const U = 1, B = 200;
let h = 0, u = -1;
async function m([e, t]) {
  const o = await g.match(e);
  if (o) return new Uint8Array(await o.arrayBuffer());
  const r = await fetch(e);
  if (!r.ok) throw new Error("Download failed: " + r.status);
  const a = new Uint8Array(t), i = r.body.getReader();
  let s = 0;
  for (let n; !(n = await i.read()).done; ) {
    if (s + n.value.length > t) throw new Error("Unexpected file size");
    a.set(n.value, s), s += n.value.length, h += n.value.length;
    const c = Math.floor(100 * h / (E[1] + M[1]));
    c > u && self.postMessage({ type: "progress", percent: u = c });
  }
  if (s !== t) throw new Error("The download was cut off");
  return await g.put(e, new Response(a)), a;
}
let y;
function R() {
  return y ??= (async () => {
    h = 0, u = -1;
    const e = await I.from_pretrained(k, { revision: v }), t = await _.create(await m(E)), o = await _.create(await m(M));
    return { tokenizer: e, encoder: t, decoder: o };
  })().then((e) => (self.postMessage({ type: "ready" }), e), (e) => {
    throw y = null, e;
  });
}
const p = (e) => new O("int64", BigInt64Array.from(e, BigInt), [1, e.length]);
async function C(e) {
  const { tokenizer: t, encoder: o, decoder: r } = await R(), a = t.encode("gec: " + e), i = p(a.map(() => 1)), { last_hidden_state: s } = await o.run({ input_ids: p(a), attention_mask: i }), n = [0], c = Math.min(B, a.length * 2);
  for (; n.length < c; ) {
    const { logits: f } = await r.run({ input_ids: p(n), encoder_attention_mask: i, encoder_hidden_states: s }), w = f.data.subarray(f.data.length - f.dims[2]);
    let d = 0;
    for (let l = 1; l < w.length; l++) w[l] > w[d] && (d = l);
    if (d === U) return t.decode(n.slice(1), { skip_special_tokens: !0 });
    n.push(d);
  }
  return e;
}
self.onmessage = async ({ data: e }) => {
  if (!D(e))
    try {
      e.type === "load" ? await R() : e.type === "correct" && self.postMessage({ type: "corrected", id: e.id, text: await C(e.text) });
    } catch (t) {
      self.postMessage({ type: "failed", id: e.id, message: String(t?.message || t) });
    }
};
