// Draws the Life page's dotted map into _includes/worldmap.svg. See README.md in this folder:
//   cd tools/worldmap && npm install && node gen.mjs
// One layer of dots for the whole world and one finer layer for each close-up of _data/map_regions.json, all in the
// world's own units (1000 wide), so that the page can scale the drawing and swap layers.
// The places of _data/places.yml are lit: the dots of a visited province ("lit"), the land around a visited place
// ("hot" close to it, "lit" a little further); every other dot is "dim". Each close-up also carries the names of
// its lit provinces. Province outlines: Natural Earth admin 1, 50 m (data/admin1_50m.geojson), used only to choose
// the dots; no border is drawn.
// Land from Natural Earth (world-atlas, 50 m; no borders are drawn), Natural Earth I projection centred on 11 E,
// Antarctica left out. assets/js/life.js writes the same projection out to place the marks from their lat/lon;
// the constants travel on the <svg> and its layers as data attributes.
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { geoNaturalEarth1, geoCentroid } from "d3-geo";
import { load as loadYaml } from "js-yaml";
import { feature } from "topojson-client";

const HERE = fileURLToPath(new URL(".", import.meta.url)), REPO = fileURLToPath(new URL("../..", import.meta.url));
const W = 1000, PAD = 6, PITCH = 8, DOT = 3.3, GLOW = 2.6, NAME = 10.5, LON0 = 11, LAT_TOP = 84, LAT_BOTTOM = -57;
const rawX = (l, p) => { const p2 = p * p, p4 = p2 * p2; return l * (0.8707 - 0.131979 * p2 + p4 * (-0.013791 + p4 * (0.003971 * p2 - 0.001529 * p4))); };
const rawY = (p) => { const p2 = p * p, p4 = p2 * p2; return p * (1.007226 + p2 * (0.015085 + p4 * (-0.044475 + 0.028874 * p2 - 0.005916 * p4))); };
const RAD = Math.PI / 180;
const K = (W - 2 * PAD) / (2 * Math.PI * 0.8707);
const CX = W / 2, CY = PAD + K * rawY(LAT_TOP * RAD);
const H = Math.ceil(CY - K * rawY(LAT_BOTTOM * RAD) + PAD);

function project(lat, lon) { // as life.js writes it
  let l = (lon - LON0) * RAD; l = Math.atan2(Math.sin(l), Math.cos(l));
  return [CX + K * rawX(l, lat * RAD), CY - K * rawY(lat * RAD)];
}
const d3p = geoNaturalEarth1().rotate([-LON0, 0]).scale(K).translate([CX, CY]);
let worst = 0;
for (const [lat, lon] of [[51.5, -0.1], [1.3, 103.9], [30.7, 104.1], [36.5, -118.6], [28.5, -81.5], [19.6, -155.5], [45.8, 126.5]]) {
  const a = project(lat, lon), b = d3p([lon, lat]); worst = Math.max(worst, Math.hypot(a[0] - b[0], a[1] - b[1]));
}
console.log("own projection against d3, largest difference:", worst.toFixed(5));

// land: every polygon with its bounding box, tested in the plane of longitude and latitude
const topo = JSON.parse(readFileSync(HERE + "node_modules/world-atlas/land-50m.json", "utf8"));
const polys = feature(topo, topo.objects.land).features.flatMap((f) => f.geometry.type === "Polygon" ? [f.geometry.coordinates] : f.geometry.coordinates)
  .map((rings) => { const xs = rings[0].map((c) => c[0]), ys = rings[0].map((c) => c[1]); return { rings, box: [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)] }; });
function inRing(ring, x, y) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i], [xj, yj] = ring[j];
    if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}
const onLand = (lon, lat) => polys.some((p) => lon >= p.box[0] && lon <= p.box[2] && lat >= p.box[1] && lat <= p.box[3] && inRing(p.rings[0], lon, lat) && !p.rings.slice(1).some((h) => inRing(h, lon, lat)));

