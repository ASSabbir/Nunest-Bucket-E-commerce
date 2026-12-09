/**
 * Builds src/data/locations/bangladesh.json (8 divisions, 64 districts, ~494 upazilas) from the
 * MIT-licensed open dataset: https://github.com/ifahimreza/bangladesh-geojson (src/data/*.json).
 *
 * Run once with internet access:   npm run locations
 * Keeps the same JSON shape the checkout uses, and keeps the Dhaka city thana list.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

const BASE = "https://raw.githubusercontent.com/ifahimreza/bangladesh-geojson/master/src/data/";
const OUT = "src/data/locations/bangladesh.json";

// Dataset spellings -> the spellings used in this project.
const ALIASES = {
  chittagong: "Chattogram", barisal: "Barishal", comilla: "Cumilla", bogra: "Bogura", jessore: "Jashore",
  brahamanbaria: "Brahmanbaria", "chapai nawabganj": "Chapainawabganj", "chapainawabganj": "Chapainawabganj",
  jhalakathi: "Jhalokathi", jhalokati: "Jhalokathi", maulvibazar: "Moulvibazar", netrakona: "Netrokona",
  khagrachari: "Khagrachhari", laxmipur: "Lakshmipur", munshigonj: "Munshiganj", narshingdi: "Narsingdi",
};
const DHAKA_CITY = ["Dhanmondi","Mohammadpur","Mirpur","Uttara","Gulshan","Banani","Motijheel","Tejgaon","Pallabi","Khilgaon","Badda","Rampura","Kafrul","Demra","Jatrabari","Lalbagh","Sutrapur","Hazaribagh","Kotwali","Shahbagh","Ramna","Cantonment","Bangshal","Adabor","Sabujbagh"];

export const slug = (s) => s.toLowerCase().replace(/'/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const fix = (name) => ALIASES[name.trim().toLowerCase()] ?? name.trim();
const rows = (json) => (Array.isArray(json) ? json : json.data ?? Object.values(json).find(Array.isArray) ?? []);

/** Pure transform (also used by the test). */
export function buildLocations(divisionsRaw, districtsRaw, upazilasRaw) {
  const divisions = rows(divisionsRaw), districts = rows(districtsRaw), upazilas = rows(upazilasRaw);
  const out = { divisions: [], upazilas: {} };
  const districtIdByRaw = new Map();

  for (const div of divisions) {
    const entry = { id: slug(fix(div.name)), name: fix(div.name), districts: [] };
    for (const d of districts.filter((x) => String(x.division_id) === String(div.id))) {
      const name = fix(d.name);
      entry.districts.push({ id: slug(name), name });
      districtIdByRaw.set(String(d.id), slug(name));
    }
    out.divisions.push(entry);
  }
  for (const u of upazilas) {
    const did = districtIdByRaw.get(String(u.district_id));
    if (!did) continue;
    (out.upazilas[did] ??= []).push({ id: slug(u.name), name: u.name.trim() });
  }
  // Keep Dhaka city thanas (they are not "upazilas" in the dataset).
  const dhaka = (out.upazilas["dhaka"] ??= []);
  for (const name of DHAKA_CITY) if (!dhaka.some((x) => x.id === slug(name))) dhaka.push({ id: slug(name), name });
  // Any district with no upazila data still gets a usable fallback.
  for (const div of out.divisions) for (const d of div.districts) out.upazilas[d.id] ??= [{ id: `${d.id}-sadar`, name: `${d.name} Sadar` }];
  return out;
}

async function main() {
  const get = async (file) => {
    const res = await fetch(BASE + file);
    if (!res.ok) throw new Error(`Could not download ${file} (${res.status}). Check your internet connection.`);
    return res.json();
  };
  const data = buildLocations(await get("bd-divisions.json"), await get("bd-districts.json"), await get("bd-upazilas.json"));

  const nDistricts = data.divisions.reduce((n, d) => n + d.districts.length, 0);
  const nUpazilas = Object.values(data.upazilas).reduce((n, l) => n + l.length, 0);
  if (data.divisions.length !== 8 || nDistricts !== 64) throw new Error(`Unexpected data: ${data.divisions.length} divisions, ${nDistricts} districts. Not saved.`);
  writeFileSync(OUT, JSON.stringify(data, null, 1));
  console.log(`Saved ${OUT}: ${data.divisions.length} divisions, ${nDistricts} districts, ${nUpazilas} upazilas/thanas.`);

  // Make sure the delivery zone list still points at real areas.
  const areas = JSON.parse(readFileSync("src/config/delivery-areas.json", "utf8"));
  const bad = [...areas.inside_dhaka, ...areas.dhaka_suburban].filter((k) => { const [d, u] = k.split("/"); return !data.upazilas[d]?.some((x) => x.id === u); });
  if (bad.length) console.warn("These delivery-areas.json entries no longer match the data, please fix:", bad.join(", "));
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main().catch((e) => { console.error(e.message); process.exit(1); });
