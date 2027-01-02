/* ==========================================================
   Cinémathèque — lecture et écriture de movies.json
   Le fichier garde sa mise en forme : un film non modifié est réécrit au caractère près, et dans un film
   modifié seules les lignes qui changent sont touchées.
   ========================================================== */
'use strict';

const RAW = new WeakMap();   // film → son texte d'origine { lead, body }
const ORIG = new WeakMap();  // film modifié → texte du film dont il est issu
const SRC0 = { head: '{\n  "movies": [', trail: '\n  ', tail: ']\n}\n' };
let SRC = { ...SRC0 };
const FIELD_ORDER = ['id', 'copy', 'title', 'year', 'ean', 'price', 'marketValue', 'genres', 'people', 'directors', 'runtime', 'rating', 'overview', 'poster', 'netflixPoster', 'altPoster', 'categories', 'technicalSpecs', 'tags', 'rarity', 'publisher', 'country', 'added'];

/* Découpe un objet ou un tableau JSON en morceaux de texte (un par élément) */
function splitTop(t, i) {
  const parts = []; let depth = 0, from = i + 1, str = false;
  for (let p = i; p < t.length; p++) {
    const c = t[p];
    if (str) { if (c === '\\') p++; else if (c === '"') str = false; continue; }
    if (c === '"') str = true;
    else if (c === '[' || c === '{') depth++;
    else if (c === ']' || c === '}') { if (!--depth) { if (t.slice(from, p).trim()) parts.push(t.slice(from, p)); return { parts, end: p }; } }
    else if (c === ',' && depth === 1) { parts.push(t.slice(from, p)); from = p + 1; }
  }
  throw new Error('JSON incomplet');
}
const piece = p => ({ lead: p.match(/^\s*/)[0], body: p.trim() });
const fieldKey = body => JSON.parse(body.match(/^"(?:[^"\\]|\\.)*"/)[0]);

function parseMovies(text) {
  text = text.replace(/^\uFEFF/, '');
  text = text.slice(0, text.lastIndexOf('}') + 1) + '\n';
  const data = JSON.parse(text);
  if (!Array.isArray(data.movies)) throw new Error('clé "movies" absente');
  const top = splitTop(text, text.indexOf('{')), part = top.parts.find(p => fieldKey(p.trim()) === 'movies');
  const at = text.indexOf(part) + part.indexOf('[', part.indexOf('"movies"') + 8), arr = splitTop(text, at);
  arr.parts.forEach((p, i) => RAW.set(data.movies[i], piece(p)));
  const last = arr.parts[arr.parts.length - 1] || '\n  ';
  SRC = { head: text.slice(0, at + 1), trail: last.match(/\s*$/)[0], tail: text.slice(arr.end) };
  return data.movies;
}

function fmtValue(k, v, orig, ind) {
  if (Array.isArray(v)) return '[' + v.map(x => JSON.stringify(x)).join(', ') + ']';
  if (v && typeof v === 'object') return fmtObject(v, orig, ind + '  ');
  if (typeof v === 'number' && (k === 'price' || k === 'marketValue')) return v.toFixed(2);
  if (typeof v === 'number' && k === 'rating') return Number.isInteger(v) ? v.toFixed(1) : String(v);
  return JSON.stringify(v);
}
function fmtObject(o, orig, ind) {
  const old = new Map(); let close = '\n' + ind.slice(2);
  if (orig) {
    const parts = splitTop(orig, 0).parts;
    parts.forEach(p => { const x = piece(p), k = fieldKey(x.body); old.set(k, { ...x, val: x.body.slice(x.body.match(/^"(?:[^"\\]|\\.)*"\s*:\s*/)[0].length) }); });
    if (parts.length) close = parts[parts.length - 1].match(/\s*$/)[0];
  }
  const lead0 = old.size ? [...old.values()].pop().lead : '\n' + ind;
  const keys = [...old.keys()].filter(k => k in o), rank = k => { const i = FIELD_ORDER.indexOf(k); return i < 0 ? 99 : i; };
  Object.keys(o).filter(k => !old.has(k)).forEach(k => { const i = keys.findIndex(x => rank(x) > rank(k)); keys.splice(i < 0 ? keys.length : i, 0, k); });
  return '{' + keys.map(k => {
    const x = old.get(k);
    if (x && JSON.stringify(JSON.parse(x.val)) === JSON.stringify(o[k])) return x.lead + x.body;
    return (x ? x.lead : lead0) + JSON.stringify(k) + ': ' + fmtValue(k, o[k], x && x.val[0] === '{' ? x.val : null, ind);
  }).join(',') + close + '}';
}
function serialize(movies) {
  if (!movies.length) return SRC.head + SRC.trail + SRC.tail;
  return SRC.head + movies.map(m => {
    const r = RAW.get(m); if (r) return r.lead + r.body;
    const o = ORIG.get(m);
    return (o ? o.lead : '\n    ') + fmtObject(cleanRaw(m), o && o.body, '      ');
  }).join(',') + SRC.trail + SRC.tail;
}
/* m est une nouvelle version de from : garde le lien avec son texte */
function derive(m, from) { const o = from && (RAW.get(from) || ORIG.get(from)); if (o) ORIG.set(m, o); }
/* Rattache les films de la copie du navigateur au texte du fichier */
function adopt(fileMovies) {
  const by = new Map(fileMovies.map(r => [rawKey(r), r]));
  S.raw.forEach(r => { const f = by.get(rawKey(r)); if (!f || f === r) return; if (norm([f]) === norm([r])) RAW.set(r, RAW.get(f)); else derive(r, f); });
}
function adoptText(text) { const keep = S.raw; const fresh = parseMovies(text); keep.forEach((r, i) => RAW.set(r, RAW.get(fresh[i]))); }