// what is lit: provinces as outlines, places as discs
const places = loadYaml(readFileSync(REPO + "_data/places.yml", "utf8"));
const admin1 = JSON.parse(readFileSync(HERE + "data/admin1_50m.geojson", "utf8")).features;
const ADMIN = { "United States": "United States of America" };
const rings = (g) => (g.type === "Polygon" ? [g.coordinates] : g.coordinates).map((r) => { const xs = r[0].map((c) => c[0]), ys = r[0].map((c) => c[1]); return { rings: r, box: [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)] }; });
const inPolys = (ps, lon, lat) => ps.some((p) => lon >= p.box[0] && lon <= p.box[2] && lat >= p.box[1] && lat <= p.box[3] && inRing(p.rings[0], lon, lat) && !p.rings.slice(1).some((h) => inRing(h, lon, lat)));
const areas = [], lights = [];
for (const c of places) {
  for (const a of c.areas || []) {
    const name = typeof a === "string" ? a : a.area, f = admin1.find((f) => f.properties.admin === (ADMIN[c.country] || c.country) && f.properties.name === name);
    if (!f) throw new Error("no outline for " + name);
    areas.push({ name, label: typeof a === "string" || a.label !== false, zoom: c.zoom, polys: rings(f.geometry), centre: typeof a === "object" && a.at ? [a.at[1], a.at[0]] : geoCentroid(f) });
  }
  for (const p of c.places || []) lights.push({ name: p.name, lon: p.lon, lat: p.lat, glow: p.glow || 1.3 });
}
// 2 = hot, 1 = lit, 0 = dim; reach widens the discs where the dots are far apart, so that every light shows
function light(lon, lat, reach) {
  let best = 0;
  for (const l of lights) {
    const d = Math.hypot((lon - l.lon) * Math.cos(lat * RAD), lat - l.lat);
    if (d < Math.max(0.45 * l.glow, 0.75 * reach)) return 2;
    if (d < Math.max(l.glow, 1.3 * reach)) best = 1;
  }
  return best || (areas.some((a) => inPolys(a.polys, lon, lat)) ? 1 : 0);
}

// dots on a square grid inside a rectangle; each row's runs of one kind become one dashed stroke (dash 0, gap = pitch, round caps)
function dots(x0, y0, x1, y1, pitch) {
  const r = (v) => +v.toFixed(2), d = ["", "", ""], n = [0, 0, 0];
  const reach = pitch / (K * RAD);   // one pitch in degrees, near the equator
  for (let y = y0 + pitch / 2; y < y1; y += pitch) {
    let start = null, count = 0, kind = -1;
    const flush = () => { if (start !== null) { d[kind] += `M${r(start)} ${r(y)}h${r((count - 1) * pitch + 0.01)}`; n[kind] += count; start = null; count = 0; } };
    for (let x = x0 + pitch / 2; x < x1; x += pitch) {
      const ll = d3p.invert([x, y]);
      let k = -1;
      if (ll && isFinite(ll[0]) && ll[1] >= LAT_BOTTOM && ll[1] <= LAT_TOP) {
        const back = d3p(ll);
        if (Math.hypot(back[0] - x, back[1] - y) < 0.01 * pitch + 0.05 && onLand(ll[0], ll[1])) k = light(ll[0], ll[1], reach);
      }
      if (k !== kind) { flush(); kind = k; }
      if (k >= 0) { if (start === null) start = x; count++; }
    }
    flush();
  }
  return { d, n };
}
const KINDS = ["dim", "lit", "hot"];
const paths = (l) => KINDS.map((k, i) => l.d[i] ? `<path class="${k}" d="${l.d[i]}"/>` : "").join("");

const world = dots(PAD, PAD, W - PAD, H - PAD, PITCH);
let layers = `<g class="lf-land is-on" data-region="world" stroke-width="${DOT}" stroke-dasharray="0 ${PITCH}" style="--glow:${GLOW}px">${paths(world)}</g>`;
const report = { world: world.n.join(" / ") };
for (const reg of JSON.parse(readFileSync(REPO + "_data/map_regions.json", "utf8"))) {
  const z = reg.zoom, vw = W / z, vh = H / z, c = project(reg.lat, reg.lon);
  const cx = Math.min(Math.max(c[0], vw / 2), W - vw / 2), cy = Math.min(Math.max(c[1], vh / 2), H - vh / 2);
  const pitch = PITCH / z, layer = dots(cx - vw / 2, cy - vh / 2, cx + vw / 2, cy + vh / 2, pitch);
  const names = areas.filter((a) => a.label && a.zoom === reg.id).map((a) => { const p = project(a.centre[1], a.centre[0]); return `<text x="${p[0].toFixed(2)}" y="${p[1].toFixed(2)}" dy=".35em" font-size="${+(NAME / z).toFixed(3)}">${a.name}</text>`; }).join("");
  layers += `<g class="lf-land" data-region="${reg.id}" data-zoom="${z}" data-cx="${cx.toFixed(3)}" data-cy="${cy.toFixed(3)}" stroke-width="${+(DOT / z).toFixed(3)}" stroke-dasharray="0 ${+pitch.toFixed(4)}" style="--glow:${+(GLOW / z).toFixed(3)}px">${paths(layer)}${names}</g>`;
  report[reg.id] = layer.n.join(" / ");
}
const svg = `<svg class="lf-map__land" viewBox="0 0 ${W} ${H}" data-w="${W}" data-h="${H}" data-k="${K.toFixed(4)}" data-cx="${CX}" data-cy="${CY.toFixed(4)}" data-lon0="${LON0}" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false">${layers}</svg>\n`;
writeFileSync(REPO + "_includes/worldmap.svg", svg);
console.log({ W, H, "dots (dim / lit / hot)": report, lights: lights.length, areas: areas.length, bytes: svg.length });
