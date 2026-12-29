// Fills the __PLACEHOLDERS__ of scenario.json from an install file kept OUTSIDE git.
//   node install.mjs <install.json>   prints the scenario_create arguments
// A connection set to null is left out, so that module cannot run.
// configKey / priceKeys are the data store record keys (Make generates them when
// records are added through its API; "precious_ai" and "metal:grade" when typed by hand).
// "forbidden" (required) names what belongs to LIVE; nothing is printed when the copy would use any of it:
//   "forbidden": { "chatIds": ["<LIVE chat id>"], "botIds": ["<Make connection id of the LIVE Telegram bot>"] }
// It knows only the ids listed there: a new connection made with the LIVE bot's token has a new id and gets past it.
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

// ids are compared without spaces or invisible characters, and must be plain numbers: a mistyped LIVE id would match nothing.
// The errors name the field, never the id.
const cleanId = (x, name) => {
  const id = String(x ?? "").replace(/[\s\u200B-\u200F\u202A-\u202E\u2060-\u2069\uFEFF]/g, "");
  if (!/^-?[1-9]\d*$/.test(id)) throw new Error(`${name}: must be a numeric id`);
  return id;
};
function notLive(values, forbidden) {
  const out = { ...values };
  for (const [list, k] of [["chatIds", "__STAFF_CHAT_ID__"], ["botIds", "__STAFF_TELEGRAM_CONNECTION_ID__"]]) {
    if (!Array.isArray(forbidden?.[list]) || !forbidden[list].length) throw new Error(`forbidden.${list}: list the LIVE ids in the install file`);
    const live = forbidden[list].map((x) => cleanId(x, `forbidden.${list}`));
    if (list === "botIds" && values[k] === null) continue; // no connection: the Telegram modules cannot run
    const id = cleanId(values[k], k);
    if (live.includes(id)) throw new Error(`forbidden: ${k} belongs to LIVE`);
    if (typeof values[k] === "string") out[k] = id;
  }
  return out;
}

export function install(scenario, { values: given, configKey, priceKeys, forbidden }) {
  const values = notLive(given, forbidden);
  const fill = (v) => {
    if (Array.isArray(v)) return v.map(fill);
    if (v && typeof v === "object") return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, fill(x)]).filter(([, x]) => x !== null));
    if (typeof v !== "string") return v;
    const whole = /^__[A-Z_]+__$/.test(v) && !v.startsWith("__IMT");
    const get = (name) => { if (!(name in values)) throw new Error(`install file has no value for ${name}`); return values[name]; };
    return whole ? get(v) : v.replace(/__(?!IMT)[A-Z_]+__/g, get);
  };
  const out = structuredClone(scenario);
  for (const m of out.modules) {
    if (!["datastore:GetRecord", "datastore:UpdateRecord"].includes(m.module)) continue; // the AI counter updates the config record
    const { parameters: p, mapper } = m.config;
    if (p.datastore === "__DS_CONFIG__" && configKey) mapper.key = configKey;
    if (p.datastore === "__DS_PRICING__" && priceKeys) {
      const [metal, grade] = mapper.key.split("}}:{{").map((x) => x.replace(/^\{\{|\}\}$/g, ""));
      mapper.key = `{{switch(${metal} + ":" + ${grade}; ${Object.entries(priceKeys).map(([k, id]) => `"${k}"; "${id}"`).join("; ")}; "no-price")}}`;
    }
  }
  return fill(out);
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const scenario = JSON.parse(readFileSync(new URL("scenario.json", import.meta.url), "utf8"));
  console.log(JSON.stringify(install(scenario, JSON.parse(readFileSync(process.argv[2], "utf8")))));
}
