// Fills the __PLACEHOLDERS__ of scenario.json from an install file kept OUTSIDE git.
//   node install.mjs <install.json>   prints the scenario_create arguments
// A connection set to null is left out, so that module cannot run.
// configKey / priceKeys are the data store record keys (Make generates them when
// records are added through its API; "precious_ai" and "metal:grade" when typed by hand).
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

export function install(scenario, { values, configKey, priceKeys }) {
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
