// Build-time only: project the world-atlas country shapes into SVG path strings
// and write a static JSON the ThreatMap renders. No runtime map dependency.
//   node scripts/gen-world.mjs
import { readFileSync, writeFileSync } from "node:fs";
import { geoNaturalEarth1, geoPath } from "d3-geo";
import { feature } from "topojson-client";

const W = 960;

const topo = JSON.parse(readFileSync("./node_modules/world-atlas/countries-110m.json", "utf8"));
const geoAll = feature(topo, topo.objects.countries);
// Drop Antarctica so the map isn't padded with empty polar space.
geoAll.features = geoAll.features.filter((f) => Number(f.id) !== 10);

const projection = geoNaturalEarth1();
projection.fitSize([W, 4000], geoAll); // huge height => width-constrained scale
const path = geoPath(projection);
const [[, y0], [, y1]] = path.bounds(geoAll);
const h = Math.ceil(y1 - y0);
const [tx, ty] = projection.translate();
projection.translate([tx, ty - y0]); // pin content to the top

const countries = geoAll.features
  .map((f) => ({ id: Number(f.id), d: path(f) }))
  .filter((c) => c.d);

// Target countries each archetype's scam is modelled on (ISO 3166-1 numeric).
const TARGET_IDS = [356, 840, 826, 566, 586, 50, 104, 116];
const centroids = {};
for (const f of geoAll.features) {
  if (TARGET_IDS.includes(Number(f.id))) {
    const [cx, cy] = path.centroid(f);
    if (Number.isFinite(cx)) centroids[Number(f.id)] = [Math.round(cx), Math.round(cy)];
  }
}

writeFileSync(
  "./lib/world-paths.json",
  JSON.stringify({ w: W, h, countries, centroids }),
);
console.log(`world-paths.json: ${countries.length} countries, ${W}x${h}`);
