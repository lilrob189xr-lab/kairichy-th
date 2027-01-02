// Offline stand-in for Make: runs scenario.json with fake Messenger, Telegram,
// OpenRouter and data stores. No network. It approximates Make's documented
// behaviour; it is not Make, so a live test run is still needed.
import { readFileSync } from "node:fs";
import { createHash, createHmac } from "node:crypto";

const read = (f) => JSON.parse(readFileSync(new URL(f, import.meta.url), "utf8"));
const structures = read("data-structures.json");
export const RUN_SETTINGS = read("run-settings.json");
class Stopped extends Error {} // Make itself broke off: no error handler runs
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
    const err = /^\s*error((?:\.[A-Za-z_]\w*)+)/.exec(src.slice(at)); // the error, inside an error handler
    if (err) { out.push({ t: "ref", id: "error", path: err[1].slice(1).split(".") }); LEX.lastIndex = at + err[0].length; continue; }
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
  md5: (a) => createHash("md5").update(str(a), "utf8").digest("hex"),
  // Make: sha256(text; [encoding]; [key]) returns an HMAC when a key is given
  sha256: (a, enc = "hex", key) => { if (a === undefined || a === null) throw new Error("IML: Function 'sha256' finished with error! The \"data\" argument must be of type string. Received null"); return (blank(key) ? createHash("sha256") : createHmac("sha256", str(key))).update(str(a), "utf8").digest(enc); },
  map: (a, key, by, values) => (blank(a) ? [] : a.filter((x) => by === undefined || str(values).split(",").includes(str(x[by]))).map((x) => x?.[key])),
  flatten: (a) => (a ?? []).flat(), slice: (a, from, to) => (a ?? []).slice(num(from), to === undefined ? undefined : num(to)), max: (...a) => Math.max(...a.map(num)), ceil: (a) => Math.ceil(num(a)),
  parseDate: (a, f) => { if (f !== "X") throw new Error("format not simulated"); const d = new Date(num(a) * 1000); if (Number.isNaN(d.getTime())) throw new Error("bad date"); return d; },
  decodeURL: (a) => decodeURIComponent(str(a)),
  trim: (a) => str(a).trim(), lower: (a) => str(a).toLowerCase(), upper: (a) => str(a).toUpperCase(),
  length: (a) => (Array.isArray(a) ? a.length : str(a).length), replace: (a, b, c) => str(a).split(str(b)).join(str(c)),
  substring: (a, b, c) => str(a).slice(Math.max(0, b), Math.max(0, c)), split: (a, b) => str(a).split(str(b)).filter((x) => x !== ""),
  first: (a) => a?.[0], last: (a) => a?.at(-1), join: (a, b) => (a ?? []).join(b),
  contains: (a, b) => (Array.isArray(a) ? a.includes(b) : str(a).includes(str(b))),
  round: (a) => Math.round(num(a)),
  parseNumber: (a) => { const n = Number(str(a)); if (blank(a) || Number.isNaN(n)) throw new Error("parseNumber failed"); return n; },
  formatNumber: (n, d, dec, th) => { const [x, y] = num(n).toFixed(d).split("."); return x.replace(/\B(?=(\d{3})+$)/g, th) + (y ? dec + y : ""); },
  formatDate: (d, f, tz) => {
    if (f === "DD/MM/YYYY HH:mm" && tz === "Asia/Bangkok") { const [, y, m, day, t] = /^(\d+)-(\d+)-(\d+)T(\d+:\d+)/.exec(new Date(new Date(d).getTime() + 7 * 36e5).toISOString()); return `${day}/${m}/${y} ${t}`; }
    if (tz === "Asia/Bangkok" && ["YYYY-MM-DD", "YYYY-MM", "YYYYMMDD"].includes(f)) { const day = new Date(new Date(d).getTime() + 7 * 36e5).toISOString().slice(0, 10); return f === "YYYYMMDD" ? day.replaceAll("-", "") : day.slice(0, f.length); }
    if (f !== "X") throw new Error("format not simulated"); return String(Math.floor(new Date(d).getTime() / 1000)); },
  addDays: (d, n) => new Date(new Date(d).getTime() + n * 864e5),
  get: (o, path) => str(path).split(".").reduce((x, p) => (blank(x) ? undefined : Array.isArray(x) ? x[Number(p) - 1] : x[p]), o),
};
function run(n, ctx) {
  const go = (x) => run(x, ctx);
  switch (n.t) {
    case "str": case "num": return n.v;
    case "ref": {
      if (n.id === "error" && !ctx.out.error) return undefined;
      if (!(n.id in ctx.out)) throw new Error(`module ${n.id} is not upstream`);
      return n.path.reduce((x, p) => (blank(x) ? undefined : typeof p === "number" ? x[p - 1] : x[p]), ctx.out[n.id]);
    }
    case "id": {
      const c = { now: ctx.now, true: true, false: false, ignore: IGNORE, emptystring: "", newline: "\n", carriagereturn: "\r" };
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

// OpenRouter names the charge with every answer; a test that sets "cost" itself (also to undefined) keeps its own
const charged = (model, u) => { const [i, o] = /haiku/i.test(model) ? [0.1, 0.5] : [2, 10]; return "cost" in u || !u.prompt_tokens || !u.completion_tokens ? u : { ...u, cost: (u.prompt_tokens * i + u.completion_tokens * o) / 1e6 }; };

const inHandler = (mods, m) => { for (let x = m; x; x = mods.find((y) => y.id === (x.follows ?? x.parent?.moduleId))) if (x.parent?.kind === "errorHandler") return true; return false; };
// ---------- world ----------
export const SECRETS = { meta_app_secret: "offline-test-app-secret-0123456789ab", telegram_webhook_secret: "offline-test-telegram-secret-0123456789", approval_seal_secret: "offline-test-approval-seal-0123456789" };
// what the owner must set before anything works: who may approve, the deductions, the AI limits
export const SETTINGS = { approver_ids: "777, 888", fee_percent: 0, fee_thb: 0, fee_source: "Shop policy", fee_approved_by: "owner", fee_updated_at: new Date("2026-12-01T00:00:00Z"), ai_limit_day: 10, ai_limit_month: 100, ai_limit_month_thb: 300 };
export class World {
  constructor({ mode, cap = 100000, prices = {}, fail = {}, scenario, stores = STORES, configKey = "precious_ai", config = {} } = {}) {
    this.stores = stores;
    this.scenario = structuredClone(scenario ?? read("scenario.json"));
    this.now = new Date("2026-12-28T05:00:00Z");
    this.db = Object.fromEntries(Object.keys(STORES).map((k) => [k, new Map()]));
    if (config) this.db.__DS_CONFIG__.set(configKey, { config_key: "precious_ai", mode, auto_max_estimate_thb: cap, ...SECRETS, ...SETTINGS, ...config });
    for (const [k, v] of Object.entries(prices)) this.db.__DS_PRICING__.set(k, { ...v });
    Object.assign(this, { fail, vision: null, visionCalls: [], sent: [], staff: [], buttons: [], mid: 0, queue: null, order: [], aiNow: 0, aiMax: 0, aiSeconds: 0, stop: null });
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
        if (this.fail.read === STORES[id(par.datastore)]) throw new Error("data store down");
        const rec = this.db[id(par.datastore)].get(str(map.key));
        // Make users report that a missing key gives nothing, not an error; tests run both ways
        if (!rec && this.fail.missing) throw new Error("record not found");
        return structuredClone(rec ?? {});
      }
      case "datastore:ExistRecord": {
        if (this.fail.read === STORES[id(par.datastore)]) throw new Error("data store down");
        return { exist: this.db[id(par.datastore)].has(str(map.key)) };
      }
      case "datastore:UpdateRecord":
      case "datastore:AddRecord": {
        const name = STORES[id(par.datastore)], update = m.module.endsWith("UpdateRecord");
        if (this.fail[name] === true || this.fail[name] === m.id) throw new Error("data store down");
        const old = this.db[id(par.datastore)].get(str(map.key));
        if (update && !old && !map.upsert) throw new Error("record not found");
        if (!update && old && map.overwrite === false) throw new Error("the key already exists");
        const rec = update ? { ...old } : {};
        for (const [k, v] of Object.entries(map.data)) {
          const f = structures[name].find((x) => x.name === k);
          if (!f) throw new Error(`${name}: no field ${k}`);
          if (blank(v)) continue;
          rec[k] = f.type === "number" ? num(v) : f.type === "boolean" ? Boolean(v) : f.type === "date" ? new Date(v) : str(v);
          if (f.type === "date" && Number.isNaN(rec[k].getTime())) throw new Error(`${name}.${k}: bad date`);
        }
        for (const f of structures[name]) if (f.required && blank(rec[f.name]) && (!update || !old || f.name in map.data)) throw new Error(`${name}: ${f.name} is required`);
        this.db[id(par.datastore)].set(str(map.key), rec); return {};
      }
      case "telegram:SendReplyMessage": if (this.fail.telegram) throw new Error("telegram down"); this.staff.push(map.text);
        if (map.text.length > 4096) throw new Error("IML: Telegram text too long");
        for (const b of map.replyMarkup ? JSON.parse(map.replyMarkup).inline_keyboard.flat() : []) { if (Buffer.byteLength(b.callback_data) > 64) throw new Error("IML: callback_data too long"); this.buttons.push(b); }
        return { message_id: 1 };
      case "open-router:makeAnApiCall": {
        this.visionCalls.push(JSON.parse(map.body));
        if (typeof this.fail.vision === "function" ? this.fail.vision(this.visionCalls.length) : this.fail.vision) throw new Error("openrouter down");
        return { body: { model: this.model ?? "anthropic/claude-haiku-5.5", usage: charged(this.model ?? "claude-haiku-5.5", this.usage ?? { prompt_tokens: 9000, completion_tokens: 600 }), choices: [{ message: { content: typeof this.vision === "string" ? this.vision : JSON.stringify(this.vision) } }] } };
      }
      case "json:ParseJSON": return JSON.parse(map.json);
      case "http:MakeRequest":
        // fail.send: true = nothing arrived and no answer; "late" = it arrived, the answer did not; a number = that error code
        if (this.fail.send === true) throw new Error("graph down");
        if (typeof this.fail.send === "number") { if (map.stopOnHttpError) throw new Error("graph said no"); return { statusCode: this.fail.status ?? 400, data: { error: { message: "no", code: this.fail.send } } }; }
        { const b = JSON.parse(map.jsonStringBodyContent); this.sent.push({ to: b.recipient.id, text: b.message.text }); } if (this.fail.send === "late") throw new Error("timeout"); return { data: this.fail.receipt ? {} : { message_id: `out${this.sent.length}` } };
      case "gateway:WebhookRespond": this.response ??= map; return {};
      default: throw new Error(`module ${m.module} is not simulated`);
    }
  }
  // What Make hands over with "JSON pass-through" and "Get request headers" on: the raw text and the header list.
  // Meta signs the text with non-ASCII characters escaped.
  meta(payload, { secret = SECRETS.meta_app_secret, signature, tamper = (x) => x, query = {} } = {}) {
    const raw = JSON.stringify(payload).replace(/[\u0080-\uffff]/g, (c) => `\\u${c.charCodeAt(0).toString(16).padStart(4, "0")}`);
    const sign = signature === undefined ? `sha256=${createHmac("sha256", secret).update(raw).digest("hex")}` : signature;
    return this.deliver({ ...query, value: tamper(raw), __IMTHEADERS__: [{ name: "content-type", value: "application/json" }, ...(sign === null ? [] : [{ name: "x-hub-signature-256", value: sign }])] });
  }
  handshake(query) { return this.deliver({ ...query, __IMTHEADERS__: [{ name: "accept", value: "*/*" }] }); }
  press(button = this.buttons.at(-1), { secret = SECRETS.telegram_webhook_secret, chat = "__STAFF_CHAT_ID__", from = 777, user = {} } = {}) {
    const value = JSON.stringify({ update_id: 1, callback_query: { id: "1", from: { id: from, ...user }, message: { message_id: 1, chat: { id: chat } }, data: button.callback_data } });
    return this.deliver({ value, __IMTHEADERS__: secret === null ? [] : [{ name: "x-telegram-bot-api-secret-token", value: secret }] });
  }
  // One event, start to end. With w.queue set to [], events wait there until flush().
  deliver(hook) { if (this.queue) { this.queue.push(hook); return this; } for (const _ of this.run(hook)); return this; }
  // The webhook queue. Sequential: the next run starts when the one before it has ended. Otherwise all runs go on
  // side by side, one module at a time: that is how Make treats webhooks by default.
  flush({ sequential = RUN_SETTINGS.sequential } = {}) {
    const runs = this.queue.map((hook) => this.run(hook)); this.queue = null;
    if (sequential) for (const r of runs) for (const _ of r);
    else for (let open = runs; open.length;) open = open.filter((r) => !r.next().done);
    return this;
  }
  * run(hook) {
    const mods = this.scenario.modules, ctx = { out: { 1: hook }, now: this.now }, my = { ops: 1 };
    this.response = undefined;
    const next = (id) => mods.find((m) => m.follows === id);
    const stopHere = (m, when) => { if (this.stop?.id === m.id && (this.stop.when ?? "before") === when) { this.stop = null; throw new Stopped(); } };
    const exec = function* (m) {
      for (; m; m = next(m.id)) {
        ctx.now = this.now;
        if (!passes(m.filter, ctx)) return;
        if (m.module === "builtin:BasicRouter") {
          const arms = mods.filter((x) => x.parent?.kind === "route" && x.parent.moduleId === m.id).sort((a, b) => a.parent.index - b.parent.index);
          // a router inside an error route: the arm that is taken names the directive
          for (const a of arms) { const directive = yield* exec(a); if (directive && inHandler(mods, m)) return directive; }
          return;
        }
        if (m.module === "builtin:BasicFeeder") { // one bundle for each element; what follows runs once for each
          my.ops++; stopHere(m, "before"); yield;
          for (const item of render(m.config.mapper.array, ctx) ?? []) { ctx.out[m.id] = item; yield* exec(next(m.id)); }
          stopHere(m, "after"); return;
        }
        if (m.module.startsWith("builtin:")) return m; // directive
        my.ops++; stopHere(m, "before");
        const ai = m.module.startsWith("open-router:");
        if (ai) { this.order.push(ctx.out[6].request_id); this.aiMax = Math.max(this.aiMax, ++this.aiNow); }
        yield; // the module is at work
        try {
          if (this.fail.module === m.id) throw new Error("module failed");
          if (ai) this.now = new Date(this.now.getTime() + this.aiSeconds * 1000);
          ctx.out[m.id] = this.call(m, ctx); stopHere(m, "after");
        } catch (err) {
          if (err instanceof Stopped) throw err;
          // configuration mistakes must fail the test, not be swallowed by a handler
          if (/IML|not upstream|no field|is required|not simulated|not a number|parseNumber|bad date|not in Make/.test(err.message)) throw new Error(`module ${m.id}: ${err.message}`);
          const arm = mods.find((x) => x.parent?.kind === "errorHandler" && x.parent.moduleId === m.id);
          if (!arm) throw new Error(`module ${m.id} failed without a handler: ${err.message}`);
          if (ai) this.aiNow--;
          // where a handler finds the error in Make is not documented: tests put it under the module, alone, or nowhere
          const said = this.fail.error ?? { type: "RuntimeError", message: err.message }, where = this.fail.errorAt ?? "module", outer = ctx.out.error;
          ctx.out[m.id] = where === "module" ? { error: said } : {}; ctx.out.error = where === "alone" ? said : undefined;
          const directive = yield* exec(arm);
          if (!directive) throw new Error(`module ${m.id}: IML the error route ended without a directive`);
          if (directive.module !== "builtin:Resume") { ctx.out.error = outer; return directive; }
          // fail.substitute = false: Make goes on, but the values set in Resume do not arrive
          ctx.out[m.id] = this.fail.substitute === false ? {} : render(directive.config.mapper ?? {}, ctx); ctx.out.error = outer; continue;
        }
        if (ai) this.aiNow--;
      }
    }.bind(this);
    try { yield* exec(next(1)); } catch (err) { if (!(err instanceof Stopped)) throw err; this.aiNow = 0; } finally { this.ops = my.ops; }
  }
  event(psid, message, page = "__PAGE_ID__", how) {
    const echo = message.is_echo;
    return this.meta({ object: "page", entry: [{ id: page, messaging: [{ sender: { id: echo ? page : psid }, recipient: { id: echo ? psid : page }, timestamp: this.now.getTime(), message: { mid: `m${++this.mid}`, ...message } }] }] }, how);
  }
  text(psid, text, extra) { return this.event(psid, { text, ...extra }); }
  photo(psid, n = 1, extra) { return this.event(psid, { attachments: Array.from({ length: n }, (_, i) => ({ type: "image", payload: { url: `https://cdn.test/${psid}/${this.mid + 1}-${i + 1}.jpg?a=1&b=2` } })), ...extra }); }
}
