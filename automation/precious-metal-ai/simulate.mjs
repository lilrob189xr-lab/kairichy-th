// Offline stand-in for Make: runs scenario.json with fake Messenger, Telegram,
// OpenRouter and data stores. No network. It approximates Make's documented
// behaviour; it is not Make, so a live test run is still needed.
import { readFileSync } from "node:fs";

const read = (f) => JSON.parse(readFileSync(new URL(f, import.meta.url), "utf8"));
const structures = read("data-structures.json");
export const STORES = { __DS_STATE__: "kairichy_precious_state", __DS_CONFIG__: "kairichy_precious_config", __DS_PRICING__: "kairichy_metal_pricing", __DS_HISTORY__: "kairichy_metal_history" };
const IGNORE = Symbol("ignore");
const blank = (v) => v === undefined || v === null || v === "" || v === IGNORE;
const str = (v) => (blank(v) ? "" : v instanceof Date ? v.toISOString() : String(v));

// ---------- IML ----------
const LEX = /\s*(?:("(?:[^"\\]|\\.)*")|(\d+(?:\.\d+)?(?:\.[\w`][\w`.:\[\]]*)?)|([A-Za-z_]\w*)|(!=|<=|>=|[=<>&|+\-*\/();]))/y;
function lex(src) {
  const out = []; LEX.lastIndex = 0;
  while (LEX.lastIndex < src.trimEnd().length) {
    const at = LEX.lastIndex;
    // module reference such as 1.entry, 31.body.choices[1].message.content, 1.`hub.challenge`
    const ref = /^\s*(\d+)((?:\.(?:[A-Za-z_]\w*|`[^`]+`)|\[\d+\])+)/.exec(src.slice(at));
    if (ref) { out.push({ t: "ref", id: ref[1], path: [...ref[2].matchAll(/\.([A-Za-z_]\w*)|\.`([^`]+)`|\[(\d+)\]/g)].map((m) => m[1] ?? m[2] ?? Number(m[3])) }); LEX.lastIndex = at + ref[0].length; continue; }
    const m = LEX.exec(src);
    if (!m) throw new Error(`IML syntax at "${src.slice(at, at + 30)}"`);
    out.push(m[1] ? { t: "str", v: m[1].slice(1, -1) } : m[2] ? { t: "num", v: Number(m[2]) } : m[3] ? { t: "id", v: m[3] } : { t: "op", v: m[4] });
  }
  return out;
}
const PREC = [["|"], ["&"], ["=", "!="], ["<", ">", "<=", ">="], ["+", "-"], ["*", "/"]];
function parse(src) {
  const k = lex(src); let i = 0;
  const op = (v) => k[i]?.t === "op" && k[i].v === v;
  const need = (v) => { if (!op(v)) throw new Error(`IML: expected ${v}`); i++; };
  const level = (n) => {
    if (n === PREC.length) return atom();
    let a = level(n + 1);
    while (k[i]?.t === "op" && PREC[n].includes(k[i].v)) { const o = k[i++].v; a = { t: "bin", o, a, b: level(n + 1) }; }
    return a;
  };
  const atom = () => {
    if (op("(")) { i++; const x = level(0); need(")"); return x; }
    if (op("-")) { i++; return { t: "bin", o: "-", a: { t: "num", v: 0 }, b: atom() }; }
    const x = k[i++];
    if (!x || x.t === "op") throw new Error("IML: value expected");
    if (x.t === "id" && op("(")) {
      i++; const args = [];
      if (!op(")")) { args.push(level(0)); while (op(";")) { i++; args.push(level(0)); } }
      need(")"); return { t: "call", f: x.v, args };
    }
    return x;
  };
  const tree = level(0);
  if (i !== k.length) throw new Error(`IML: trailing input in ${src.slice(0, 60)}`);
  return tree;
}
const eq = (a, b) => (blank(a) && blank(b) ? true : typeof a === "boolean" || typeof b === "boolean" ? a === b : str(a) === str(b));
const num = (v) => { const n = typeof v === "number" ? v : Number(str(v)); if (Number.isNaN(n)) throw new Error(`IML: "${str(v)}" is not a number`); return n; };
const FN = {
  trim: (a) => str(a).trim(), lower: (a) => str(a).toLowerCase(), upper: (a) => str(a).toUpperCase(),
  length: (a) => (Array.isArray(a) ? a.length : str(a).length), replace: (a, b, c) => str(a).split(str(b)).join(str(c)),
  substring: (a, b, c) => str(a).slice(Math.max(0, b), Math.max(0, c)), split: (a, b) => str(a).split(str(b)),
  first: (a) => a?.[0], last: (a) => a?.at(-1), join: (a, b) => (a ?? []).join(b),
  contains: (a, b) => (Array.isArray(a) ? a.includes(b) : str(a).includes(str(b))),
  round: (a) => Math.round(num(a)),
  parseNumber: (a) => { const n = Number(str(a)); if (blank(a) || Number.isNaN(n)) throw new Error("parseNumber failed"); return n; },
  formatNumber: (n, d, dec, th) => { const [x, y] = num(n).toFixed(d).split("."); return x.replace(/\B(?=(\d{3})+$)/g, th) + (y ? dec + y : ""); },
  formatDate: (d, f) => { if (f !== "X") throw new Error("format not simulated"); return String(Math.floor(new Date(d).getTime() / 1000)); },
  addDays: (d, n) => new Date(new Date(d).getTime() + n * 864e5),
  get: (o, path) => str(path).split(".").reduce((x, p) => (blank(x) ? undefined : Array.isArray(x) ? x[Number(p) - 1] : x[p]), o),
};
function run(n, ctx) {
  const go = (x) => run(x, ctx);
  switch (n.t) {
    case "str": case "num": return n.v;
    case "ref": {
      if (!(n.id in ctx.out)) throw new Error(`module ${n.id} is not upstream`);
      return n.path.reduce((x, p) => (blank(x) ? undefined : typeof p === "number" ? x[p - 1] : x[p]), ctx.out[n.id]);
    }
    case "id": {
      const c = { now: ctx.now, true: true, false: false, ignore: IGNORE, emptystring: "", newline: "\n" };
      if (!(n.v in c)) throw new Error(`IML: unknown keyword ${n.v}`);
      return c[n.v];
    }
    case "bin": {
      const a = go(n.a), b = go(n.b);
      switch (n.o) {
        case "|": return Boolean(a) || Boolean(b);
        case "&": return Boolean(a) && Boolean(b);
        case "=": return eq(a, b);
        case "!=": return !eq(a, b);
        case "+": return typeof a === "number" && typeof b === "number" ? a + b : str(a) + str(b);
        case "-": return num(a) - num(b);
        case "*": return num(a) * num(b);
        case "/": return num(a) / num(b);
        case "<": return num(a) < num(b);
        case ">": return num(a) > num(b);
        case "<=": return num(a) <= num(b);
        case ">=": return num(a) >= num(b);
      }
    }
    // falls through
    case "call": {
      if (n.f === "if") return go(n.args[0]) ? go(n.args[1]) : go(n.args[2]);
      if (n.f === "ifempty") { const v = go(n.args[0]); return blank(v) ? go(n.args[1]) : v; }
      if (n.f === "switch") {
        const v = go(n.args[0]); let i = 1;
        for (; i + 1 < n.args.length; i += 2) if (eq(v, go(n.args[i]))) return go(n.args[i + 1]);
        return i < n.args.length ? go(n.args[i]) : undefined;
      }
      if (!FN[n.f]) throw new Error(`IML: unknown function ${n.f}`);
      return FN[n.f](...n.args.map(go));
    }
  }
}
const cache = new Map();
const evalIml = (src, ctx) => { if (!cache.has(src)) cache.set(src, parse(src)); return run(cache.get(src), ctx); };
export function render(v, ctx) {
  if (Array.isArray(v)) return v.map((x) => render(x, ctx));
  if (v && typeof v === "object") return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, render(x, ctx)]));
  if (typeof v !== "string") return v;
  const whole = /^\{\{((?:(?!\}\}).)*)\}\}$/s.exec(v);
  return whole ? evalIml(whole[1], ctx) : v.replace(/\{\{(.*?)\}\}/gs, (_, x) => str(evalIml(x, ctx)));
}
const OPS = {
  "text:equal": (a, b) => str(a) === str(b), "text:notequal": (a, b) => str(a) !== str(b),
  "number:less": (a, b) => num(a) < num(b), "number:greater": (a, b) => num(a) > num(b),
  "number:equal": (a, b) => num(a) === num(b), "number:greaterorequal": (a, b) => num(a) >= num(b),
};
const passes = (f, ctx) => !f || f.conditions.some((all) => all.every((c) => {
  if (!OPS[c.o]) throw new Error(`operator ${c.o} is not in Make's list`);
  return OPS[c.o](render(c.a, ctx), render(c.b, ctx));
}));

