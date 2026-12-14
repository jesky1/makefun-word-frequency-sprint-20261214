import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
const inDir = process.env.MAKEFUN_INPUT_DIR || '/input';
const outDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';
const name = readdirSync(inDir).find((f) => f.endsWith('.in'));
const buf = readFileSync(inDir + '/' + name);
const n = buf.length;
let cap = 131072, mask = cap - 1, used = 0;
let starts = new Int32Array(cap), lens = new Int32Array(cap);
let hashes = new Uint32Array(cap), counts = new Int32Array(cap);
function grow() {
  const os = starts, ol = lens, oh = hashes, oc = counts;
  cap <<= 1; mask = cap - 1;
  starts = new Int32Array(cap); lens = new Int32Array(cap);
  hashes = new Uint32Array(cap); counts = new Int32Array(cap);
  for (let i = 0; i < os.length; i++) {
    if (oc[i] === 0) continue;
    let j = oh[i] & mask;
    while (counts[j] !== 0) j = (j + 1) & mask;
    starts[j] = os[i]; lens[j] = ol[i]; hashes[j] = oh[i]; counts[j] = oc[i];
  }
}
let i = 0;
while (i < n) {
  let c = buf[i];
  if (c < 97 || c > 122) { i++; continue; }
  const start = i;
  let h = 2166136261;
  while (i < n && (c = buf[i]) >= 97 && c <= 122) {
    h = Math.imul(h ^ c, 16777619);
    i++;
  }
  const len = i - start;
  const hu = h >>> 0;
  let j = hu & mask;
  for (;;) {
    const cnt = counts[j];
    if (cnt === 0) {
      starts[j] = start; lens[j] = len; hashes[j] = hu; counts[j] = 1;
      if (++used > cap * 0.6) grow();
      break;
    }
    if (hashes[j] === hu && lens[j] === len) {
      const s = starts[j];
      let k = 0;
      while (k < len && buf[s + k] === buf[start + k]) k++;
      if (k === len) { counts[j] = cnt + 1; break; }
    }
    j = (j + 1) & mask;
  }
}
// top 10: count desc, word asc
const top = []; // {s,l,c}
function wordCmp(aS, aL, bS, bL) {
  const m = aL < bL ? aL : bL;
  for (let k = 0; k < m; k++) {
    const d = buf[aS + k] - buf[bS + k];
    if (d !== 0) return d;
  }
  return aL - bL;
}
for (let j = 0; j < cap; j++) {
  const cnt = counts[j];
  if (cnt === 0) continue;
  if (top.length === 10) {
    const last = top[9];
    if (cnt < last.c) continue;
    if (cnt === last.c && wordCmp(starts[j], lens[j], last.s, last.l) > 0) continue;
  }
  const e = { s: starts[j], l: lens[j], c: cnt };
  let p = top.length;
  while (p > 0) {
    const q = top[p - 1];
    if (q.c > cnt || (q.c === cnt && wordCmp(q.s, q.l, e.s, e.l) < 0)) break;
    p--;
  }
  top.splice(p, 0, e);
  if (top.length > 10) top.length = 10;
}
let out = '';
for (const e of top) out += buf.toString('latin1', e.s, e.s + e.l) + ' ' + e.c + '\n';
writeFileSync(outDir + '/' + name.slice(0, -3) + '.out', out);
