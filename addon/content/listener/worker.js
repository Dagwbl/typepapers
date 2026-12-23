import { _ as W, c as q, a as X, d as J, e as K, b as Q, g as Y, h as Z, i as ee } from "./shared.js";
const v = 16e3, w = 512;
function te(e) {
  const t = e / v, s = Math.ceil(12 * Math.max(1, t)), n = Math.min(1, 1 / t) * 0.92, a = /* @__PURE__ */ new Map(), c = (o) => {
    const l = Math.round(o * 1e3);
    if (!a.has(l)) {
      const f = Float32Array.from({ length: 2 * s }, (p, _) => {
        const k = _ - s + 1 - l / 1e3, d = Math.PI * k;
        return (k ? Math.sin(d * n) / d : n) * (0.5 + 0.5 * Math.cos(d / s)) * (Math.abs(k) <= s);
      }), g = f.reduce((p, _) => p + _, 0);
      a.set(l, f.map((p) => p / g));
    }
    return a.get(l);
  };
  let i = new Float32Array(s - 1), r = s - 1;
  return (o) => {
    const l = new Float32Array(i.length + o.length), f = [];
    for (l.set(i), l.set(o, i.length); Math.floor(r) + s < l.length; r += t) {
      const p = Math.floor(r), _ = c(r - p), k = p - s + 1;
      let d = 0;
      for (let A = 0; A < _.length; A++) d += _[A] * l[k + A];
      f.push(d);
    }
    const g = Math.max(0, Math.min(l.length, Math.floor(r) - s + 1));
    return i = l.slice(g), r -= g, Float32Array.from(f);
  };
}
const j = 10, se = 16, ne = 190, oe = 7, P = 440;
function re() {
  let e = [], t = [], s = !1, n = 0, a = 0, c = 0;
  const i = (o) => {
    const l = new Float32Array(o.length * w);
    return o.forEach((f, g) => l.set(f, g * w)), l;
  };
  function r(o = 0) {
    e = o ? e.slice(-o) : [], t = o ? t.slice(-o) : [], s = !1, n = a = c = 0;
  }
  return {
    // Returns the sound of a stretch when it has ended.
    add(o, l) {
      if (e.push(o), t.push(l), !s)
        return e.length > j + 2 && (e.shift(), t.shift()), l < 0.5 || !(t.at(-2) >= 0.5) || (s = !0, a = 2, c = e.length), null;
      if (l >= 0.35 ? (n = 0, a++, c = e.length) : n++, n >= (e.length > ne ? oe : se)) {
        const p = a > 3 ? i(e) : null;
        return r(j), p;
      }
      if (e.length < P) return null;
      let f = P - 90;
      for (let p = f; p < P - 10; p++) t[p] < t[f] && (f = p);
      const g = i(e.slice(0, f));
      return e = e.slice(f), t = t.slice(f), n = 0, a = c = e.length, g;
    },
    get open() {
      return s && a > 3;
    },
    get quiet() {
      return n;
    },
    get last() {
      return c;
    },
    // the last frame with a voice in this stretch
    sound: () => i(e),
    reset: r
  };
}
function D(e = 2) {
  let t = 0, s = 0, n = !1;
  const a = [];
  return {
    pauses: a,
    // Returns true when a long pause has just ended.
    add(c) {
      const i = c >= 0.5, r = i && s >= 0.5;
      if (s = c, !i)
        return t++, !1;
      if (!r) return !1;
      const o = t * w / v, l = n && o >= e;
      return l && a.push(Math.round(o * 10) / 10), n = !0, t = 0, l;
    }
  };
}
function ae(e, t, s, n = []) {
  if (!e.length) return new Set(n);
  const a = /* @__PURE__ */ new Set(), c = new Set(e.slice(1).map((i, r) => e[r] + " " + i));
  for (let i = 0; i < t.length - 1; i++) {
    if (e.at(-1) !== t[i] || c.has(t[i] + " " + t[i + 1])) continue;
    let r = i, o = e.length - 1;
    if (!s(t[i + 1])) for (; !s(t[r]) && r && o && e[o - 1] === t[r - 1]; )
      r--, o--;
    (s(t[i + 1]) || s(t[r])) && a.add(t[i + 1]);
  }
  return a;
}
function V(e) {
  for (let t = 1; t <= 12; t++) {
    const s = t < 4 ? 3 : 2;
    if (e.length < t * s) break;
    let n = e.length - 1;
    const a = e.length - t * (s - 1);
    for (; n >= a && e[n] === e[n - t]; ) n--;
    if (n < a) return t * (s - 1);
  }
  return 0;
}
function le(e) {
  return e.replace(/(^|[.?!,])(?:\s*\d{1,2}\.)+(?=\s|$)/g, "$1").trim();
}
const S = "onnx-community/moonshine-base-ONNX", ie = "onnx-community/silero-vad", z = W.backends.onnx;
z.wasm.wasmPaths = new URL("../kokoro/", self.location.href).href;
z.wasm.numThreads = 1;
z.wasm.proxy = !1;
let B;
function C() {
  return B ??= (async () => {
    const e = /* @__PURE__ */ new Map();
    let t = -1;
    const s = (o) => {
      if (o.status !== "progress" || !o.total) return;
      e.set(o.name + o.file, [o.loaded, o.total]);
      let l = 0, f = 0;
      for (const [p, _] of e.values())
        l += p, f += _;
      if (f < 4e7) return;
      const g = Math.floor(100 * l / f);
      g > t && self.postMessage({ type: "progress", percent: t = g });
    }, n = { device: "wasm", progress_callback: s }, [a, c, i, r] = await Promise.all([
      J.from_pretrained(S, { ...n, dtype: "q8" }),
      K.from_pretrained(S, { progress_callback: s }),
      Q.from_pretrained(S, { progress_callback: s }),
      Y.from_pretrained(ie, { ...n, dtype: "fp32", config: { model_type: "custom" } })
    ]);
    return { speech: a, processor: c, tokenizer: i, voice: r, starts: (o) => i.model.vocab[o]?.startsWith("▁") };
  })().then((e) => (self.postMessage({ type: "ready" }), e), (e) => {
    throw B = null, e;
  });
}
const ce = 3;
class fe extends ee {
  constructor(t) {
    super(), Object.assign(this, t);
  }
  _call(t, s) {
    const n = s[0].data, a = t[0].slice(1).map(Number);
    V(a) && (n[this.end] = 1 / 0);
    for (const c of ae(a, this.expected, this.starts, this.openings)) n[c] += ce;
    return s;
  }
}
let G = [], H = [], E = [];
async function N(e) {
  const { speech: t, processor: s, tokenizer: n, starts: a } = await C();
  if (E !== null) {
    const o = E.map((l) => n.encode(" " + l.replace(/[‐‑–—]/g, "-"), { add_special_tokens: !1 }));
    G = o.flat(), H = o.map((l) => l[0]), E = null;
  }
  const c = new Z();
  c.push(new fe({ expected: G, openings: H, starts: a, end: t.generation_config.eos_token_id }));
  let r = (await t.generate({
    ...await s(e),
    logits_processor: c,
    max_new_tokens: Math.ceil(e.length / v * 9) + 4
  })).tolist()[0].slice(1).map(Number);
  return r.at(-1) === t.generation_config.eos_token_id && (r = r.slice(0, -1)), r = r.slice(0, r.length - V(r)), r.length ? le(n.decode(r, { skip_special_tokens: !0 })) : "";
}
const ue = new q("int64", [BigInt(v)], []);
let I = null;
async function pe(e) {
  const { voice: t } = await C(), { output: s, stateN: n } = await t({
    input: new q("float32", e, [1, w]),
    sr: ue,
    state: I || new q("float32", new Float32Array(256), [2, 1, 128])
  });
  return I = n, s.data[0];
}
let O, b = new Float32Array(0), M = [], F = [], m = "", y = 0, T = !1, R = D(), x = !1, u = 0;
const h = re();
function U() {
  u++, M = [], F = [], m = "", y = 0, I = null, R = D(), x = !1, b = new Float32Array(0), h.reset();
}
function he(e) {
  const t = O(e), s = new Float32Array(b.length + t.length);
  s.set(b), s.set(t, b.length);
  let n = 0;
  for (; n + w <= s.length; n += w) M.push(s.slice(n, n + w));
  b = s.slice(n);
}
const L = () => self.postMessage({ type: "text", round: u, text: [...F, m].filter(Boolean).join(" ") });
async function $() {
  if (!T) {
    T = !0;
    try {
      for (; ; ) {
        const e = u;
        for (; M.length && e === u; ) {
          const t = M.shift(), s = h.last, n = await pe(t);
          if (e !== u) break;
          R.add(n) && self.postMessage({ type: "pauses", round: u, pauses: R.pauses });
          const a = h.add(t, n);
          if (!a) {
            !h.open && !s && (m = "");
            continue;
          }
          const c = m && y === s && !h.open ? m : await N(a);
          if (e !== u) break;
          F.push(c), m = "", y = 0, L();
        }
        if (e === u && h.open && (h.last - y >= 14 || h.quiet >= 4 && h.last > y)) {
          const t = h.last, s = await N(h.sound());
          e === u && (y = t, m = s, L());
        }
        if (e === u && x && !M.length) {
          if (h.open) {
            const t = await N(h.sound());
            e === u && (F.push(t), m = "", L());
          }
          e === u && (x = !1, h.reset(), self.postMessage({ type: "ended", round: u }));
        }
        if (await new Promise((t) => setTimeout(t)), !M.length && !x) break;
      }
    } catch (e) {
      self.postMessage({ type: "failed", message: String(e?.message || e) });
    }
    T = !1;
  }
}
self.onmessage = ({ data: e }) => {
  X(e) || (e.type === "load" ? C().catch((t) => self.postMessage({ type: "failed", message: String(t?.message || t) })) : e.type === "start" ? (U(), u = e.round, O = te(e.rate)) : e.type === "stop" ? (U(), u = -1) : e.type === "end" && e.round === u ? (x = !0, $()) : e.type === "expect" ? E = e.sentences : e.type === "sound" && O && e.round === u && (he(e.sound), $()));
};