// ---------- world ----------
export class World {
  constructor({ mode, cap = 100000, prices = {}, fail = {}, scenario, stores = STORES, configKey = "precious_ai" } = {}) {
    this.stores = stores;
    this.scenario = structuredClone(scenario ?? read("scenario.json"));
    this.now = new Date("2026-12-28T05:00:00Z");
    this.db = Object.fromEntries(Object.keys(STORES).map((k) => [k, new Map()]));
    if (mode !== undefined) this.db.__DS_CONFIG__.set(configKey, { config_key: "precious_ai", mode, auto_max_estimate_thb: cap });
    for (const [k, v] of Object.entries(prices)) this.db.__DS_PRICING__.set(k, v);
    Object.assign(this, { fail, vision: null, visionCalls: [], sent: [], staff: [], mid: 0 });
  }
  minutes(n) { this.now = new Date(this.now.getTime() + n * 6e4); }
  state(id) { return this.db.__DS_STATE__.get(id); }
  history() { return [...this.db.__DS_HISTORY__.values()]; }
  call(m, ctx) {
    const map = render(m.config.mapper ?? {}, ctx), par = m.config.parameters ?? {};
    const id = (x) => Object.keys(STORES).find((k) => this.stores[k] === x) ?? x;
    switch (m.module) {
      case "util:SetVariables": return Object.fromEntries(map.variables.map((v) => [v.name, v.value === IGNORE ? undefined : v.value]));
      case "datastore:GetRecord": {
        const rec = this.db[id(par.datastore)].get(str(map.key));
        if (!rec) throw new Error("record not found");
        return structuredClone(rec);
      }
      case "datastore:AddRecord": {
        const name = STORES[id(par.datastore)];
        if (this.fail[name]) throw new Error("data store down");
        const rec = {};
        for (const [k, v] of Object.entries(map.data)) {
          const f = structures[name].find((x) => x.name === k);
          if (!f) throw new Error(`${name}: no field ${k}`);
          if (blank(v)) continue;
          rec[k] = f.type === "number" ? num(v) : f.type === "boolean" ? Boolean(v) : f.type === "date" ? new Date(v) : str(v);
          if (f.type === "date" && Number.isNaN(rec[k].getTime())) throw new Error(`${name}.${k}: bad date`);
        }
        for (const f of structures[name]) if (f.required && blank(rec[f.name])) throw new Error(`${name}: ${f.name} is required`);
        this.db[id(par.datastore)].set(str(map.key), rec); return {};
      }
      case "telegram:SendReplyMessage": if (this.fail.telegram) throw new Error("telegram down"); this.staff.push(map.text); return { message_id: 1 };
      case "open-router:makeAnApiCall": {
        this.visionCalls.push(JSON.parse(map.body));
        if (this.fail.vision) throw new Error("openrouter down");
        return { body: { choices: [{ message: { content: typeof this.vision === "string" ? this.vision : JSON.stringify(this.vision) } }] } };
      }
      case "json:ParseJSON": return JSON.parse(map.json);
      case "http:MakeRequest":
        if (this.fail.send) throw new Error("graph down");
        { const b = JSON.parse(map.jsonStringBodyContent); this.sent.push({ to: b.recipient.id, text: b.message.text }); } return { data: {} };
      case "gateway:WebhookRespond": this.response ??= map; return {};
      default: throw new Error(`module ${m.module} is not simulated`);
    }
  }
  post(payload) {
    const mods = this.scenario.modules, ctx = { out: { 1: payload }, now: this.now };
    this.ops = 1; this.response = undefined;
    const next = (id) => mods.find((m) => m.follows === id);
    const exec = (m) => {
      for (; m; m = next(m.id)) {
        if (!passes(m.filter, ctx)) return;
        if (m.module === "builtin:BasicRouter") {
          const arms = mods.filter((x) => x.parent?.kind === "route" && x.parent.moduleId === m.id).sort((a, b) => a.parent.index - b.parent.index);
          for (const a of arms) exec(a);
          return;
        }
        if (m.module.startsWith("builtin:")) return m.module; // directive
        this.ops++;
        try { ctx.out[m.id] = this.call(m, ctx); } catch (err) {
          // configuration mistakes must fail the test, not be swallowed by a handler
          if (/IML|not upstream|no field|is required|not simulated|not a number|parseNumber|bad date|not in Make/.test(err.message)) throw new Error(`module ${m.id}: ${err.message}`);
          const arm = mods.find((x) => x.parent?.kind === "errorHandler" && x.parent.moduleId === m.id);
          if (!arm) throw new Error(`module ${m.id} failed without a handler: ${err.message}`);
          const directive = exec(arm);
          if (directive !== "builtin:Resume") return directive;
          ctx.out[m.id] = {};
        }
      }
    };
    exec(next(1)); return this;
  }
  event(psid, message, page = "__PAGE_ID__") {
    const echo = message.is_echo;
    return this.post({ object: "page", entry: [{ id: page, messaging: [{ sender: { id: echo ? page : psid }, recipient: { id: echo ? psid : page }, message: { mid: `m${++this.mid}`, ...message } }] }] });
  }
  text(psid, text, extra) { return this.event(psid, { text, ...extra }); }
  photo(psid, n = 1, extra) { return this.event(psid, { attachments: Array.from({ length: n }, (_, i) => ({ type: "image", payload: { url: `https://cdn.test/${psid}/${this.mid + 1}-${i + 1}.jpg?a=1&b=2` } })), ...extra }); }
}
