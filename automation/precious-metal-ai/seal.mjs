// Checks a history record that says APPROVED: is it still exactly what the approver approved?
//   APPROVAL_SEAL_SECRET=... node seal.mjs record.json
// Make cannot stop someone with access to the data store from editing a record. This finds the edit.
import { readFileSync } from "node:fs";
import { createHmac } from "node:crypto";
import { pathToFileURL } from "node:url";
import { SEAL_FIELDS } from "./build.mjs";

const HISTORY_FIELD = { offer_id: "approved_offer_id", metal: "metal_type", grade: "purity_grade", amount: "estimated_value" }; // the rest have the same name
export function approvalProblem(record, key) {
  if (typeof key !== "string" || key.length < 32) return "no seal key";
  const mac = (text) => createHmac("sha256", key).update(text, "utf8").digest("hex"), r = record ?? {};
  if (r.decision !== "APPROVED" || !r.approved_by) return "not approved";
  if (!r.offer_snapshot || mac(r.offer_snapshot) !== r.offer_hash) return "the approved edition was changed";
  if (mac(`${r.offer_hash}|APPROVED|${r.approved_by}`) !== r.approval_hash) return "the approval or the approver was changed";
  const sealed = r.offer_snapshot.split("|").slice(1);
  const changed = SEAL_FIELDS.find((f, i) => String(r[HISTORY_FIELD[f] ?? f] ?? "") !== sealed[i]);
  return changed ? `${HISTORY_FIELD[changed] ?? changed} differs from the approved edition` : "";
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const problem = approvalProblem(JSON.parse(readFileSync(process.argv[2], "utf8")), process.env.APPROVAL_SEAL_SECRET);
  console.log(problem || "OK: unchanged since approval"); process.exit(problem ? 1 : 0);
}
