/* ==========================================================
   Cinémathèque — application (JavaScript pur, aucune dépendance)
   ========================================================== */
'use strict';

/* ---------- Utilitaires ---------- */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fold = s => String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const tkey = s => fold(s).replace(/[^a-z0-9]+/g, '');
const slug = s => fold(s).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const pad = n => String(n).padStart(2, '0');
const nowD = new Date();
const TODAY = `${nowD.getFullYear()}-${pad(nowD.getMonth() + 1)}-${pad(nowD.getDate())}`;
const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0;[a[i], a[j]] = [a[j], a[i]]; } return a; };
const sum = (a, f) => a.reduce((s, x) => s + (f(x) || 0), 0);
const uniq = a => [...new Set(a)];
const debounce = (fn, ms) => { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; };
const plural = (n, w, p) => `${n} ${n > 1 ? (p || w + 's') : w}`;
const money = (v, d = 0) => (v || 0).toLocaleString('fr-FR', { style: 'currency', currency: 'EUR', maximumFractionDigits: d, minimumFractionDigits: d });
const fmtRt = m => m ? `${Math.floor(m / 60)}h${pad(m % 60)}` : '';
const MONTHS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
const fmtDate = d => { if (!d) return ''; const [y, m, j] = d.split('-').map(Number); return `${j} ${MONTHS[m - 1]} ${y}`; };
const daysUntil = d => Math.round((new Date(d + 'T00:00:00') - new Date(TODAY + 'T00:00:00')) / 864e5);
function normDate(s) { const m = String(s || '').match(/^(\d{4})-(\d{1,2})-(\d{1,2})/); return m ? `${m[1]}-${pad(m[2])}-${pad(m[3])}` : ''; }
function hashColor(s) { let h = 0; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) | 0; return `hsl(${Math.abs(h) % 360} 45% 38%)`; }
/* Vrai si les deux mots diffèrent d'au plus une lettre (ajoutée, oubliée ou remplacée) */
function near1(a, b) {
  if (a.length > b.length) [a, b] = [b, a];
  if (b.length - a.length > 1) return false;
  let i = 0; while (i < a.length && a[i] === b[i]) i++;
  return a.length === b.length ? a.slice(i + 1) === b.slice(i + 1) : a.slice(i) === b.slice(i + 1);
}

const ICON = {
  eye: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>',
  edit: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/></svg>',
  x: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M18 6 6 18M6 6l12 12"/></svg>',
  l: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="m15 18-6-6 6-6"/></svg>',
  r: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="m9 18 6-6-6-6"/></svg>',
  star: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="m12 2 3.1 6.3 6.9 1-5 4.9 1.2 6.8L12 17.8 5.8 21l1.2-6.8-5-4.9 6.9-1z"/></svg>',
  ext: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/></svg>',
  flip: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 12a9 9 0 0 1 15.5-6.2L21 8M21 3v5h-5M21 12a9 9 0 0 1-15.5 6.2L3 16M3 21v-5h5"/></svg>',
  search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>',
  grid: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></svg>',
  mini: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M3 3h5v5H3zM9.5 3h5v5h-5zM16 3h5v5h-5zM3 9.5h5v5H3zM9.5 9.5h5v5h-5zM16 9.5h5v5h-5zM3 16h5v5H3zM9.5 16h5v5h-5zM16 16h5v5h-5z"/></svg>',
  list: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/></svg>',
  filter: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 5h18l-7 8v6l-4 2v-8z"/></svg>',
  sort: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M7 4v16M3 16l4 4 4-4M17 20V4M13 8l4-4 4 4"/></svg>',
  play: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M7 4v16l13-8z"/></svg>',
  info: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/></svg>',
  dice: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="4"/><circle cx="8.5" cy="8.5" r="1.3" fill="currentColor"/><circle cx="15.5" cy="15.5" r="1.3" fill="currentColor"/><circle cx="12" cy="12" r="1.3" fill="currentColor"/></svg>',
  cart: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="9" cy="20" r="1.5"/><circle cx="18" cy="20" r="1.5"/><path d="M2 3h3l2.6 12.4a2 2 0 0 0 2 1.6h8.8a2 2 0 0 0 2-1.6L22 7H6"/></svg>',
  dl: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 3v12M7 10l5 5 5-5M4 21h16"/></svg>',
  ul: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 21V9M7 14l5-5 5 5M4 3h16"/></svg>',
  gift: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="8" width="18" height="13" rx="2"/><path d="M12 8v13M3 12h18M12 8S10.5 3 7.5 3 5 6 7 7.2 12 8 12 8zM12 8s1.5-5 4.5-5S19 6 17 7.2 12 8 12 8z"/></svg>',
  box: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M21 8 12 3 3 8v8l9 5 9-5zM3 8l9 5 9-5M12 13v8"/></svg>',
  target: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.2" fill="currentColor"/></svg>',
  film: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M7.5 4v16M16.5 4v16M3 9.5h4.5M3 14.5h4.5M16.5 9.5H21M16.5 14.5H21"/></svg>',
  euro: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M18 6.2A7.2 7.2 0 1 0 18 17.8M3.5 10.5H13M3.5 13.5h8.5"/></svg>',
  flame: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M12 3c.4 3.2 5.8 5.2 5.8 11A5.8 5.8 0 0 1 12 21a5.8 5.8 0 0 1-5.8-6.4c.2-2.1 1.3-3.3 2.3-4.6.4 1.3 1 2 1.9 2.4C11 9.5 10.4 6 12 3z"/></svg>',
  cal: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/></svg>',
  trophy: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 4h10v6a5 5 0 0 1-10 0zM7 6H4c0 3 1.2 4.7 3.4 5M17 6h3c0 3-1.2 4.7-3.4 5M12 15v5M8 20h8"/></svg>',
  check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>',
  hour: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 3h12M6 21h12M7.5 3c0 5 4.5 5.5 4.5 9s-4.5 4-4.5 9M16.5 3c0 5-4.5 5.5-4.5 9s4.5 4 4.5 9"/></svg>',
  clap: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M3 10.5h18V19a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2zM3 10.5 2.3 6.8 19.9 3.3l.8 3.7zM8 5.7l2.7 3.3M13.5 4.6l2.7 3.3"/></svg>',
  layers: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="m12 3 9 4.8-9 4.8-9-4.8zM3 12.3l9 4.8 9-4.8M3 16.8l9 4.8 9-4.8"/></svg>',
  user: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="8" r="4"/><path d="M4 21c.6-4.2 3.9-6.5 8-6.5s7.4 2.3 8 6.5"/></svg>',
  plan: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 6h15M4 12h9M4 18h6M18 13v8M14 17h8"/></svg>',
  shield: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M12 3 4.5 6v5.5c0 4.6 3.1 8 7.5 9.5 4.4-1.5 7.5-4.9 7.5-9.5V6z"/></svg>',
  chart: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M3 21h18M6 17v-6M12 17V4M18 17v-9"/></svg>',
  sliders: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 7h9M19 7h1M4 17h1M11 17h9"/><circle cx="16" cy="7" r="3"/><circle cx="8" cy="17" r="3"/></svg>',
  keys: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="2" y="6" width="20" height="12" rx="2"/><path d="M6 10h.01M10 10h.01M14 10h.01M18 10h.01M8 14h8"/></svg>',
  link: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M10 14a4.5 4.5 0 0 0 6.5 0l3-3A4.6 4.6 0 0 0 13 4.5l-1 1M14 10a4.5 4.5 0 0 0-6.5 0l-3 3a4.6 4.6 0 0 0 6.5 6.5l1-1"/></svg>',
  gem: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M6.5 4h11L22 10 12 21 2 10zM2 10h20M9.5 4 7.5 10 12 21l4.5-11-2-6"/></svg>',
  crown: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="m3 8 4.5 4L12 5l4.5 7L21 8l-2 11H5z"/></svg>',
  spark: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M11 4c.8 4.7 2.3 6.2 7 7-4.7.8-6.2 2.3-7 7-.8-4.7-2.3-6.2-7-7 4.7-.8 6.2-2.3 7-7zM19 15.5v5M16.5 18h5"/></svg>',
  trash: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14"/></svg>',
};
/* Icône à la taille du texte qui l'entoure */
const ico = n => ICON[n].replace('<svg ', '<svg class="ico" aria-hidden="true" ');

/* ---------- État ---------- */
const LS = { col: 'cine.collection.v1', user: 'cine.user.v1', ui: 'cine.ui.v1' };
const readJSON = (k, d = null) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
const writeJSON = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { toast('Stockage du navigateur indisponible'); return false; } };

const S = {
  raw: [], movies: [], byKey: new Map(),
  source: 'none', fileAvailable: false, unexported: false, savedAt: null,
  canSave: false, etag: '', base: '', ch: {}, chx: {}, clash: null,
  user: readJSON(LS.user, { seen: {}, ratings: {}, migrated: false }),
  ui: readJSON(LS.ui, {}),
  heroTimer: null,
};
S.ui.filters ??= {};
S.ui.steel ??= 'all';
const saveUser = () => writeJSON(LS.user, S.user);
const saveUI = () => writeJSON(LS.ui, S.ui);
const isSeen = m => !!S.user.seen[m.fk];
const myRating = m => S.user.ratings[m.fk] || 0;
/* Plusieurs éditions d'un même film (champ « copy » : 2, 3… dans movies.json) : fk est commun à toutes, donc
   « vu » et « ma note » aussi. onePer(liste) ne garde qu'une édition par film, la 4K de préférence. */
const onePer = arr => { const g = new Map(); arr.forEach(m => { const x = g.get(m.fk); if (!x || (x.fmt !== '4K' && m.fmt === '4K')) g.set(m.fk, m); }); return [...g.values()]; };
const editionsOf = m => S.movies.filter(x => x.fk === m.fk);
const edName = m => [m.fmt, m.ed].filter(Boolean).join(' ') || 'Édition non précisée';
const nEditions = arr => { const n = onePer(arr).length; return n === arr.length ? '' : ` · ${arr.length} éditions`; };

/* Rareté d'une édition (champ « rarity » de movies.json), choisie à la main */
const RARITY = ['Courant', 'Peu courant', 'Rare', 'Très rare'];
const rarPick = m => `<label class="pill rar r${RARITY.indexOf(m.rarity)}"><span>◆ ${m.rarity || 'Rareté'}</span><select id="mRar" aria-label="Rareté de cette édition"><option value="">Non précisée</option>${RARITY.map(x => `<option${x === m.rarity ? ' selected' : ''}>${x}</option>`).join('')}</select></label>`;
function setRarity(m, v) {
  const o = { ...m.raw, rarity: v }; if (!v) delete o.rarity;
  derive(o, m.raw); touch(o); S.raw[m.i] = o;
  build(); persist(); return S.movies[m.i];
}

/* ---------- Normalisation ---------- */
function normHdr(s) { s = fold(s); if (!s) return ''; if (s.includes('vision')) return 'Dolby Vision'; if (s.includes('hdr')) return 'HDR10'; return s; }
function normAudio(s) {
  const f = fold(s); if (!f) return '';
  if (f.includes('atmos')) return 'Dolby Atmos';
  if (/dts\s?:?\s?x\b/.test(f)) return 'DTS:X';
  if (/dt[sd][- ]?hd/.test(f)) return 'DTS-HD MA';
  if (f.includes('truehd')) return 'Dolby TrueHD';
  return s;
}

function build() {
  const cnt = {};
  const ident = r => r.id && r.copy > 1 ? `${r.id}~${r.copy}` : String(r.id || '');
  S.raw.forEach(r => { const id = ident(r); cnt[id] = (cnt[id] || 0) + 1; });
  const used = new Set();
  S.movies = S.raw.map((r, i) => {
    const id = ident(r);
    let key = id && cnt[id] === 1 ? id : `${id || 'film'}~${slug(r.title)}`;
    while (used.has(key)) key += '_';
    used.add(key);
    const tags = Array.isArray(r.tags) ? r.tags : [];
    const tl = tags.map(t => fold(String(t)).trim());
    const cats = Array.isArray(r.categories) ? r.categories : [];
    const wish = tl.includes('wishlist') || cats.some(c => fold(c) === 'wishlist');
    const added = normDate(r.added);
    const soon = !wish && added > TODAY;
    const specs = r.technicalSpecs || {};
    const res = specs.resolution || '';
    const fmt = tl.includes('4k') ? '4K' : (tl.some(t => t.includes('blu')) || res === '1080p') ? 'Blu-ray' : '';
    const m = {
      key, fk: r.id && r.copy > 1 ? String(r.id) : key, i, raw: r, id: r.id || '',
      title: String(r.title || 'Sans titre'), year: Number(r.year) || null,
      genres: Array.isArray(r.genres) ? uniq(r.genres) : [],
      people: Array.isArray(r.people) ? uniq(r.people) : [],
      directors: Array.isArray(r.directors) ? r.directors : [],
      runtime: Number(r.runtime) || null, rating: Number(r.rating) || null,
      price: r.price != null ? Number(r.price) : null, value: r.marketValue != null ? Number(r.marketValue) : null,
      overview: r.overview || '', poster: tm(r.poster) || '', land: tm(r.netflixPoster) || '', alt: r.altPoster || '',
      cats: cats.filter(c => fold(c) !== 'wishlist'), tags, tl,
      country: r.country || '', added, ean: r.ean ? String(r.ean) : '', specs,
      publisher: String(r.publisher || r.editeur || r['éditeur'] || '').trim(),
      rarity: RARITY.includes(r.rarity) ? r.rarity : '',
      wish, soon, owned: !wish && !soon, status: wish ? 'wish' : soon ? 'soon' : 'owned',
      fmt, steel: tl.some(t => t.includes('steel')), amaray: tl.includes('amaray'), imax: tl.includes('imax'),
      hdr: normHdr(specs.hdr), audio: normAudio(specs.audio), res,
    };
    m.decade = m.year ? Math.floor(m.year / 10) * 10 : null;
    m.ed = m.steel ? 'Steelbook' : m.amaray ? 'Amaray' : '';
    m.ftitle = fold(m.title);
    m.idx = fold([m.title, m.year, ...m.directors, ...m.people, ...m.genres, ...m.cats, ...tags, m.country, m.ean, m.publisher].join(' '));
    m.words = uniq(m.idx.split(/[^a-z0-9]+/).filter(w => w.length > 2));
    return m;
  });
  S.byKey = new Map(S.movies.map(m => [m.key, m]));
  migrateLegacy();
  updateCounts();
}

/* Reprend les « vu » et notes de l'ancien site (même navigateur, même adresse) */
function migrateLegacy() {
  if (S.user.migrated) return;
  let n = 0;
  S.movies.forEach(m => {
    if (!m.id) return;
    if (localStorage.getItem('seen_' + m.id) && !S.user.seen[m.key]) { S.user.seen[m.key] = 1; n++; }
    const r = Number(localStorage.getItem('myrating_' + m.id));
    if (r && !S.user.ratings[m.key]) { S.user.ratings[m.key] = r; n++; }
  });
  if (S.movies.length) { S.user.migrated = true; saveUser(); }
  if (n) setTimeout(() => toast(`${n} données reprises de l'ancien site (vus / notes)`), 800);
}

const list = st => S.movies.filter(m => m.status === st);

/* ---------- Chargement / sauvegarde ----------
   Ouvert avec « Lancer le site » sur le Mac, chaque modification est écrite directement dans
   data/movies.json (voir serveur.py). Ailleurs (site en ligne, iPhone), elle est gardée dans le
   navigateur jusqu'à l'export. */
/* Écriture uniforme des titres : apostrophe droite, « Titre : Sous-titre », « Vol. 2 » */
const cleanTitle = s => String(s || '').replace(/’/g, "'").replace(/\s*:\s+/g, ' : ').replace(/\bVol\.\s*(?=\d)/g, 'Vol. ').replace(/\s+/g, ' ').trim();
const rawKey = r => `${r.id || ''}|${tkey(r.title)}${r.copy > 1 ? '|' + r.copy : ''}`;
const touch = r => { if (r) S.ch[rawKey(r)] = 1; };       // films modifiés depuis la dernière version du fichier
const canon = v => Array.isArray(v) ? v.map(canon) : v && typeof v === 'object' ? Object.keys(v).sort().map(k => [k, canon(v[k])]) : v;
const norm = arr => JSON.stringify(arr.map(r => canon(cleanRaw(r)))); // comparaison sans tenir compte de l'ordre des champs
function hash(t) { let a = 0xdeadbeef, b = 0x41c6ce57; for (let i = 0; i < t.length; i++) { const c = t.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); } return (a >>> 0).toString(36) + (b >>> 0).toString(36); }

async function readFile() {
  const res = await (window.__movies || fetch('data/movies.json', { cache: 'no-cache' }));
  window.__movies = null;
  if (!res.ok) throw new Error('movies.json introuvable');
  const text = await res.text();
  const movies = parseMovies(text);
  S.canSave = res.headers.get('X-Ecriture') === '1';
  S.etag = res.headers.get('ETag') || '';
  return { text, movies };
}
async function load() {
  const local = readJSON(LS.col);
  let file = null;
  try { file = await readFile(); } catch (e) { /* ouvert en file://, fichier absent ou illisible */ window.__movies = null; }
  S.fileAvailable = !!file;
  if (!file) {
    S.raw = local?.movies || []; S.source = local?.movies ? 'local' : 'none'; S.unexported = !!local?.unexported; S.savedAt = local?.savedAt;
    S.base = local?.base || ''; S.ch = local?.ch || {}; S.chx = local?.chx || {};
    build(); return;
  }
  S.raw = file.movies; S.source = 'file'; S.base = hash(file.text);
  if (local?.movies && (local.unexported || local.base)) {
    const same = norm(local.movies) === norm(file.movies);
    if (same) localStorage.removeItem(LS.col);              // le fichier contient déjà tout
    else if (local.base) {                                  // modifications en attente : on les rejoue sur le fichier actuel
      // avant la v35, les films déjà exportés n'étaient pas distingués des autres
      const old = !local.chx && !local.unexported;
      S.ch = old ? {} : local.ch || {}; S.chx = old ? local.ch || {} : local.chx || {};
      S.raw = local.base === S.base ? local.movies : rebase(file.movies, local.movies);
      if (norm(S.raw) === norm(file.movies)) { S.raw = file.movies; S.ch = {}; S.chx = {}; localStorage.removeItem(LS.col); build(); return; } // tout est déjà dans le fichier
      S.source = 'local'; S.unexported = true;
      if (local.base === S.base) adopt(file.movies);        // garde la mise en forme d'origine des films inchangés
      if (local.base !== S.base) setTimeout(() => toast('movies.json a changé : tes modifications du site ont été conservées'), 900);
      if (S.canSave || local.base !== S.base) setTimeout(() => persist(), 0);
    } else {                                                // copie d'une ancienne version du site : à toi de choisir
      S.clash = diffMovies(file.movies, local.movies);
      S.clash.file = file.movies; S.raw = local.movies; S.source = 'local'; S.unexported = true; adopt(file.movies);
    }
  }
  build();
}
/* Repart du fichier actuel. Un film déjà exporté (S.chx) a pu être corrigé depuis dans le fichier : c'est alors le fichier
   qui compte ; on ne garde que les ajouts et suppressions qui n'y sont pas encore. Le reste (S.ch) est rejoué tel quel. */
function rebase(file, mine) {
  const sig = r => r.id ? `${r.id}|${r.copy || 1}` : rawKey(r), F = new Set(file.map(sig)), M = new Map(mine.map(r => [rawKey(r), r]));
  const left = Object.keys(S.chx).filter(k => { const r = M.get(k); return !r || !F.has(sig(r)); });
  const ids = new Set(mine.map(sig)), gone = new Set(file.filter(r => ids.has(sig(r))).map(rawKey)); // titre corrigé : ce n'est pas une suppression
  return replay(file, mine, { ...Object.fromEntries(left.filter(k => M.has(k) || !gone.has(k)).map(k => [k, 1])), ...S.ch });
}
/* Rejoue sur « base » les films modifiés dans « mine » */
function replay(base, mine, ch) {
  const out = [...base], find = (arr, k) => arr.findIndex(r => rawKey(r) === k);
  Object.keys(ch).forEach(k => {
    const i = find(out, k), j = find(mine, k);
    if (j >= 0 && i >= 0) { derive(mine[j], out[i]); out[i] = mine[j]; } else if (j >= 0) out.push(mine[j]); else if (i >= 0) out.splice(i, 1);
  });
  return out;
}
function diffMovies(a, b) {
  const A = new Map(a.map(r => [rawKey(r), norm([r])])), B = new Map(b.map(r => [rawKey(r), norm([r])]));
  return { add: [...B.keys()].filter(k => !A.has(k)).length, del: [...A.keys()].filter(k => !B.has(k)).length, mod: [...B].filter(([k, v]) => A.has(k) && A.get(k) !== v).length };
}

let saving = Promise.resolve();
function persist(unexported = true) {
  S.unexported = unexported; S.savedAt = new Date().toISOString(); S.source = 'local'; S.clash = null;
  writeJSON(LS.col, { savedAt: S.savedAt, unexported, base: S.base, ch: S.ch, chx: S.chx, movies: S.raw }); // filet de sécurité
  if (S.canSave) saving = saving.then(saveFile);
  else renderNotice();
  return saving;
}
/* Écrit data/movies.json (Mac uniquement). Si le fichier a été modifié à la main entre-temps, on repart de
   sa version actuelle et on y rejoue les films modifiés ici : rien n'est écrasé. */
async function saveFile(retry = true) {
  const text = serialize(S.raw);
  let res;
  try {
    res = await fetch('data/movies.json', { method: 'PUT', body: text, headers: { 'Content-Type': 'application/json', 'If-Match': S.etag, 'X-Cinematheque': '1' } });
  } catch (e) { S.canSave = false; renderNotice(); toast('Le serveur du Mac ne répond plus : modifications gardées dans ce navigateur'); return; }
  if (res.status === 412 && retry) {
    try { const f = await readFile(); S.raw = rebase(f.movies, S.raw); S.base = hash(f.text); build(); refreshBehind(); return saveFile(false); } catch (e) { /* fichier illisible : on garde la copie du navigateur */ }
  }
  if (!res.ok) { renderNotice(); toast(`movies.json n'a pas pu être enregistré (${(await res.text().catch(() => '')) || res.status})`); return; }
  S.etag = res.headers.get('ETag') || ''; S.base = hash(text); S.ch = {}; S.chx = {}; S.unexported = false; S.source = 'file';
  adoptText(text);
  localStorage.removeItem(LS.col);
  renderNotice(); savedPing();
  fetch('data/movies.json', { cache: 'no-cache' }).catch(() => { }); // met à jour la copie hors ligne
}
function savedPing() { const b = $('#saved'); if (!b) return; b.classList.remove('on'); void b.offsetWidth; b.classList.add('on'); }

function cleanRaw(r) {
  const o = {};
  for (const [k, v] of Object.entries(r)) {
    if (v === '' || v == null) continue;
    if (Array.isArray(v) && !v.length) continue;
    if (typeof v === 'object' && !Array.isArray(v) && !Object.keys(v).length) continue;
    o[k] = v;
  }
  return o;
}

function download(name, data, type = 'application/json') {
  const blob = new Blob([typeof data === 'string' ? data : JSON.stringify(data, null, 2)], { type });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
}
async function exportCollection() {
  // page restée ouverte pendant une mise à jour du fichier : on repart de la version actuelle, comme saveFile()
  if (S.fileAvailable && !S.canSave && !S.clash) try {
    const f = await readFile(), h = hash(f.text);
    if (h !== S.base) { S.raw = rebase(f.movies, S.raw); S.base = h; build(); refreshBehind(); }
  } catch (e) { /* hors ligne : on exporte ce qu'on a */ }
  download('movies.json', serialize(S.raw));
  if (S.source === 'local') { S.chx = { ...S.chx, ...S.ch }; S.ch = {}; persist(false); }
  toast('movies.json téléchargé — remplace celui du dossier data/');
}

function importText(text) {
  try {
    const p = JSON.parse(text.slice(0, text.lastIndexOf('}') + 1));
    if (!p.movies && (p.seen || p.ratings || p.bingos || p.wish)) {
      Object.assign(S.user.seen, p.seen || {}); Object.assign(S.user.ratings, p.ratings || {});
      if (Array.isArray(p.bingos)) { S.user.bingos ||= []; p.bingos.forEach(b => { const i = S.user.bingos.findIndex(x => x.name === b.name); if (i >= 0) S.user.bingos[i] = b; else S.user.bingos.push(b); }); }
      if (Array.isArray(p.bingoPins)) S.user.bingoPins = uniq([...(S.user.bingoPins || []), ...p.bingoPins]);
      if (p.bingoDone) S.user.bingoDone = { ...p.bingoDone, ...(S.user.bingoDone || {}) };
      if (p.wish) S.user.wish = { ...(S.user.wish || {}), ...p.wish };
      saveUser();
      toast('Données personnelles restaurées'); route(); return;
    }
    const movies = parseMovies(text);
    if (S.canSave && !confirm(`Remplacer les ${S.raw.length} films de data/movies.json par les ${movies.length} films de ce fichier ?\n(une copie de l'ancien est gardée dans data/sauvegardes)`)) return;
    [...S.raw, ...movies].forEach(touch);
    S.raw = movies; build(); persist(S.fileAvailable);
    toast(`Collection importée : ${S.raw.length} films`);
    location.hash = '#/'; route();
  } catch (e) { toast('Fichier illisible : ' + e.message); }
}
function pickFile() { const f = $('#fileInput'); f.value = ''; f.click(); }
$('#fileInput').addEventListener('change', async e => { const f = e.target.files[0]; if (f) importText(await f.text()); });

/* ---------- Images ---------- */
function ph(t) { return `<div class="ph">${esc(t)}</div>`; }
function img(srcs, alt, cls = '') {
  const l = uniq(srcs.filter(Boolean));
  if (!l.length) return ph(alt);
  return `<img class="img ${cls}" src="${esc(l[0])}" data-fb="${esc(l.slice(1).join('|'))}" alt="${esc(alt)}" loading="lazy" decoding="async" referrerpolicy="no-referrer" onload="this.classList.add('ok');this.parentNode&&this.parentNode.classList.remove('skel')">`;
}
document.addEventListener('error', e => {
  const t = e.target;
  if (t.tagName !== 'IMG' || !t.classList.contains('img')) return;
  const fb = (t.dataset.fb || '').split('|').filter(Boolean);
  // « fit » = photo d'édition / logo affichée en entier : l'image de secours (affiche) reprend le cadrage normal
  if (fb.length) { t.removeAttribute('srcset'); t.classList.remove('fit'); t.dataset.fb = fb.slice(1).join('|'); t.src = fb[0]; }
  else { t.parentNode && t.parentNode.classList.remove('skel'); t.outerHTML = t.dataset.ph || ph(t.alt); }
}, true);
/* Les images TMDB existent en plusieurs tailles : on charge celle qui correspond à l'affichage
   (l'URL d'origine reste en secours si la taille demandée n'existe pas).
   media.themoviedb.org redirige chaque image vers image.tmdb.org : on y va directement. */
const TMR = /^https?:\/\/(?:media\.themoviedb\.org|www\.themoviedb\.org|image\.tmdb\.org)\/t\/p\/([^/]+)\//;
const tm = (u, sz) => u && TMR.test(u) ? u.replace(TMR, (_, s0) => `https://image.tmdb.org/t/p/${sz || s0}/`) : u;
const SZ = { thumb: 'w94_and_h141_bestv2', mid: 'w220_and_h330_face', big: 'w440_and_h660_face', land: 'w780', landS: 'w500_and_h282_face', hero: 'w1920_and_h1080_face' };
const posterSrc = (m, sz) => [tm(m.poster, sz), m.poster, m.alt, m.land];
const landSrc = (m, sz = SZ.land) => [tm(m.land, sz), m.land, m.poster];
const HD = devicePixelRatio > 1.3; // écran Retina : images en double définition
const posterImg = m => img(posterSrc(m, HD ? SZ.big : SZ.mid), m.title);
const landImg = m => img(landSrc(m, HD ? SZ.land : SZ.landS), m.title);
/* Photos d'édition : Amazon, Zavvi, eBay, Son-Vidéo et les boutiques Shopify savent servir une version réduite (l'originale pèse
   parfois 2 Mo). Si la version réduite échoue, l'image d'origine prend le relais. */
function editionSrc(u) {
  if (!u) return u;
  if (/^https:\/\/m\.media-amazon\.com\/images\/I\//.test(u)) return u.replace(/(\/images\/I\/[^./]+)(?:\.[^/]*)?\.(jpe?g|png|webp)$/i, '$1._AC_SY600_QL80_.$2');
  const thg = u.match(/^https:\/\/static\.thcdn\.com\/.+/) || u.match(/^https:\/\/main\.thgimages\.com\/?\?url=([^&]+)/);
  if (thg) return `https://main.thgimages.com/?url=${(thg[1] || thg[0]).replace(/\/images\/large\/original\/+productimg\/\d+\/\d+\//, '/productimg/original/')}&format=avif&width=500`;
  if (/\/\/i\.ebayimg\.com\//.test(u)) return u.replace(/s-l\d+/, 's-l500');
  if (/\/\/www\.son-video\.com\//.test(u)) return u.split('?')[0] + '?p=500';
  if (/\/\/scale\.coolshop-cdn\.com\//.test(u)) return u.split('?')[0] + '?width=480';
  if (/\/\/weenjoi\.se\//.test(u)) return u.replace(/(\.\w+)$/, '-300x300$1');
  if (u.includes('/cdn/shop/')) return u.replace(/[?&]width=\d+/, '') + (u.replace(/[?&]width=\d+/, '').includes('?') ? '&' : '?') + 'width=600';
  return u;
}
/* Bannière en 16/9 complet, avec derrière elle ses propres couleurs floutées (effet « Ambilight ») */
function heroImg(m, first) {
  const tmdb = TMR.test(m.land), base = tmdb ? tm(m.land, 'w1280') : m.land;
  const set = tmdb ? ` srcset="${esc(tm(m.land, 'w780'))} 780w, ${esc(base)} 1280w, ${esc(tm(m.land, SZ.hero))} 1920w" sizes="(max-width:820px) 100vw, 1340px"` : '';
  return `<div class="amb" style="background-image:url(&quot;${esc(encodeURI(tmdb ? tm(m.land, 'w300') : m.land).replace(/%25/g, '%'))}&quot;)"></div>
    <img class="img" src="${esc(base)}"${set} data-fb="${esc(uniq([m.land, m.poster].filter(Boolean)).join('|'))}" alt="${esc(m.title)}"${first ? ' fetchpriority="high"' : ''} decoding="async" referrerpolicy="no-referrer" onload="this.classList.add('ok')">`;
}

function avatar(name) {
  const R = window.REFS || {};
  const url = tm((R.directorPhotos || {})[name] || (R.actorPhotos || {})[name], SZ.mid);
  const ini = name.split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0]).join('').toUpperCase();
  const ph = `<div class="avatar-ph" style="background:${hashColor(name)}">${esc(ini)}</div>`;
  if (url) return img([url], name).replace('<img ', `<img data-ph="${esc(ph)}" `);
  return ph;
}

/* ---------- Gabarits de cartes ---------- */
function minis(m) {
  const l = [m.fmt === '4K' && '<span class="k4">4K</span>', m.steel && '<span class="steel">STEEL</span>'].filter(Boolean).join('');
  return (l && `<div class="corner l"><span class="mini">${l}</span></div>`) + (isSeen(m) ? '<div class="corner r"><span class="mini seen" title="Vu">VU</span></div>' : '');
}
/* Couleurs du film, floutées, en éclairage de fond */
const ambBg = m => m?.land ? `<div class="amb-in" style="background-image:url(&quot;${esc(encodeURI(TMR.test(m.land) ? tm(m.land, 'w300') : m.land).replace(/%25/g, '%'))}&quot;)"></div>` : '';
function pcard(m, extra = '') {
  return `<div class="pcard" data-k="${esc(m.key)}" tabindex="0" role="button"><div class="pp skel">${posterImg(m)}${minis(m)}</div>
  <div class="pt">${esc(m.title)}</div>
  <div class="pm">${extra || [m.year, m.runtime && fmtRt(m.runtime)].filter(Boolean).join(' · ')}${!extra && m.rating ? `<span class="rating">★ ${m.rating}</span>` : ''}</div></div>`;
}
function lcard(m) {
  return `<div class="lcard skel" data-k="${esc(m.key)}" tabindex="0" role="button">${landImg(m)}${minis(m)}
  <div class="lc-info"><div class="lc-title">${esc(m.title)}</div><div class="lc-meta">${m.year || ''}${m.runtime ? `<span>${fmtRt(m.runtime)}</span>` : ''}${m.rating ? `<span class="rating">★ ${m.rating}</span>` : ''}</div></div></div>`;
}
function tcard(m, n) {
  return `<div class="tcard" data-k="${esc(m.key)}" tabindex="0" role="button"><span class="num">${n}</span><div class="tp skel">${posterImg(m)}</div></div>`;
}
let rowId = 0;
/* Rangées : les 3 premières sont écrites tout de suite, les autres quand elles approchent de l'écran */
const lazyRows = new Map();
const rowIO = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) fillRow(e.target); }), { rootMargin: '700px 0px' });
const resetRows = () => { rowId = 0; lazyRows.clear(); rowIO.disconnect(); };
function fillRow(sc) {
  rowIO.unobserve(sc);
  const cards = lazyRows.get(sc.id);
  if (!cards) return;
  lazyRows.delete(sc.id);
  sc.innerHTML = cards(); sc.classList.remove('lz'); sc._upd?.();
}
function rowHTML(title, items, kind = 'land', opts = {}) {
  if (!items.length) return '';
  const id = 'row' + (++rowId), lazy = rowId > 3;
  const cards = () => items.map((m, i) => kind === 'top' ? tcard(m, i + 1) : kind === 'poster' ? pcard(m, opts.extra?.(m)).replace('class="pcard"', 'class="pcard slim"') : lcard(m)).join('');
  if (lazy) lazyRows.set(id, cards);
  return `<section class="row"><div class="row-head"><h2 class="row-title">${opts.link ? `<a href="${opts.link}">${esc(title)} ›</a>` : esc(title)}</h2>${opts.sub ? `<span class="row-sub">${esc(opts.sub)}</span>` : ''}</div>
  <div class="row-wrap"><button class="arrow left" data-row="${id}" data-d="-1" aria-label="Précédent" tabindex="-1" disabled>${ICON.l}</button>
  <div class="scroller no-sb${lazy ? ` lz ${kind}` : ''}" id="${id}" data-ctx>${lazy ? '' : cards()}</div>
  <button class="arrow right" data-row="${id}" data-d="1" aria-label="Suivant" tabindex="-1">${ICON.r}</button></div></section>`;
}
function initRows(root = document) {
  $$('.scroller', root).forEach(sc => {
    const l = root.querySelector(`.arrow.left[data-row="${sc.id}"]`), r = root.querySelector(`.arrow.right[data-row="${sc.id}"]`);
    sc._upd = () => {
      if (l) l.disabled = sc.scrollLeft < 10;
      if (r) r.disabled = sc.scrollLeft > sc.scrollWidth - sc.clientWidth - 10;
    };
    sc.addEventListener('scroll', debounce(sc._upd, 60), { passive: true });
    if (sc.classList.contains('lz')) rowIO.observe(sc); else requestAnimationFrame(sc._upd);
  });
}
document.addEventListener('click', e => {
  const a = e.target.closest('.arrow[data-row]');
  if (a) { const sc = document.getElementById(a.dataset.row); sc.scrollBy({ left: sc.clientWidth * 0.85 * a.dataset.d, behavior: 'smooth' }); }
});

/* Clic sur une carte → fiche ; sur une personne → page personne */
document.addEventListener('click', e => {
  const p = e.target.closest('[data-p]');
  if (p) { e.preventDefault(); closeAll(); location.hash = '#/personne/' + encodeURIComponent(p.dataset.p); return; }
  const c = e.target.closest('[data-k]');
  if (!c) return;
  const inner = e.target.closest('a[href],button');
  if (inner && inner !== c && c.contains(inner)) return;
  const ctxEl = c.closest('[data-ctx]');
  const ctx = ctxEl ? uniq($$('[data-k]', ctxEl).map(x => x.dataset.k)) : [c.dataset.k];
  openFilm(c.dataset.k, ctx);
});

/* ---------- Overlays ---------- */
const stack = [];
function overlay(html, onClose) {
  const ov = document.createElement('div');
  ov.className = 'overlay';
  ov.innerHTML = html;
  ov._onClose = onClose; ov._from = document.activeElement;
  document.body.appendChild(ov);
  nameFields(ov);
  stack.push(ov);
  document.body.classList.add('noscroll');
  requestAnimationFrame(() => ov.classList.add('show'));
  const panel = ov.firstElementChild;
  if (panel) { panel.tabIndex = -1; panel.focus({ preventScroll: true }); }
  ov.addEventListener('mousedown', e => { if (e.target === ov) closeOverlay(ov); });
  return ov;
}
/* VoiceOver : relie chaque libellé à son champ, donne un nom à la fenêtre et aux boutons sans texte */
let fieldN = 0;
function nameFields(ov) {
  const panel = ov.firstElementChild, h = $('h2', ov);
  if (panel) { panel.setAttribute('role', 'dialog'); panel.setAttribute('aria-modal', 'true'); if (h) panel.setAttribute('aria-label', h.textContent.trim()); }
  $$('label:not([for])', ov).forEach(l => {
    if (l.querySelector('input,select,textarea')) return;
    const el = $('input,select,textarea', l.parentElement);
    if (el) l.htmlFor = el.id ||= `champ${++fieldN}`;
  });
  $$('[data-close]:not([aria-label])', ov).forEach(b => { if (!b.textContent.trim()) b.setAttribute('aria-label', 'Fermer'); });
}
/* nav = fermeture due à un changement de page (on ne touche pas à l'historique) */
function closeOverlay(ov = stack[stack.length - 1], nav = false) {
  if (!ov || !stack.includes(ov)) return;
  const film = ov === filmOv;
  stack.splice(stack.indexOf(ov), 1);
  ov.classList.remove('show');
  ov._onClose && ov._onClose();
  setTimeout(() => ov.remove(), 250);
  if (!stack.length) document.body.classList.remove('noscroll');
  if (ov.contains(document.activeElement)) document.activeElement.blur(); // sinon les raccourcis clavier croient qu'on tape du texte
  if (!nav && ov._from?.isConnected) ov._from.focus?.({ preventScroll: true });
  if (film && !nav && history.state?.film) history.back(); // la fiche avait ajouté une étape à l'historique
}
function closeAll() { while (stack.length) closeOverlay(undefined, true); }

function toast(msg) {
  const t = document.createElement('div'); t.className = 'toast'; t.textContent = msg;
  $('#toasts').appendChild(t); setTimeout(() => t.remove(), 3200);
}

/* ---------- Routeur ---------- */
const view = $('#view');
const ROUTES = [
  [/^\/?$/, () => renderHome(), 'home'],
  [/^\/collection$/, () => renderCatalog('owned'), 'collection'],
  [/^\/wishlist$/, () => renderCatalog('wish'), 'wishlist'],
  [/^\/prochainement$/, () => renderUpcoming(), 'upcoming'],
  [/^\/steelbooks$/, () => renderSteel(), 'steelbooks'],
  [/^\/stats(?:\/(\w+))?$/, t => renderStats(t), 'stats'],
  [/^\/bingo$/, () => renderBingoHub(), 'bingo'],
  [/^\/bingo\/(directors|sagas|actors|custom)$/, t => renderBingoList(t), 'bingo'],
  [/^\/bingo\/(directors|sagas|actors|custom)\/(.+)$/, (t, n) => renderBingoDetail(t, decodeURIComponent(n)), 'bingo'],
  [/^\/personne\/(.+)$/, n => renderPerson(decodeURIComponent(n)), ''],
  [/^\/reglages$/, () => renderSettings(), ''],
  [/^\/inventaire$/, () => renderInventory(), ''],
  [/^\/liste\/([^/]*)\/(.+)$/, (t, ids) => renderShared(decodeURIComponent(t), ids), ''],
];
/* Chaque étape de l'historique reçoit un numéro : « retour » retrouve la page là où tu l'avais laissée */
history.scrollRestoration = 'manual';
let lastPath = null, step = null;
const yOf = {};
const curPath = () => location.hash.replace(/^#/, '') || '/';
addEventListener('scroll', () => { if (step && curPath() === lastPath && !document.body.classList.contains('noscroll')) yOf[step] = scrollY; }, { passive: true });
function route() {
  clearInterval(S.heroTimer);
  const path = curPath();
  document.body.classList.toggle('guest', /^\/liste\//.test(path));
  document.title = 'Cinémathèque — Ma collection';
  if (!S.movies.length && !/^\/reglages/.test(path)) { setNav(''); renderWelcome(); return; }
  for (const [re, fn, nav] of ROUTES) {
    const mm = path.match(re);
    if (mm) {
      setNav(nav); document.body.dataset.page = nav || 'other'; fn(...mm.slice(1));
      const known = history.state?.step;
      if (!known) history.replaceState({ ...history.state, step: Date.now() + Math.random() }, '');
      if (path !== lastPath || history.state.step !== step) {
        const top = known && yOf[known] || 0, jump = () => window.scrollTo({ top, behavior: 'instant' });
        jump(); if (top) requestAnimationFrame(() => requestAnimationFrame(jump)); // les cartes ont pris leur vraie hauteur
      }
      lastPath = path; step = history.state.step; return;
    }
  }
  location.hash = '#/';
}
function setNav(r) {
  $$('#nav a, #tabbar a').forEach(a => { const on = a.dataset.r === r; a.classList.toggle('active', on); if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
  $('#tabMore')?.classList.toggle('active', !['home', 'collection', 'wishlist', 'bingo'].includes(r));
}
/* Transition douce entre les pages (navigateurs récents), sinon simple fondu CSS */
const calmMotion = matchMedia('(prefers-reduced-motion: reduce)');
window.addEventListener('hashchange', () => {
  closeAll();
  const go = () => { route(); const k = history.state?.film; if (k) openFilm(k, lastCtx.includes(k) ? lastCtx : [k], true); };
  if (document.startViewTransition && !calmMotion.matches && S.movies.length) document.startViewTransition(go);
  else go();
});
/* Bouton / geste « retour » pendant qu'une fiche est ouverte : il ferme la fiche au lieu de quitter la page */
window.addEventListener('popstate', e => {
  if (curPath() !== lastPath) return; // changement de page : géré par hashchange
  const k = e.state?.film, top = stack[stack.length - 1];
  if (k) { if (!filmOv) openFilm(k, lastCtx.includes(k) ? lastCtx : [k], true); return; }
  if (!filmOv) return;
  if (top !== filmOv) { closeOverlay(top, true); history.pushState({ film: filmOv._key, step }, ''); return; }
  closeOverlay(filmOv, true);
});

function updateCounts() {
  const c = { owned: onePer(list('owned')).length, wish: list('wish').length, soon: list('soon').length };
  $$('[data-c]').forEach(el => el.textContent = c[el.dataset.c] || '');
  const o = list('owned');
  $('#footStats').textContent = `${plural(onePer(o).length, 'film')}${nEditions(o)} · ${o.filter(m => m.fmt === '4K').length} en 4K · ${o.filter(m => m.steel).length} steelbooks`;
}

function renderNotice() {
  const n = $('#notice');
  if (S.source !== 'local' || !S.unexported) { n.innerHTML = ''; return; }
  const c = S.clash;
  if (c) {
    const d = [c.add && plural(c.add, 'ajouté'), c.mod && plural(c.mod, 'modifié'), c.del && plural(c.del, 'supprimé')].filter(Boolean).join(', ') || 'ordre différent';
    n.innerHTML = `<div class="notice"><div class="wrap"><span>✏️ <b>Ce navigateur garde une version différente de movies.json</b> (${d}). Laquelle veux-tu garder ?</span>
      <span class="n-acts"><button class="btn sm primary" id="nKeep">Garder celle du site</button><button class="btn sm" id="nFile">Reprendre le fichier</button></span></div></div>`;
    $('#nKeep').onclick = () => { [...c.file, ...S.raw].forEach(touch); if (S.canSave) persist(); else { persist(); exportCollection(); } };
    $('#nFile').onclick = () => { if (!confirm('Abandonner les modifications gardées dans ce navigateur ?')) return; localStorage.removeItem(LS.col); location.reload(); };
    return;
  }
  n.innerHTML = `<div class="notice"><div class="wrap"><span>✏️ <b>Modifications gardées dans ce navigateur</b> — ${S.canSave ? 'elles ne sont pas encore dans <code>movies.json</code>.' : 'elles ne sont <b>pas</b> dans <code>movies.json</code>. Pour écrire dans le fichier, ouvre le site sur le Mac avec « Lancer le site ». Sinon, exporte <code>movies.json</code> et remplace celui du dossier <code>data/</code>, sauf si tu l\'as modifié entre-temps.'}</span>
    <button class="btn sm primary" id="nExport">${S.canSave ? 'Réessayer' : ICON.dl + ' Exporter movies.json'}</button></div></div>`;
  $('#nExport').onclick = S.canSave ? () => persist() : exportCollection;
}

/* ==========================================================
   ACCUEIL
   ========================================================== */
/* Ordre des catégories : tiré au sort à chaque visite de l'accueil, mais conservé quand on y revient avec
   « retour » ou quand la page se redessine derrière une fiche (sinon tout bougerait sous les yeux) */
let homeOrder = [];
const HERO_S = 8; // la bannière change de film toutes les 8 secondes
function renderHome() {
  resetRows();
  const owned = onePer(list('owned'));
  const heroes = shuffle(owned.filter(m => m.land)).slice(0, 7);
  const wide = matchMedia('(min-width:1200px)').matches; // grand écran : des vignettes pour choisir le film de la bannière
  const rows = [];
  const recent = list('owned').sort((a, b) => b.added.localeCompare(a.added)).slice(0, 16);
  rows.push(rowHTML('Ajouts récents', recent, 'land', { sub: recent[0] ? 'dernier : ' + fmtDate(recent[0].added) : '' }));
  let top = owned.filter(m => m.cats.includes('Top 10')).sort((a, b) => (b.rating || 0) - (a.rating || 0)).slice(0, 10);
  if (top.length < 3) top = [...owned].sort((a, b) => (b.rating || 0) - (a.rating || 0)).slice(0, 10);
  rows.push(rowHTML('Mon Top 10', top, 'top'));
  // À la même époque, les années passées
  const yNow = +TODAY.slice(0, 4), tNow = new Date(TODAY + 'T00:00:00');
  const ago = owned.filter(m => m.added && +m.added.slice(0, 4) < yNow && Math.abs((new Date(yNow + m.added.slice(4) + 'T00:00:00') - tNow) / 864e5) <= 15)
    .sort((a, b) => b.added.localeCompare(a.added));
  if (ago.length >= 2) rows.push(rowHTML('À la même époque, les années passées', ago, 'poster', { sub: `tes ajouts autour du ${fmtDate(TODAY).replace(/ \d{4}$/, '')}`, extra: m => { const n = yNow - +m.added.slice(0, 4); return `<span style="color:var(--accent2);font-weight:600">il y a ${plural(n, 'an')}</span>`; } }));
  const soon = list('soon').sort((a, b) => a.added.localeCompare(b.added));
  rows.push(rowHTML('Bientôt dans la collection', soon, 'poster', { link: '#/prochainement', extra: m => `<span style="color:var(--blue);font-weight:600">${countdown(m.added)}</span>` }));
  const unseen = shuffle(owned.filter(m => !isSeen(m))).slice(0, 18);
  const nUnseen = owned.filter(m => !isSeen(m)).length;
  if (unseen.length) rows.push(rowHTML('Pas encore vus', unseen, 'land', { sub: `${nUnseen} à découvrir` }));
  const catMap = {};
  owned.forEach(m => m.cats.forEach(c => (catMap[c] ||= []).push(m)));
  const all = Object.keys(catMap).filter(c => c !== 'Top 10'); // le Top 10 a déjà sa rangée en haut
  if (!history.state?.step) homeOrder = [];
  const cats = homeOrder = [...homeOrder.filter(c => all.includes(c)), ...shuffle(all.filter(c => !homeOrder.includes(c)))];
  // Réalisateurs à l'honneur
  const dirCount = {};
  owned.forEach(m => m.directors.forEach(d => dirCount[d] = (dirCount[d] || 0) + 1));
  const stars = shuffle(Object.entries(dirCount).filter(([, c]) => c >= 3)).slice(0, 2);
  cats.forEach((c, i) => {
    rows.push(rowHTML(c, shuffle(catMap[c]), 'land', { sub: plural(catMap[c].length, 'film') }));
    if (i === 1 && stars[0]) rows.push(rowHTML('Le cinéma de ' + stars[0][0], owned.filter(m => m.directors.includes(stars[0][0])).sort((a, b) => a.year - b.year), 'poster', { link: '#/personne/' + encodeURIComponent(stars[0][0]) }));
    if (i === 4 && stars[1]) rows.push(rowHTML('Le cinéma de ' + stars[1][0], owned.filter(m => m.directors.includes(stars[1][0])).sort((a, b) => a.year - b.year), 'poster', { link: '#/personne/' + encodeURIComponent(stars[1][0]) }));
  });
  rows.push(rowHTML('Envies du moment', shuffle(list('wish')).slice(0, 18), 'poster', { link: '#/wishlist' }));

  view.innerHTML = `${heroes.length ? `<section class="hero" id="hero">${heroes.map((m, i) => `<div class="hero-slide${i ? '' : ' on'}">${i ? '' : heroImg(m, true)}</div>`).join('')}
    <div class="hero-info"><div class="wrap" id="heroInfo"></div></div>
    <div class="hero-dots">${heroes.map((m, i) => `<button data-i="${i}" class="${i ? '' : 'on'}" aria-label="${esc(m.title)}" title="${esc(m.title)}">${wide ? `<img src="${esc(tm(m.land, 'w300') || m.land)}" alt="" decoding="async" referrerpolicy="no-referrer"><b><u><i></i></u></b>` : '<i></i>'}</button>`).join('')}</div></section>` : '<div style="height:30px"></div>'}
    <div class="rows wrap"><div class="spots" id="spots">${spotsHTML(soon, owned)}</div>${rows.join('')}</div>`;
  initRows(view);
  bindSpots(owned);
  if (!heroes.length) return;
  let cur = 0, bar = null, waits = 0; // bar : animation du trait, qui sert aussi de minuteur
  const slides = $$('.hero-slide', view);
  // une seule bannière chargée à la fois, puis la suivante juste avant son tour
  const fill = i => { i %= heroes.length; if (slides[i].isConnected && !slides[i].firstChild) slides[i].innerHTML = heroImg(heroes[i]); };
  const hero = $('#hero'), dots = $('.hero-dots', view);
  // Le minuteur ne s'arrête que si la bannière n'est pas à l'écran : fiche ouverte, page défilée ou autre onglet
  const away = () => document.hidden || document.body.classList.contains('noscroll') || scrollY > hero.offsetHeight * .7;
  // Une seule animation du début à la fin, menée par la carte graphique : le trait avance sans à-coups
  const startBar = () => {
    bar?.cancel(); waits = 0;
    bar = $$('i', dots)[cur].animate([{ transform: 'translateX(-100%)' }, { transform: 'none' }], { duration: HERO_S * 1000, fill: 'forwards' });
    bar.onfinish = next;
  };
  const next = () => {
    if (!hero.isConnected || away()) return;
    const im = slides[(cur + 1) % heroes.length].querySelector('.img');
    if (im && !im.complete && waits++ < 16) return; // image suivante encore en route : on lui laisse un instant
    show(cur + 1);
  };
  const show = i => {
    cur = (i + heroes.length) % heroes.length;
    fill(cur); setTimeout(fill, 3000, cur + 1);
    const m = heroes[cur];
    slides.forEach((s, j) => s.classList.toggle('on', j === cur));
    $$('.hero-dots button', view).forEach((s, j) => s.classList.toggle('on', j === cur));
    startBar();
    $('#heroInfo').innerHTML = `<div class="hero-kicker">${m.steel ? 'Steelbook' : 'Édition'} ${m.fmt || ''}<span class="since"> · Dans ma collection${m.added ? ` depuis ${MONTHS[+m.added.slice(5, 7) - 1]} ${m.added.slice(0, 4)}` : ''}</span></div>
      <h1 class="hero-title${m.title.length > 26 ? ' long' : ''}">${esc(m.title)}</h1>
      <div class="hero-meta">${m.rating ? `<span class="rating">★ ${m.rating}</span>` : ''}${m.year ? `<span>${m.year}</span>` : ''}${m.runtime ? `<span>${fmtRt(m.runtime)}</span>` : ''}<span>${esc(m.genres.slice(0, 3).join(' · '))}</span>${m.hdr ? `<span class="pill">${m.hdr}</span>` : ''}${isSeen(m) ? '<span class="pill green">Vu</span>' : ''}</div>
      <p class="hero-overview">${esc(m.overview)}</p>
      <div class="hero-actions"><button class="btn light" data-k="${esc(m.key)}">${ICON.info} Voir la fiche</button><button class="btn glass" id="heroRandom">${ICON.dice} Que regarder ce soir ?</button></div>`;
    $('#heroRandom').onclick = openRandom;
  };
  show(0);
  S.heroTimer = setInterval(() => {
    if (bar.playState === 'finished') next();
    else if (away()) bar.pause();
    else if (bar.playState === 'paused') bar.play();
  }, 250);
  $$('.hero-dots button', view).forEach(b => b.onclick = () => show(+b.dataset.i));
  let tx = null;
  hero.addEventListener('touchstart', e => tx = e.touches[0].clientX, { passive: true });
  hero.addEventListener('touchend', e => { if (tx == null) return; const d = e.changedTouches[0].clientX - tx; if (Math.abs(d) > 50) show(cur + (d < 0 ? 1 : -1)); tx = null; });
}

/* Trois tuiles « à la une » : prochaine arrivée, bingo presque fini, idée pour ce soir */
function spotsHTML(soon, owned, tonight) {
  const next = soon[0];
  tonight ||= shuffle(owned.filter(m => !isSeen(m) && m.land))[0] || shuffle(owned.filter(m => m.land))[0];
  const tile = (m, cls, kick, big, title, sub, extra = '') => m ? `<div class="spot ${cls}" data-k="${esc(m.key)}"><div class="bg">${img(landSrc(m), '')}</div>
    <div class="in"><div class="kick">${kick}</div>${big ? `<div class="big">${big}</div>` : ''}<div class="t">${esc(title)}</div><div class="s">${sub}</div>${extra}</div></div>` : '';
  const n = next ? daysUntil(next.added) : 0;
  return [
    tile(next, 'arrive', `${ico('box')} Prochaine arrivée`, n <= 0 ? 'Aujourd’hui' : n === 1 ? 'Demain' : `J-${n}`, next?.title || '', next ? [fmtDate(next.added), next.fmt, next.steel && 'Steelbook'].filter(Boolean).join(' · ') : '',
      soon.length > 1 ? `<a class="more" href="#/prochainement">+ ${soon.length - 1} autre${soon.length > 2 ? 's' : ''} en route ›</a>` : ''),
    bingoSpot(),
    tile(tonight, 'tonight', `${ico('film')} Idée pour ce soir`, '', tonight?.title || '', tonight ? [tonight.year, fmtRt(tonight.runtime), tonight.genres[0], isSeen(tonight) ? 'déjà vu' : 'jamais vu'].filter(Boolean).join(' · ') : '',
      `<div class="acts"><button class="btn sm glass" id="spotAgain">${ICON.dice} Autre idée</button></div>`),
  ].join('');
}
let spotBingo = null; // gardé tant qu'on reste sur l'accueil (« Autre idée » ne change que la 3e tuile)
function bingoSpot() {
  const near = bingoAll().filter(s => !s.done && s.owned && s.left <= 2);
  if (!near.some(s => bid(s.type, s.name) === spotBingo)) { const s = shuffle(near).sort((a, b) => a.left - b.left)[0]; spotBingo = s ? bid(s.type, s.name) : null; }
  const s = spotBingo && bingoFind(spotBingo);
  if (!s) return '';
  const bg = shuffle(s.cells.filter(c => c.own?.land))[0]?.own;
  return `<a class="spot buy" href="${bhref(s.type, s.name)}"><div class="bg">${bg ? img(landSrc(bg), '') : ''}</div>
    <div class="in"><div class="kick">${ico('target')} Bingo presque fini</div><div class="t">${esc(s.name)}</div><div class="s">${s.owned} films sur ${s.total}</div>
    <div class="s"><span class="why">Manque : ${s.cells.filter(c => !c.own).map(c => esc(c.title)).join(' · ')}</span></div></div></a>`;
}
function bindSpots(owned) {
  const again = $('#spotAgain');
  if (!again) return;
  again.onclick = e => {
    e.stopPropagation();
    const pool = owned.filter(m => !isSeen(m) && m.land), cur = $('.spot.tonight')?.dataset.k;
    const m = shuffle(pool.length > 1 ? pool : owned).find(x => x.key !== cur);
    $('#spots').innerHTML = spotsHTML(list('soon').sort((a, b) => a.added.localeCompare(b.added)), owned, m);
    bindSpots(owned);
  };
}
function countdown(d) { const n = daysUntil(d); return n <= 0 ? "aujourd'hui" : n === 1 ? 'demain' : `dans ${n} j`; }

/* ==========================================================
   CATALOGUE (Collection & Wishlist)
   ========================================================== */
/* Filtres : plusieurs choix possibles par famille. Dans une famille, « ou » (4K ou Blu-ray) ;
   sauf les genres, qui se cumulent (Horreur + Comédie = les films qui sont les deux). */
const FACETS = {
  fmt: { t: 'Format', get: m => [m.fmt], lab: v => v === '4K' ? '4K UHD' : v },
  ed: { t: 'Édition', get: m => [m.ed] },
  rar: { t: 'Rareté', get: m => [m.rarity || 'Non précisée'], order: [...RARITY, 'Non précisée'] },
  seen: { t: 'Visionnage', own: true, get: m => [isSeen(m) ? 'yes' : 'no'], lab: v => v === 'yes' ? 'Vus' : 'Pas encore vus' },
  dur: { t: 'Durée', get: m => [!m.runtime ? '' : m.runtime < 105 ? 's' : m.runtime <= 140 ? 'm' : 'x'], lab: v => ({ s: '< 1h45', m: '1h45 – 2h20', x: '> 2h20' })[v], order: ['s', 'm', 'x'] },
  decade: { t: 'Décennie', get: m => [m.decade], lab: v => `${v.slice(2)}s`, chip: v => `Années ${v}`, num: true },
  hdr: { t: 'HDR', own: true, get: m => [m.hdr] },
  audio: { t: 'Audio', own: true, get: m => [m.audio], max: 6 },
  country: { t: 'Pays', get: m => [m.country], max: 6 },
  genre: { t: 'Genres', sub: 'se cumulent', get: m => m.genres, all: true, max: 12, wide: true },
  pub: { t: 'Éditeur', get: m => [m.publisher], max: 10, wide: true },
};
const FKEYS = Object.keys(FACETS);
const fVals = (k, m) => FACETS[k].get(m).filter(Boolean).map(String);
const fHit = (k, m, sel) => { if (!sel.length) return true; const v = fVals(k, m); return FACETS[k].all ? sel.every(x => v.includes(x)) : sel.some(x => v.includes(x)); };
const DEF_F = { q: '', ...Object.fromEntries(FKEYS.map(k => [k, []])), min: 0, sort: 'title', dir: 'asc', view: 'grid', group: '', open: false };
const SORTS = { title: 'Titre', added: "Date d'ajout", year: 'Année', rating: 'Note', mine: 'Ma note', runtime: 'Durée', price: "Prix d'achat", value: 'Valeur estimée', gain: 'Plus-value' };
const GROUPS = { '': 'Sans regroupement', director: 'Par réalisateur', genre: 'Par genre', decade: 'Par décennie', year: 'Par année', country: 'Par pays', fmt: 'Par format', ed: 'Par édition', pub: 'Par éditeur', rar: 'Par rareté', saga: 'Par saga' };
function fOf(scope) {
  const f = S.ui.filters[scope] = { ...DEF_F, ...(S.ui.filters[scope] || {}) };
  FKEYS.forEach(k => { if (!Array.isArray(f[k])) f[k] = f[k] ? [String(f[k])] : []; }); // réglages d'avant les choix multiples
  if (!SORTS[f.sort]) { f.sort = 'title'; f.dir = 'asc'; }
  if (!(f.group in GROUPS)) f.group = '';
  delete f.prio;
  return f;
}

function searchMovies(q, arr) {
  const fq = fold(q).trim(); const toks = fq.split(/\s+/).filter(Boolean);
  if (!toks.length) return arr;
  const score = (m, toksUsed) => {
    let s = 0;
    if (m.ftitle.startsWith(fq)) s += 100; else if (m.ftitle.includes(fq)) s += 60;
    toksUsed.forEach(t => { if (m.ftitle.includes(t)) s += 10; });
    return s;
  };
  let out = arr.filter(m => toks.every(t => m.idx.includes(t))).map(m => [score(m, toks), m]);
  if (!out.length) { // tolérance aux fautes de frappe
    out = arr.filter(m => toks.every(t => m.idx.includes(t) || (t.length >= 4 && m.words.some(w => near1(t, w))))).map(m => [score(m, toks), m]);
  }
  return out.sort((a, b) => b[0] - a[0]).map(x => x[1]);
}

function applyFilters(arr, f) {
  let r = arr.filter(m => (!f.min || (m.rating || 0) >= f.min) && FKEYS.every(k => fHit(k, m, f[k])));
  if (f.q) r = searchMovies(f.q, r);
  const dir = f.dir === 'asc' ? 1 : -1;
  const val = {
    title: m => m.ftitle, added: m => m.added, year: m => m.year || 0, rating: m => m.rating || 0, mine: m => myRating(m),
    runtime: m => m.runtime || 0, price: m => m.price || 0, value: m => m.value || 0, gain: m => (m.value || 0) - (m.price || 0)
  }[f.sort] || (m => m.ftitle);
  if (!(f.q && f.sort === 'title' && f.dir === 'asc')) r = [...r].sort((a, b) => { const x = val(a), y = val(b); return (x < y ? -1 : x > y ? 1 : a.ftitle.localeCompare(b.ftitle)) * dir; });
  return r;
}

function renderCatalog(scope) {
  const f = fOf(scope);
  const base = list(scope);
  const isWish = scope === 'wish';
  view.innerHTML = `<div class="page wrap cat">
    <div class="page-head"><div><h1 class="page-title">${isWish ? 'Wishlist' : 'Ma collection'}</h1>
      <div class="page-sub">${isWish ? `${plural(base.length, 'film')} convoité${base.length > 1 ? 's' : ''} · ${base.filter(m => m.steel).length} en steelbook` : `${plural(onePer(base).length, 'film')}${nEditions(base)} · ${base.filter(m => m.fmt === '4K').length} en 4K · ${onePer(base).filter(isSeen).length} vus`}</div></div>
      <div class="head-acts">${isWish ? `<button class="btn" id="catShare" aria-label="Liste de cadeaux">${ICON.gift}<span class="lg">Liste de cadeaux</span></button>` : ''}<button class="btn" id="catRandom" aria-label="Un film au hasard">${ICON.dice}<span class="lg">Au hasard</span></button><button class="btn primary" id="catAdd">+ Ajouter</button></div></div>
    <div class="toolbar">
      <div class="field">${ICON.search}<input class="input" id="q" type="search" enterkeyhint="search" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="${matchMedia('(max-width:520px)').matches ? 'Rechercher' : 'Titre, réalisateur, acteur, genre…'}" value="${esc(f.q)}" autocomplete="off"></div>
      <button class="btn" id="fToggle">${ICON.filter} Filtres <span id="fCount"></span></button>
      <select class="select" id="sort" aria-label="Trier par">${Object.entries(SORTS).filter(([k]) => !isWish || !['price', 'value', 'gain', 'mine'].includes(k)).map(([k, v]) => `<option value="${k}"${f.sort === k ? ' selected' : ''}>${v}</option>`).join('')}</select>
      <button class="icon-btn" id="dir" title="Inverser l'ordre" style="border-radius:12px;width:42px;height:42px">${f.dir === 'asc' ? '↑' : '↓'}</button>
      <select class="select" id="group" aria-label="Regrouper">${Object.entries(GROUPS).map(([k, v]) => `<option value="${k}"${f.group === k ? ' selected' : ''}>${v}</option>`).join('')}</select>
      <div class="seg"><button data-v="grid" class="${f.view === 'grid' ? 'on' : ''}" title="Grille" aria-label="Grille">${ICON.grid}</button><button data-v="mini" class="${f.view === 'mini' ? 'on' : ''}" title="Petites affiches" aria-label="Petites affiches">${ICON.mini}</button><button data-v="list" class="${f.view === 'list' ? 'on' : ''}" title="Liste" aria-label="Liste">${ICON.list}</button></div>
    </div>
    <div id="fPanel"></div><div class="active-filters" id="fActive"></div><div id="results"></div></div>`;

  const upd = () => { saveUI(); renderPanel(); renderResults(); };
  const more = new Set(); // familles dépliées (« + 12 autres »)
  const renderPanel = () => {
    const box = $('#fPanel');
    if (!f.open) { box.innerHTML = ''; return; }
    const pool = (f.q ? searchMovies(f.q, base) : base).filter(m => !f.min || (m.rating || 0) >= f.min);
    const facet = k => {
      const F = FACETS[k], n = {};
      // compteur = nombre de films si on ajoute ce choix aux autres filtres
      pool.filter(m => FKEYS.every(o => (o === k && !F.all) || fHit(o, m, f[o]))).forEach(m => fVals(k, m).forEach(v => n[v] = (n[v] || 0) + 1));
      let vals = uniq(base.flatMap(m => fVals(k, m)));
      if (vals.length < 2 && !f[k].length) return '';
      vals.sort(F.order ? (a, b) => F.order.indexOf(a) - F.order.indexOf(b) : F.num ? (a, b) => a - b : (a, b) => f[k].includes(b) - f[k].includes(a) || (n[b] || 0) - (n[a] || 0) || a.localeCompare(b, 'fr'));
      const max = more.has(k) ? 99 : F.max || 99, rest = vals.length - max;
      return `<div class="fgroup${F.wide ? ' wide' : ''}"><div class="fl">${F.t}${F.sub ? ` <span>· ${F.sub}</span>` : ''}</div><div class="chips">${vals.slice(0, max).map(v => { const on = f[k].includes(v); return `<button class="chip${on ? ' on' : ''}" data-f="${k}" data-v="${esc(v)}" aria-pressed="${on}"${!n[v] && !on ? ' disabled' : ''}>${esc(F.lab ? F.lab(v) : v)} <span class="n">${n[v] || 0}</span></button>`; }).join('')}${rest > 0 ? `<button class="chip more" data-more="${k}">+ ${rest} autre${rest > 1 ? 's' : ''}</button>` : ''}</div></div>`;
    };
    box.innerHTML = `<div class="filters">${FKEYS.filter(k => !(isWish && FACETS[k].own)).map(facet).join('')}
      <div class="fgroup"><label class="fl" for="minR">Note minimale : <span style="color:var(--gold)" id="minV">${f.min ? '★ ' + f.min : 'toutes'}</span></label><input type="range" class="range" min="0" max="9" step="0.5" value="${f.min}" id="minR"></div></div>`;
    $$('[data-f]', box).forEach(b => b.onclick = () => { const k = b.dataset.f, v = b.dataset.v; f[k] = f[k].includes(v) ? f[k].filter(x => x !== v) : [...f[k], v]; upd(); });
    $$('[data-more]', box).forEach(b => b.onclick = () => { more.add(b.dataset.more); renderPanel(); });
    const mr = $('#minR');
    mr.style.setProperty('--p', mr.value / 9 * 100 + '%'); mr.oninput = () => { mr.style.setProperty('--p', mr.value / 9 * 100 + '%'); $('#minV').textContent = +mr.value ? '★ ' + mr.value : 'toutes'; }; mr.onchange = () => { f.min = +mr.value; upd(); };
  };
  const renderResults = () => {
    const res = applyFilters(base, f);
    const act = [...FKEYS.flatMap(k => f[k].map(v => [k, v, (FACETS[k].chip || FACETS[k].lab || String)(v)])), ...(f.min ? [['min', '', `★ ≥ ${f.min}`]] : [])];
    $('#fCount').innerHTML = act.length ? `<span class="badge-count">${act.length}</span>` : '';
    $('#fToggle').classList.toggle('on', f.open);
    $('#fToggle').setAttribute('aria-expanded', f.open);
    $('#fActive').innerHTML = `<span class="result-count">${plural(res.length, 'résultat')}</span>` + act.map(([k, v, l]) => `<button class="chip on" data-rm="${k}" data-v="${esc(v)}" aria-label="Retirer ${esc(l)}">${esc(l)} <span class="x">✕</span></button>`).join('') +
      (act.length || f.q ? '<button class="chip" id="fReset">Tout effacer</button>' : '');
    $$('[data-rm]').forEach(b => b.onclick = () => { const k = b.dataset.rm; f[k] = k === 'min' ? 0 : f[k].filter(x => x !== b.dataset.v); upd(); });
    const rr = $('#fReset'); if (rr) rr.onclick = () => { Object.assign(f, { ...DEF_F, sort: f.sort, dir: f.dir, view: f.view, group: f.group, open: f.open }); $('#q').value = ''; upd(); };
    const out = $('#results');
    if (!res.length) { out.innerHTML = `<div class="empty"><div class="big">${ico('film')}</div><h3>Aucun film ne correspond</h3><p>Essaie d'enlever un filtre ou de changer ta recherche.</p></div>`; return; }
    out.innerHTML = f.group ? groupHTML(res, f, scope) : (f.view === 'list' ? tableHTML(res, scope, f) : `<div class="pgrid${f.view === 'mini' ? ' mini-g' : ''}" data-ctx>${res.map(m => pcard(m)).join('')}</div>`) + azHTML(res, f);
    bindAz(out, res);
    $$('th[data-s]', out).forEach(th => th.onclick = () => { const s = th.dataset.s; if (f.sort === s) f.dir = f.dir === 'asc' ? 'desc' : 'asc'; else { f.sort = s; f.dir = s === 'title' ? 'asc' : 'desc'; } $('#sort').value = f.sort; $('#dir').textContent = f.dir === 'asc' ? '↑' : '↓'; upd(); });
  };
  $('#q').addEventListener('input', debounce(e => { f.q = e.target.value; saveUI(); renderPanel(); renderResults(); }, 120));
  $('#fToggle').onclick = () => { f.open = !f.open; upd(); };
  $('#sort').onchange = e => { f.sort = e.target.value; f.dir = ['title'].includes(f.sort) ? 'asc' : 'desc'; $('#dir').textContent = f.dir === 'asc' ? '↑' : '↓'; upd(); };
  $('#dir').onclick = () => { f.dir = f.dir === 'asc' ? 'desc' : 'asc'; $('#dir').textContent = f.dir === 'asc' ? '↑' : '↓'; upd(); };
  $('#group').onchange = e => { f.group = e.target.value; upd(); };
  $$('.seg button', view).forEach(b => b.onclick = () => { f.view = b.dataset.v; $$('.seg button', view).forEach(x => x.classList.toggle('on', x === b)); upd(); });
  $('#catAdd').onclick = () => openEditor(null, isWish ? { wish: true } : {});
  if (isWish) $('#catShare').onclick = openShare;
  $('#catRandom').onclick = () => { const r = applyFilters(base, f); if (r.length) openFilm(r[Math.random() * r.length | 0].key, r.map(m => m.key)); };
  if (!$('#sort').value) { f.sort = 'title'; f.dir = 'asc'; $('#sort').value = 'title'; }
  renderPanel(); renderResults();
}

function groupHTML(res, f, scope) {
  const g = {};
  const keyOf = { director: m => m.directors.length ? m.directors : ['Inconnu'], genre: m => m.genres.length ? m.genres : ['Non classé'], decade: m => [m.decade ? `Années ${m.decade}` : 'Inconnue'], year: m => [String(m.year || 'Inconnue')], country: m => [m.country || 'Inconnu'], fmt: m => [m.fmt || 'Autre'], ed: m => [m.ed || 'Standard'], pub: m => [m.publisher || 'Non précisé'], rar: m => [m.rarity || 'Non précisée'], saga: m => sagasOf(m).length ? sagasOf(m) : ['Hors saga'] }[f.group];
  res.forEach(m => keyOf(m).forEach(k => (g[k] ||= []).push(m)));
  let keys = Object.keys(g);
  if (['decade', 'year'].includes(f.group)) keys.sort((a, b) => b.localeCompare(a));
  else if (['director', 'genre', 'country', 'pub', 'saga'].includes(f.group)) keys.sort((a, b) => (a === 'Hors saga') - (b === 'Hors saga') || g[b].length - g[a].length || a.localeCompare(b, 'fr'));
  else if (f.group === 'rar') keys = [...RARITY].reverse().concat('Non précisée').filter(k => g[k]);
  else keys.sort();
  if (f.group === 'saga') keys.forEach(k => k !== 'Hors saga' && g[k].sort((a, b) => (a.year || 0) - (b.year || 0)));
  return keys.map(k => `<div class="group"><h2 class="group-title">${f.group === 'director' && k !== 'Inconnu' ? `<a href="#/personne/${encodeURIComponent(k)}">${esc(k)}</a>` : f.group === 'saga' && k !== 'Hors saga' ? `<a href="${bhref('sagas', k)}">${esc(k)}</a>` : esc(k)} <small>${g[k].length}</small></h2>
    ${f.view === 'list' ? tableHTML(g[k], scope, f) : `<div class="pgrid${f.view === 'mini' ? ' mini-g' : ''}" data-ctx>${g[k].map(m => pcard(m)).join('')}</div>`}</div>`).join('');
}
function tableHTML(res, scope, f) {
  const own = scope !== 'wish';
  const th = (s, l, cls = '') => `<th data-s="${s}" class="${cls}">${l}${f.sort === s ? (f.dir === 'asc' ? ' ↑' : ' ↓') : ''}</th>`;
  return `<div class="table-wrap"><table class="table"><thead><tr><th></th>${th('title', 'Titre')}${th('year', 'Année')}<th class="hide-sm">Réalisation</th>${th('runtime', 'Durée', 'hide-sm')}<th>Édition</th>${th('rating', 'Note')}${own ? th('mine', 'Ma note', 'hide-sm c') + th('price', 'Prix', 'hide-sm num') + th('value', 'Valeur', 'hide-sm num') + '<th class="c">Vu</th>' : '<th class="hide-sm num">Prix estimé</th>'}</tr></thead>
  <tbody data-ctx>${res.map(m => `<tr data-k="${esc(m.key)}" tabindex="0"><td><div class="thumb">${img(posterSrc(m, SZ.thumb), m.title)}</div></td><td class="t">${esc(m.title)}</td><td>${m.year || ''}</td><td class="hide-sm muted">${esc(m.directors.join(', '))}</td><td class="hide-sm muted">${fmtRt(m.runtime)}</td>
  <td class="ed"><div class="eds">${m.fmt ? `<span class="pill ${m.fmt === '4K' ? 'k4' : 'br'}">${m.fmt}</span>` : ''}${m.steel ? '<span class="pill steel">Steel</span>' : ''}</div></td><td class="rating">${m.rating ? '★ ' + m.rating : ''}</td>
  ${own ? `<td class="hide-sm c" style="color:var(--gold)">${myRating(m) || ''}</td><td class="hide-sm num">${m.price != null ? money(m.price, 2) : ''}</td><td class="hide-sm num">${m.value != null ? money(m.value, 0) : ''}</td><td class="c">${isSeen(m) ? '<span style="color:var(--green)">●</span>' : '<span class="dim">○</span>'}</td>` : `<td class="hide-sm muted num">${(p => (p.est ? '≈ ' : '🎯 ') + money(p.v))(wishPrice(m))}</td>`}</tr>`).join('')}</tbody></table></div>`;
}

/* ==========================================================
   PROCHAINEMENT
   ========================================================== */
function renderUpcoming() {
  const soon = list('soon').sort((a, b) => a.added.localeCompare(b.added));
  const months = {};
  soon.forEach(m => (months[m.added.slice(0, 7)] ||= []).push(m));
  const budget = sum(soon, m => m.price), next = soon[0];
  const eds = m => `${m.fmt ? `<span class="pill ${m.fmt === '4K' ? 'k4' : 'br'}">${m.fmt}</span>` : ''}${m.steel ? '<span class="pill steel">Steelbook</span>' : ''}`;
  const price = m => m.price ? `<span class="pill">${money(m.price, 2)}</span>` : '';
  const month = ([k, arr]) => {
    const [y, mo] = k.split('-'), rest = arr.filter(m => m !== next), cost = sum(arr, m => m.price);
    if (!rest.length) return '';
    const n = rest.length < arr.length ? `${rest.length} autre${rest.length > 1 ? 's' : ''} édition${rest.length > 1 ? 's' : ''}` : plural(arr.length, 'édition');
    return `<div class="tl-month"><h3>${MONTHS[+mo - 1]} ${y} <small>${n}${cost ? ` · ${money(cost, 2)}${rest.length < arr.length ? ' en tout' : ''}` : ''}</small></h3><div class="up-grid">${rest.map(m => { const d = daysUntil(m.added); return `
      <div class="up-card" data-k="${esc(m.key)}" tabindex="0" role="button"><div class="th skel">${img(posterSrc(m, SZ.mid), m.title)}</div><div class="tx">
        <div class="tt">${esc(m.title)}</div><div class="muted">${fmtDate(m.added)}${m.year ? ' · ' + m.year : ''}</div>
        <div class="up-b"><div class="cd">${d} <small>jour${d > 1 ? 's' : ''}</small></div></div>
        <div class="ps">${eds(m)}${price(m)}</div>
      </div></div>`; }).join('')}</div></div>`;
  };
  const d = next ? daysUntil(next.added) : 0;
  view.innerHTML = `<div class="page wrap"><div class="page-head"><div><h1 class="page-title">Prochainement</h1>
    <div class="page-sub">${soon.length ? `${plural(soon.length, 'édition')} en précommande${budget ? ` · ${money(budget, 2)} à prévoir` : ''}` : 'Aucune précommande en cours.'}</div></div></div>
    ${soon.length ? `<div data-ctx><section class="next" data-k="${esc(next.key)}" tabindex="0" role="button">${ambBg(next)}<div class="next-bg">${img(landSrc(next, SZ.hero), '')}</div>
      <div class="th skel">${img(posterSrc(next), next.title)}</div>
      <div class="tx"><div class="kick">${ico('box')} Prochaine sortie</div><div class="big">${d <= 0 ? 'Aujourd’hui' : d === 1 ? 'Demain' : `J-${d}`}</div>
        <h2>${esc(next.title)}</h2><div class="s">${[fmtDate(next.added), next.publisher && esc(next.publisher), next.directors[0] && esc(next.directors[0])].filter(Boolean).join(' · ')}</div>
        <div class="ps">${eds(next)}${price(next)}${next.year ? `<span class="pill">${next.year}</span>` : ''}${next.runtime ? `<span class="pill">${fmtRt(next.runtime)}</span>` : ''}</div></div></section>
      ${soon.length > 1 ? `<div class="timeline">${Object.entries(months).map(month).join('')}</div>` : ''}</div>`
      : `<div class="empty"><div class="big">${ico('cal')}</div><h3>Rien à l'horizon</h3><p>Ajoute un film avec une date d'ajout future : il apparaîtra ici jusqu'à sa sortie.</p></div>`}</div>`;
}

/* ==========================================================
   STEELBOOKS
   ========================================================== */
function renderSteel() {
  const all = S.movies.filter(m => m.steel).sort((a, b) => a.ftitle.localeCompare(b.ftitle));
  const cnt = { all: all.length, owned: all.filter(m => m.owned).length, soon: all.filter(m => m.soon).length, wish: all.filter(m => m.wish).length };
  const fl = S.ui.steel;
  const shown = fl === 'all' ? all : all.filter(m => m.status === fl);
  const groups = new Map();
  shown.forEach(m => { const k = m.alt || (m.fk !== m.key ? m.key : m.poster) || m.key; if (!groups.has(k)) groups.set(k, []); groups.get(k).push(m); });
  const val = sum(all.filter(m => m.owned), m => m.value);
  const lab = { owned: ['green', ico('check') + ' Collection'], soon: ['blue', ico('cal') + ' À venir'], wish: ['purple', ico('gift') + ' Wishlist'] };
  view.innerHTML = `<div class="page wrap">
    <div class="steel-head"><div style="position:relative"><h1 class="page-title">Steelbooks</h1><div class="page-sub">Les boîtiers métal, côté face. ${val ? `Valeur estimée de la vitrine : <b style="color:#dfe6ee">${money(val)}</b>` : ''}</div></div>
      <div class="steel-stats">${[['all', 'Total'], ['owned', 'Possédés'], ['soon', 'À venir'], ['wish', 'Wishlist']].map(([k, l]) => `<button class="steel-stat${fl === k ? ' on' : ''}" data-sf="${k}"><b>${cnt[k]}</b><span>${l}</span></button>`).join('')}</div></div>
    ${groups.size ? `<div class="sgrid" data-ctx>${[...groups.values()].map(g => { const m = g[0]; const [c, l] = lab[m.status]; return `
      <div class="scard" data-k="${esc(m.key)}" tabindex="0" role="button"><div class="in"><div class="pp skel">${img([editionSrc(m.alt), m.alt, tm(m.poster, 'w342'), m.poster, m.land], m.title, m.alt ? 'fit' : '')}</div>
      <div class="bt"><div class="t">${esc(g.map(x => x.title).join(' / '))}</div><span class="pill ${c}" style="align-self:flex-start">${l}</span>
      <div class="m"><span>${m.year || ''}${m.fmt ? ' · ' + m.fmt : ''}</span>${sum(g, x => x.value) ? `<span style="color:var(--green)">${money(sum(g, x => x.value))}</span>` : ''}</div></div></div></div>`; }).join('')}</div>`
      : `<div class="empty"><div class="big">${ico('shield')}</div><h3>Aucun steelbook ici</h3></div>`}</div>`;
  $$('[data-sf]', view).forEach(b => b.onclick = () => { S.ui.steel = b.dataset.sf; saveUI(); renderSteel(); });
}

/* ==========================================================
   STATISTIQUES
   ========================================================== */
function counter(arr, fn) { const c = {}; arr.forEach(m => [].concat(fn(m)).filter(Boolean).forEach(v => c[v] = (c[v] || 0) + 1)); return Object.entries(c).sort((a, b) => b[1] - a[1]); }
function leaders(entries, n = 6) {
  return entries.slice(0, n).map(([k, v], i) => `<div class="leader" data-p="${esc(k)}" tabindex="0" role="button"><span class="r g${i + 1}">${i + 1}</span><div class="av">${avatar(k)}</div><span class="nm">${esc(k)}</span><span class="ct">${v}</span></div>`).join('');
}
function record(label, m, val) { return m ? `<div class="record" data-k="${esc(m.key)}"><div class="th">${img(posterSrc(m, SZ.thumb), m.title)}</div><div style="min-width:0"><div class="k">${label}</div><div class="t">${esc(m.title)}</div><div class="v">${val}</div></div></div>` : ''; }

function goCatalog(patch) {
  const f = fOf('owned');
  Object.assign(f, { ...DEF_F, sort: f.sort, dir: f.dir, view: f.view, open: true }, Object.fromEntries(Object.entries(patch).map(([k, v]) => [k, [String(v)]])));
  saveUI(); closeAll();
  if (location.hash === '#/collection') route(); else location.hash = '#/collection';
}

/* BINGO : voir assets/bingo.js */

/* ==========================================================
   PERSONNE
   ========================================================== */
function renderPerson(name) {
  const every = S.movies.filter(m => m.directors.includes(name) || m.people.includes(name)), inColl = every.filter(m => m.owned);
  // un film en plusieurs éditions ne compte qu'une fois ; une édition possédée passe avant une édition attendue
  const films = onePer(inColl).concat(onePer(every.filter(m => !m.owned && !inColl.some(x => x.fk === m.fk)))).sort((a, b) => (b.year || 0) - (a.year || 0));
  if (!films.length) { view.innerHTML = `<div class="page wrap"><div class="empty"><h3>Aucun film avec ${esc(name)}</h3></div></div>`; return; }
  const dir = films.filter(m => m.directors.includes(name)), act = films.filter(m => m.people.includes(name));
  const owned = films.filter(m => m.owned);
  const rated = films.filter(m => m.rating);
  const collab = counter(films, m => [...m.directors, ...m.people].filter(p => p !== name)).filter(e => e[1] > 1).slice(0, 10);
  const bingoT = REFS.referenceFilmographies?.[name] ? 'directors' : REFS.referenceActors?.[name] ? 'actors' : null;
  const bs = bingoT && bingoState(bingoT, name);
  const roles = [dir.length && `Réalisation de ${plural(dir.length, 'film')}`, act.length && `À l'affiche de ${plural(act.length, 'film')}`].filter(Boolean).join(' · ');
  const sec = (t, arr) => arr.length ? `<div class="section-title">${t} <small>${arr.length}</small></div><div class="pgrid" data-ctx>${arr.map(m => pcard(m)).join('')}</div>` : '';
  view.innerHTML = `<div class="page wrap"><div class="person-head">${ambBg([...films].filter(m => m.land).sort((a, b) => b.owned - a.owned || (b.rating || 0) - (a.rating || 0))[0])}<div class="person-av">${avatar(name)}</div>
    <div style="flex:1;min-width:240px"><h1 class="page-title">${esc(name)}</h1><div class="page-sub">${roles}</div>
      <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:14px"><span class="pill">${owned.length} dans la collection</span><span class="pill green">${owned.filter(isSeen).length} vus</span>${rated.length ? `<span class="pill" style="color:var(--gold)">★ ${(sum(rated, m => m.rating) / rated.length).toFixed(1)} de moyenne</span>` : ''}
      ${bs ? `<a class="pill red" href="#/bingo/${bingoT}/${encodeURIComponent(name)}">${ico('target')} Bingo : ${bs.pct} %</a>` : ''}</div>
      ${collab.length ? `<div style="margin-top:14px;font-size:14px"><span class="dim">Travaille souvent avec :</span> ${collab.map(([p, c]) => `<span class="plink" data-p="${esc(p)}">${esc(p)}</span> <span class="dim">(${c})</span>`).join(', ')}</div>` : ''}
    </div></div>
    ${sec('Dans ma collection', owned)}${sec('Prochainement', films.filter(m => m.soon))}${sec('Dans ma wishlist', films.filter(m => m.wish))}</div>`;
}

/* ==========================================================
   FICHE FILM
   ========================================================== */
let filmOv = null, lastCtx = [];
function openFilm(key, ctx = [], fromHistory = false) {
  const m = S.byKey.get(key); if (!m) return;
  if (filmOv && stack.includes(filmOv)) { lastCtx = filmOv._ctx = ctx.length > 1 ? ctx : filmOv._ctx; fillFilm(filmOv, m); filmOv.scrollTop = 0; return; }
  if (!fromHistory) history.pushState({ film: key, step }, ''); // même adresse : « retour » ferme la fiche
  filmOv = overlay(`<div class="sheet" role="dialog" aria-modal="true"></div>`, () => { filmOv = null; });
  lastCtx = filmOv._ctx = ctx;
  fillFilm(filmOv, m);
  let sx = null, sy = 0;
  filmOv.addEventListener('touchstart', e => { if (e.touches.length === 1 && !e.target.closest('.scroller,.stars,input,textarea')) { sx = e.touches[0].clientX; sy = e.touches[0].clientY; } else sx = null; }, { passive: true });
  filmOv.addEventListener('touchend', e => {
    if (sx == null) return;
    const dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy; sx = null;
    if (Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(dy) * 1.6) navFilm(dx < 0 ? 1 : -1);
  }, { passive: true });
}
function similar(m) {
  const sc = onePer(S.movies.filter(x => x.fk !== m.fk && x.status !== 'wish')).map(x => {
    let s = 0;
    x.directors.forEach(d => m.directors.includes(d) && (s += 4));
    x.genres.forEach(g => m.genres.includes(g) && (s += 1));
    x.people.forEach(p => m.people.includes(p) && (s += 1.2));
    if (x.decade === m.decade) s += .5;
    return [s, x];
  }).filter(x => x[0] >= 3).sort((a, b) => b[0] - a[0]);
  return sc.slice(0, 14).map(x => x[1]);
}
function shopLinks(m) {
  const q = encodeURIComponent(m.ean || `${m.title} ${m.steel ? 'steelbook' : m.fmt === '4K' ? '4K' : 'blu-ray'}`);
  const t = encodeURIComponent(m.title);
  return [['Fnac', `https://www.fnac.com/SearchResult/ResultList.aspx?Search=${q}`, '#e1a500'], ['Amazon', `https://www.amazon.fr/s?k=${q}`, '#ff9900'], ['Vinted', `https://www.vinted.fr/catalog?search_text=${q}`, '#09b1ba'],
  ['Leboncoin', `https://www.leboncoin.fr/recherche?text=${q}`, '#ff6e14'], ['eBay', `https://www.ebay.fr/sch/i.html?_nkw=${q}`, '#3665f3'], ['Zavvi', `https://www.zavvi.com/search?q=${q}`, '#a1a1a1'],
  ['Steelbook Pro', `https://steelbookpro.fr/?s=${t}`, '#c9d2dc'], ['4K Ultra HD', `https://4k-ultra-hd.fr/?s=${t}`, '#ffd76a']];
}
function fillFilm(ov, m) {
  ov._key = m.key;
  ov.firstElementChild.setAttribute('aria-label', m.title);
  if (history.state?.film) history.replaceState({ ...history.state, film: m.key }, '');
  const ctx = ov._ctx || [];
  const pos = ctx.indexOf(m.key), eds = editionsOf(m);
  const sim = similar(m);
  const g = m.value != null && m.price != null ? m.value - m.price : null;
  const statusPill = m.wish ? `<span class="pill purple">${ico('gift')} Wishlist</span>` : m.soon ? `<span class="pill blue">${ico('cal')} Arrive le ${fmtDate(m.added)}</span>` : `<span class="pill green">${ico('check')} Dans ma collection</span>`;
  const specs = [['Format', m.fmt === '4K' ? '4K Ultra HD' : m.fmt], ['Édition', m.ed], ['Rareté', m.rarity], ['Éditeur', m.publisher ? `<span class="plink" data-pub="${esc(m.publisher)}">${esc(m.publisher)}</span>` : ''], ['Master', m.res], ['HDR', m.specs.hdr], ['Audio VO', m.specs.audio], ['Débit', m.specs.bitrate], ['Disque', m.specs.diskType], ['Image', m.specs.aspectRatio], ['EAN', m.ean],
  [m.soon ? 'Arrivée' : 'Ajouté le', fmtDate(m.added)], ["Prix d'achat", m.price != null ? (m.price === 0 ? 'Offert' : money(m.price, 2)) : ''], ['Valeur estimée', m.value != null ? money(m.value, 2) : ''],
  ['Plus-value', g != null && m.price ? `<span class="${g >= 0 ? 'up' : 'down'}">${g >= 0 ? '+' : ''}${money(g, 2)}</span>` : '']].filter(x => x[1]);
  const mine = myRating(m);
  ov.querySelector('.sheet').innerHTML = `
    ${ambBg(m)}<div class="m-hero">${img(landSrc(m, SZ.hero), m.title)}</div>
    <div class="m-top"><div style="display:flex;gap:8px">${ctx.length > 1 ? `<button class="icon-btn" id="mPrev" ${pos <= 0 ? 'disabled style="opacity:.3"' : ''} title="Précédent (←)">${ICON.l}</button><button class="icon-btn" id="mNext" ${pos >= ctx.length - 1 ? 'disabled style="opacity:.3"' : ''} title="Suivant (→)">${ICON.r}</button><span class="pill" style="align-self:center;background:rgba(0,0,0,.55)">${pos + 1} / ${ctx.length}</span>` : ''}</div>
      <button class="icon-btn" id="mClose" title="Fermer (Échap)">${ICON.x}</button></div>
    <div class="m-body">
      <div class="m-poster"><div class="pp skel" id="mPoster">${img(posterSrc(m), m.title)}</div>${m.alt && m.poster ? `<div class="flip-btn"><button class="icon-btn" id="mFlip" title="Voir l'édition / l'affiche">${ICON.flip}</button></div>` : ''}</div>
      <div class="m-info">
        <h2 class="m-title">${esc(m.title)}</h2>
        <div class="m-meta">${[m.year, fmtRt(m.runtime), m.rating && `★ ${m.rating}`, esc(m.country)].map((x, i) => x ? `<span${i === 2 ? ' class="rating"' : ''}>${x}</span>` : '').join('')}</div>
        <div class="m-pills">${statusPill}${m.fmt ? `<span class="pill ${m.fmt === '4K' ? 'k4' : 'br'}">${m.fmt === '4K' ? '4K UHD' : 'Blu-ray'}</span>` : ''}${m.steel ? '<span class="pill steel">Steelbook</span>' : ''}${m.imax ? '<span class="pill">IMAX</span>' : ''}${m.publisher ? `<span class="pill" role="button" tabindex="0" data-pub="${esc(m.publisher)}" title="Voir tous les films de cet éditeur" style="cursor:pointer">${esc(m.publisher)}</span>` : ''}${rarPick(m)}</div>
        ${m.wish && typeof wishSheetHTML === 'function' ? wishSheetHTML(m) : ''}
        <div class="m-actions">
          ${m.wish ? '' : `<button class="btn sm${isSeen(m) ? ' on' : ''}" id="mSeen">${ICON.eye} ${isSeen(m) ? 'Vu' : 'Marquer comme vu'}</button>`}
          ${m.wish ? `<button class="btn sm primary" id="mBought">${ICON.cart} Je l'ai acheté</button>` : ''}
          <button class="btn sm" id="mEdit">${ICON.edit} Modifier</button>
          ${m.wish ? '' : `<span class="stars" id="mStars" role="group" aria-label="Ma note" title="Ma note">${Array.from({ length: 10 }, (_, i) => `<button data-v="${i + 1}" class="${i < mine ? 'on' : ''}" aria-label="${i + 1}/10">${ICON.star}</button>`).join('')}<span class="val">${mine ? mine + '/10' : ''}</span></span>`}
        </div>
        <div class="m-eds" id="mEds">${eds.length > 1 ? `<span class="lbl">Mes éditions</span>${eds.map(x => `<button class="chip${x === m ? ' on' : ''}" data-ed="${esc(x.key)}"${x === m ? ' aria-current="true"' : ''}>${esc(edName(x))} <span class="n">${x.wish ? 'wishlist' : x.soon ? fmtDate(x.added) : 'possédé'}</span></button>`).join('')}` : ''}<button class="chip add" id="mAddEd">+ Autre édition</button></div>
      </div>
      <div class="m-rest">
        <div class="tabs"><button class="on" data-t="a">Résumé</button><button data-t="b">Édition & technique</button><button data-t="c">Trouver / acheter</button></div>
        <div data-p-t="a"><p class="overview">${esc(m.overview) || '<span class="dim">Pas de synopsis.</span>'}</p>
          <div class="credits">
            ${m.directors.length ? `<div><span class="lbl">Réalisation</span>${m.directors.map(d => `<span class="plink" data-p="${esc(d)}">${esc(d)}</span>`).join(', ')}</div>` : ''}
            ${m.people.length ? `<div><span class="lbl">Avec</span>${m.people.map(d => `<span class="plink" data-p="${esc(d)}">${esc(d)}</span>`).join(', ')}</div>` : ''}
            ${m.genres.length ? `<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:6px">${m.genres.map(x => `<button class="chip" data-genre="${esc(x)}">${esc(x)}</button>`).join('')}</div>` : ''}
            ${m.cats.length ? `<div style="font-size:13px" class="muted">Catégories : ${esc(m.cats.join(' · '))}</div>` : ''}
            ${typeof bingoForFilm === 'function' ? bingoForFilm(m) : ''}
          </div></div>
        <div data-p-t="b" class="hidden"><div class="spec-grid">${specs.map(([k, v]) => `<div class="spec"><div class="k">${k}</div><div class="v">${String(v).startsWith('<span') ? v : esc(v)}</div></div>`).join('')}</div></div>
        <div data-p-t="c" class="hidden"><div class="shops">${shopLinks(m).map(([n, u, c]) => `<a class="shop" href="${u}" target="_blank" rel="noopener" style="color:${c}">${n}${ICON.ext}</a>`).join('')}</div>
          <div class="dim" style="font-size:12px;margin-top:10px">Recherche par ${m.ean ? 'EAN ' + esc(m.ean) : 'titre' + (m.steel ? ' + « steelbook »' : '')}.${m.id && /^tt\d+/.test(m.id) ? ` · <a class="plink" href="https://www.imdb.com/title/${esc(m.id)}/" target="_blank" rel="noopener">Fiche IMDb ↗</a>` : ''}</div></div>
      </div>
    </div>
    ${sim.length ? `<div class="m-similar"><div class="section-title" style="margin-top:0">Dans la même veine</div><div class="scroller no-sb" data-ctx>${sim.map(x => pcard(x).replace('class="pcard"', 'class="pcard slim"')).join('')}</div></div>` : ''}`;

  const q = s => ov.querySelector(s);
  q('#mClose').onclick = () => closeOverlay(ov);
  q('#mPrev') && (q('#mPrev').onclick = () => navFilm(-1));
  q('#mNext') && (q('#mNext').onclick = () => navFilm(1));
  $$('.tabs button', ov).forEach(b => b.onclick = () => { $$('.tabs button', ov).forEach(x => x.classList.toggle('on', x === b)); $$('[data-p-t]', ov).forEach(p => p.classList.toggle('hidden', p.dataset.pT !== b.dataset.t)); });
  $$('[data-genre]', ov).forEach(b => b.onclick = () => goCatalog({ genre: b.dataset.genre }));
  $$('[data-pub]', ov).forEach(b => b.onclick = () => goCatalog({ pub: b.dataset.pub }));
  let alt = false;
  q('#mFlip') && (q('#mFlip').onclick = () => { alt = !alt; const pp = q('#mPoster'); pp.style.transition = 'transform .25s'; pp.style.transform = 'rotateY(90deg)'; setTimeout(() => { pp.innerHTML = img(alt ? [editionSrc(m.alt), m.alt] : posterSrc(m), m.title, alt ? 'fit' : ''); pp.style.transform = ''; }, 200); });
  q('#mSeen') && (q('#mSeen').onclick = () => { if (isSeen(m)) delete S.user.seen[m.fk]; else S.user.seen[m.fk] = 1; saveUser(); fillFilm(ov, m); refreshBehind(); toast(isSeen(m) ? `« ${m.title} » marqué comme vu` : 'Retiré des films vus'); });
  const stars = q('#mStars');
  if (stars) {
    const val = stars.querySelector('.val');
    const paint = v => { $$('button', stars).forEach((b, i) => b.classList.toggle('on', i < v)); val.textContent = v ? v + '/10' : ''; };
    const rate = v => { if (v) S.user.ratings[m.fk] = v; else delete S.user.ratings[m.fk]; saveUser(); paint(v); };
    $$('button', stars).forEach(b => {
      b.onmouseenter = () => paint(+b.dataset.v);
      b.onclick = () => { const v = +b.dataset.v; rate(myRating(m) === v ? 0 : v); };
    });
    stars.onmouseleave = () => paint(myRating(m));
    // Au doigt : glisser sur la rangée choisit la note, relâcher l'enregistre
    let x0 = null, slide = 0;
    const at = x => { const a = stars.querySelector('button').getBoundingClientRect(), z = $$('button', stars)[9].getBoundingClientRect(); return Math.min(10, Math.max(1, Math.ceil((x - a.left) / (z.right - a.left) * 10))); };
    stars.addEventListener('touchstart', e => { x0 = e.touches.length === 1 && e.target.closest('button') ? e.touches[0].clientX : null; slide = 0; }, { passive: true });
    stars.addEventListener('touchmove', e => { if (x0 == null) return; const x = e.touches[0].clientX; if (slide || Math.abs(x - x0) > 8) paint(slide = at(x)); }, { passive: true });
    stars.addEventListener('touchend', e => { if (slide) { e.preventDefault(); rate(slide); } x0 = null; slide = 0; });
    stars.addEventListener('touchcancel', () => { x0 = null; slide = 0; paint(myRating(m)); });
    // Petit écran : la rangée prend toute la largeur, sous l'affiche
    if (matchMedia('(max-width:700px)').matches) q('.m-info').after(stars);
  }
  q('#mRar').onchange = e => { const x = setRarity(m, e.target.value); fillFilm(ov, x); refreshBehind(); toast(x.rarity ? `Rareté : ${x.rarity}` : 'Rareté retirée'); q('#mRar').focus({ preventScroll: true }); };
  q('#mEdit').onclick = () => openEditor(m);
  if (matchMedia('(max-width:700px)').matches) (stars || q('.m-info')).after(q('#mEds'));
  q('#mAddEd').onclick = () => openEditor(null, { edition: m, wish: false, prefill: editionBase(m) });
  $$('[data-ed]', ov).forEach(b => b.onclick = () => {
    const x = S.byKey.get(b.dataset.ed); if (!x || x === m) return;
    if (!ctx.includes(x.key)) lastCtx = ov._ctx = ctx.map(k => k === m.key ? x.key : k); // garde la place dans la liste
    fillFilm(ov, x);
  });
  q('#mBought') && (q('#mBought').onclick = () => openEditor(m, { bought: true }));
  if (m.wish && typeof bindWishSheet === 'function') bindWishSheet(ov, m);
  initRows(ov);
}
function navFilm(d) {
  if (!filmOv) return;
  const ctx = filmOv._ctx || [];
  const i = ctx.indexOf(filmOv._key) + d;
  if (i >= 0 && i < ctx.length) { fillFilm(filmOv, S.byKey.get(ctx[i])); filmOv.scrollTop = 0; }
}
function refreshBehind() { updateCounts(); const y = window.scrollY; route(); window.scrollTo(0, y); }

/* ==========================================================
   ÉDITEUR (ajout / modification)
   ========================================================== */
/* Ce qui appartient au film, sans ce qui est propre à une édition (prix, code-barres, photo du boîtier, technique…) */
function editionBase(m) {
  const { copy, price, marketValue, ean, publisher, editeur, 'éditeur': ed2, altPoster, technicalSpecs, tags, added, rarity, ...film } = m.raw;
  return film;
}
/* Le même film est-il déjà enregistré ? Même identifiant, ou même titre et même année à un an près */
function sameFilm(title, year, id, except) {
  const k = tkey(title), imdb = /^tt\d+$/;
  return S.movies.filter(x => x !== except && (id && x.id === id || k && tkey(x.title) === k && (!year || !x.year || Math.abs(x.year - year) <= 1) && !(imdb.test(id) && imdb.test(x.id) && x.id !== id)));
}
function openEditor(m, opt = {}) {
  const r = m ? m.raw : (opt.prefill || {});
  const sp = r.technicalSpecs || {};
  const wish = opt.bought ? false : m ? m.wish : !!opt.wish;
  const tl = m ? m.tl : ['4k', 'steelbook'];
  const otherTags = (r.tags || []).filter(t => !['4k', 'blu-ray', 'bluray', 'steelbook', 'amaray', 'imax', 'wishlist'].includes(fold(t)));
  const cats = (r.categories || []).filter(c => fold(c) !== 'wishlist');
  const allCats = uniq(S.movies.flatMap(x => x.cats)).sort((a, b) => a.localeCompare(b, 'fr'));
  const v = x => esc(x ?? '');
  const ov = overlay(`<div class="editor">
    <div class="editor-h"><h2>${m ? (opt.bought ? '🎉 Bienvenue dans la collection' : 'Modifier « ' + esc(m.title) + ' »') : opt.edition ? 'Autre édition de « ' + esc(opt.edition.title) + ' »' : 'Ajouter un film'}</h2><button class="icon-btn" data-close>${ICON.x}</button></div>
    <form class="editor-b form-grid" id="edForm" autocomplete="off">
      <div class="c6 autofill" id="edAuto"></div>
      <div class="c3"><label>Titre *</label><input class="input" name="title" required value="${v(r.title)}"><div class="dupe" id="edDupe"></div></div>
      <div class="c1"><label>Année</label><input class="input" name="year" type="number" value="${v(r.year)}"></div>
      <div class="c1"><label>Durée (min)</label><input class="input" name="runtime" type="number" value="${v(r.runtime)}"></div>
      <div class="c1"><label>Note /10</label><input class="input" name="rating" type="number" step="0.1" min="0" max="10" value="${v(r.rating)}"></div>
      <div class="c2"><label>Statut</label><select class="select" name="status"><option value="owned"${!wish ? ' selected' : ''}>Collection (ou précommande)</option><option value="wish"${wish ? ' selected' : ''}>Wishlist</option></select></div>
      <div class="c2"><label>Date d'ajout / d'arrivée</label><input class="input" name="added" type="date" value="${v(opt.bought ? TODAY : normDate(r.added) || TODAY)}">${m ? '' : '<div class="hint">Pas encore reçu ? Mets sa date de sortie : il ira dans Prochainement.</div>'}</div>
      <div class="c2"><label>Pays</label><input class="input" name="country" list="dlCountry" value="${v(r.country)}"></div>
      <div class="c2"><label>Format</label><select class="select" name="fmt"><option value="4K"${tl.includes('4k') ? ' selected' : ''}>4K UHD</option><option value="blu-ray"${tl.some(t => t.includes('blu')) ? ' selected' : ''}>Blu-ray</option><option value=""${!tl.includes('4k') && !tl.some(t => t.includes('blu')) ? ' selected' : ''}>Non précisé</option></select></div>
      <div class="c2"><label>Édition</label><select class="select" name="ed"><option value="steelbook"${tl.some(t => t.includes('steel')) ? ' selected' : ''}>Steelbook</option><option value="amaray"${tl.includes('amaray') ? ' selected' : ''}>Amaray</option><option value=""${!tl.some(t => t.includes('steel')) && !tl.includes('amaray') ? ' selected' : ''}>Autre / non précisé</option></select></div>
      <div class="c2"><label>Éditeur du Blu-ray</label><input class="input" name="publisher" list="dlPub" placeholder="Carlotta, Studiocanal…" value="${v(r.publisher || r.editeur || r['éditeur'])}"></div>
      <div class="c2"><label>Autres tags</label><input class="input" name="otags" placeholder="IMAX, Collector…" value="${v([...(tl.includes('imax') ? ['IMAX'] : []), ...otherTags].join(', '))}"></div>
      <div class="c2"><label>Prix d'achat (€)</label><input class="input" name="price" type="number" step="0.01" value="${v(r.price)}" ${opt.bought ? 'autofocus' : ''}></div>
      <div class="c2"><label>Valeur estimée (€)</label><input class="input" name="marketValue" type="number" step="0.01" value="${v(r.marketValue)}"></div>
      <div class="c2"><label>Rareté de l'édition</label><select class="select" name="rarity"><option value="">Non précisée</option>${RARITY.map(x => `<option${x === r.rarity ? ' selected' : ''}>${x}</option>`).join('')}</select></div>
      <div class="c2"><label>EAN (code-barres)</label><input class="input" name="ean" value="${v(r.ean)}"></div>
      <div class="c2"><label>Identifiant IMDb</label><input class="input" name="id" placeholder="tt1234567" value="${v(r.id)}"></div>
      <div class="c6"><label>Synopsis</label><textarea class="input" name="overview" rows="3">${v(r.overview)}</textarea></div>
      <div class="c3"><label>Réalisateur(s) — séparés par des virgules</label><input class="input" name="directors" value="${v((r.directors || []).join(', '))}"></div>
      <div class="c3"><label>Genres</label><input class="input" name="genres" value="${v((r.genres || []).join(', '))}"></div>
      <div class="c6"><label>Casting</label><input class="input" name="people" value="${v((r.people || []).join(', '))}"></div>
      <div class="c6"><label>Catégories (rangées de l'accueil)</label><div class="chips" id="edCats">${allCats.map(c => `<button type="button" class="chip${cats.includes(c) ? ' on' : ''}" data-c="${esc(c)}">${esc(c)}</button>`).join('')}<input class="input" name="newcat" placeholder="+ nouvelle" style="width:150px;height:30px;border-radius:999px"></div></div>
      <div class="form-sec">Affiches</div>
      <div class="c2"><label>Affiche (portrait)</label><input class="input" name="poster" value="${v(r.poster)}"></div>
      <div class="c2"><label>Image paysage (bannière)</label><input class="input" name="netflixPoster" value="${v(r.netflixPoster)}"></div>
      <div class="c2"><label>Photo de l'édition</label><input class="input" name="altPoster" value="${v(r.altPoster)}"></div>
      <div class="previews"><div style="width:90px;aspect-ratio:2/3" id="pv1"></div><div style="width:200px;aspect-ratio:16/9" id="pv2"></div><div style="width:90px;aspect-ratio:3/4" id="pv3"></div></div>
      <div class="form-sec">Technique</div>
      <div class="c2"><label>Master</label><input class="input" name="resolution" list="dlRes" value="${v(sp.resolution)}"></div>
      <div class="c2"><label>HDR</label><input class="input" name="hdr" list="dlHdr" value="${v(sp.hdr)}"></div>
      <div class="c2"><label>Audio VO</label><input class="input" name="audio" list="dlAudio" value="${v(sp.audio)}"></div>
      <div class="c2"><label>Débit</label><input class="input" name="bitrate" placeholder="60 Mbps" value="${v(sp.bitrate)}"></div>
      <div class="c2"><label>Disque</label><input class="input" name="diskType" placeholder="BD-100" value="${v(sp.diskType)}"></div>
      <div class="c2"><label>Format image</label><input class="input" name="aspectRatio" placeholder="2.39:1" value="${v(sp.aspectRatio)}"></div>
      <datalist id="dlCountry">${uniq(S.movies.map(x => x.country).filter(Boolean)).map(c => `<option>${esc(c)}</option>`).join('')}</datalist>
      <datalist id="dlPub">${uniq(S.movies.map(x => x.publisher).filter(Boolean)).sort((a, b) => a.localeCompare(b, 'fr')).map(c => `<option>${esc(c)}</option>`).join('')}</datalist>
      <datalist id="dlRes"><option>4K</option><option>2K</option><option>1080p</option></datalist>
      <datalist id="dlHdr"><option>Dolby Vision</option><option>HDR10</option><option>HDR10+</option></datalist>
      <datalist id="dlAudio"><option>Dolby Atmos</option><option>DTS:X</option><option>DTS-HD MA 5.1</option><option>DTS-HD MA 7.1</option><option>Dolby TrueHD 5.1</option></datalist>
    </form>
    <div class="editor-f">${m ? `<button class="btn danger" id="edDel" style="margin-right:auto">${ICON.trash} Supprimer</button>` : ''}<button class="btn" id="edCopy">Copier le JSON</button><button class="btn" data-close>Annuler</button><button class="btn primary" id="edSave">Enregistrer</button></div>
  </div>`);
  const form = $('#edForm', ov);
  $$('[data-close]', ov).forEach(b => b.onclick = () => closeOverlay(ov));
  $$('#edCats .chip', ov).forEach(b => b.onclick = () => b.classList.toggle('on'));
  const pv = () => { [['poster', 'pv1'], ['netflixPoster', 'pv2'], ['altPoster', 'pv3']].forEach(([n, id]) => { const u = form.elements[n].value.trim(); $('#' + id, ov).innerHTML = u ? img([u], '?') : ''; }); };
  ['poster', 'netflixPoster', 'altPoster'].forEach(n => form.elements[n].addEventListener('change', pv)); pv();
  if (opt.bought) setTimeout(() => form.elements.price.focus(), 300);
  const dupe = () => {
    const d = sameFilm(form.elements.title.value, +form.elements.year.value || 0, form.elements.id.value.trim(), m).filter(x => !m || x.fk !== m.fk);
    const where = { owned: 'dans ta collection', soon: 'en précommande', wish: 'dans ta wishlist' };
    $('#edDupe', ov).textContent = d.length ? `${m ? '⚠️ ' : ''}Déjà ${d.map(x => `${where[x.status]} en ${edName(x)}`).join(', ')}.${m ? '' : ' Il sera enregistré comme une autre édition du même film.'}` : '';
  };
  ['title', 'year', 'id'].forEach(n => form.elements[n].addEventListener('input', debounce(dupe, 200)));
  bindAutofill($('#edAuto', ov), form, { isNew: !m && !opt.edition, refresh: () => { pv(); dupe(); } });
  nameFields(ov);
  dupe();

  const collect = () => {
    const F = form.elements, val = n => F[n].value.trim(), num = n => val(n) === '' ? undefined : Number(val(n));
    const list = n => val(n).split(',').map(s => s.trim()).filter(Boolean);
    if (!val('title')) { F.title.focus(); toast('Le titre est obligatoire'); return null; }
    const isW = val('status') === 'wish';
    const tags = [val('fmt'), val('ed'), ...list('otags')].filter(Boolean);
    const on = $$('#edCats .chip.on', ov).map(b => b.dataset.c);
    let cats2 = [...cats.filter(c => on.includes(c)), ...on.filter(c => !cats.includes(c))]; // ordre d'origine conservé
    if (val('newcat')) cats2.push(...list('newcat'));
    if (isW) cats2 = ['wishlist', ...cats2];
    const specs = cleanRaw({ resolution: val('resolution'), hdr: val('hdr'), audio: val('audio'), bitrate: val('bitrate'), diskType: val('diskType'), aspectRatio: val('aspectRatio') });
    const base = { ...r };
    delete base.technicalSpecs; delete base.editeur; delete base['éditeur'];
    const id = val('id') || r.id || (slug(val('title')) + (val('year') ? '-' + val('year') : ''));
    return cleanRaw({
      ...base, id, title: cleanTitle(val('title')), year: num('year'), price: isW ? undefined : num('price'), marketValue: isW ? undefined : num('marketValue'), ean: val('ean'),
      genres: list('genres'), people: list('people'), directors: list('directors'), runtime: num('runtime'), rating: num('rating'), overview: val('overview'),
      poster: val('poster'), netflixPoster: val('netflixPoster'), altPoster: val('altPoster'), categories: uniq(cats2), technicalSpecs: specs, tags: uniq(tags), country: val('country'), publisher: val('publisher'), rarity: val('rarity'), added: val('added') || TODAY,
    });
  };
  $('#edCopy', ov).onclick = () => { const o = collect(); if (!o) return; navigator.clipboard?.writeText(JSON.stringify(o, null, 2) + ',').then(() => toast('JSON copié'), () => toast('Copie impossible')); };
  $('#edSave', ov).onclick = () => {
    const o = collect(); if (!o) return;
    if (!m) { // déjà enregistré : c'est une autre édition du même film
      const twin = opt.edition || sameFilm(o.title, o.year, form.elements.id.value.trim())[0];
      if (twin?.id) { o.id = twin.id; o.copy = Math.max(...S.movies.filter(x => x.id === twin.id).map(x => x.raw.copy || 1)) + 1; }
    }
    derive(o, m?.raw); touch(m?.raw); touch(o);
    if (m) S.raw[m.i] = o; else S.raw.push(o);
    build(); persist();
    const key = S.movies[m ? m.i : S.movies.length - 1].key;
    closeOverlay(ov);
    refreshBehind();
    toast((m ? 'Modifications enregistrées' : o.copy > 1 ? `Nouvelle édition de « ${o.title} » ajoutée` : `« ${o.title} » ajouté`) + (S.canSave ? '' : ' dans ce navigateur seulement, pas dans movies.json'));
    openFilm(key, filmOv ? (filmOv._ctx || []).map(k => k === (m || opt.edition)?.key ? key : k) : [key]);
  };
  const del = $('#edDel', ov);
  if (del) del.onclick = () => {
    if (!confirm(editionsOf(m).length > 1 ? `Supprimer seulement l'édition ${edName(m)} de « ${m.title} » ?` : `Supprimer « ${m.title} » de la collection ?`)) return;
    touch(m.raw); S.raw.splice(m.i, 1); if (editionsOf(m).length < 2) { delete S.user.seen[m.fk]; delete S.user.ratings[m.fk]; } saveUser();
    build(); persist(); closeOverlay(ov); if (filmOv) closeOverlay(filmOv); refreshBehind(); toast('Film supprimé');
  };
}

/* ==========================================================
   RECHERCHE GLOBALE (Ctrl+K)
   ========================================================== */
const PAGES = [['Accueil', '#/'], ['Ma collection', '#/collection'], ['Wishlist', '#/wishlist'], ['Prochainement', '#/prochainement'], ['Steelbooks', '#/steelbooks'], ['Statistiques', '#/stats'], ['Bingo', '#/bingo'], ['Inventaire', '#/inventaire'], ['Données & réglages', '#/reglages']];
function openPalette() {
  if ($('.palette')) return;
  const ov = overlay(`<div class="palette"><div class="palette-in">${ICON.search}<input id="palQ" type="search" enterkeyhint="search" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="Film, réalisateur, acteur, page…" autocomplete="off"><span class="kbd">Échap</span><button class="pal-cancel" type="button">Annuler</button></div><div class="pal-list" id="palList"></div>
    <div class="pal-foot"><span>↑↓ naviguer</span><span>↵ ouvrir</span><span>Ctrl+K pour revenir ici</span></div></div>`);
  const inp = $('#palQ', ov), box = $('#palList', ov);
  $('.pal-cancel', ov).onclick = () => closeOverlay(ov);
  let items = [], sel = 0;
  const people = {};
  S.movies.forEach(m => [...m.directors, ...m.people].forEach(p => people[p] = (people[p] || 0) + 1));
  const hl = (t, q) => { if (!q) return esc(t); const i = fold(t).indexOf(fold(q)); return i < 0 ? esc(t) : esc(t.slice(0, i)) + '<mark>' + esc(t.slice(i, i + q.length)) + '</mark>' + esc(t.slice(i + q.length)); };
  const stPill = { owned: `<span class="pill green">${ico('check')} Tu l'as</span>`, soon: `<span class="pill blue">${ico('cal')} Précommandé</span>`, wish: `<span class="pill purple">${ico('gift')} Wishlist</span>` };
  const go = fn => items.push(() => { closeOverlay(ov); fn(); }) - 1;
  const render = () => {
    const q = inp.value.trim();
    const films = q ? searchMovies(q, S.movies).slice(0, 8) : [...list('owned')].sort((a, b) => b.added.localeCompare(a.added)).slice(0, 5);
    const ppl = q ? Object.entries(people).filter(([p]) => fold(p).includes(fold(q))).sort((a, b) => b[1] - a[1]).slice(0, 5) : [];
    const pages = PAGES.filter(([t]) => !q || fold(t).includes(fold(q)));
    items = [];
    let h = '';
    if (films.length) { h += `<div class="pal-sec">${q ? 'Films' : 'Ajouts récents'}</div>`; films.forEach(m => { items.push(() => { closeOverlay(ov); openFilm(m.key, [m.key]); }); h += `<div class="pal-item" data-i="${items.length - 1}"><div class="th">${img(posterSrc(m, SZ.thumb), '')}</div><div class="tx"><div class="tt">${hl(m.title, q)}</div><div class="ts">${[m.year, m.directors[0], m.fmt, m.steel && 'Steelbook'].filter(Boolean).join(' · ')}</div></div>${stPill[m.status]}</div>`; }); }
    if (q.length > 2) h += newFilmHTML(q, films);
    if (ppl.length) { h += '<div class="pal-sec">Personnes</div>'; ppl.forEach(([p, c]) => { items.push(() => { closeOverlay(ov); location.hash = '#/personne/' + encodeURIComponent(p); }); h += `<div class="pal-item" data-i="${items.length - 1}"><div class="av">${avatar(p)}</div><div class="tx"><div class="tt">${hl(p, q)}</div><div class="ts">${plural(c, 'film')}</div></div></div>`; }); }
    const chal = q && typeof bingoSearch === 'function' ? bingoSearch(q) : [];
    if (chal.length) { h += '<div class="pal-sec">Défis Bingo</div>'; chal.forEach(s => { items.push(() => { closeOverlay(ov); location.hash = bhref(s.type, s.name); }); h += `<div class="pal-item" data-i="${items.length - 1}"><div class="av${s.type === 'sagas' ? ' sq' : ''}">${bingoAvatar(s.type, s.name, s)}</div><div class="tx"><div class="tt">${hl(s.name, q)}</div><div class="ts">${BINGO[s.type].ic} ${BINGO[s.type].one} · ${s.owned} / ${s.total} films · ${s.pct} %</div></div></div>`; }); }
    if (pages.length) { h += '<div class="pal-sec">Pages</div>'; pages.forEach(([t, u]) => { items.push(() => { closeOverlay(ov); location.hash = u; }); h += `<div class="pal-item" data-i="${items.length - 1}"><div class="tx"><div class="tt">${hl(t, q)}</div></div></div>`; }); }
    if (!items.length) h = '<div class="empty" style="padding:40px">Aucun résultat</div>';
    box.innerHTML = h; sel = 0; paint();
  };
  // Titre absent de la base : on le dit clairement (pratique en magasin) et on propose de l'ajouter
  const newFilmHTML = (q, films) => {
    const k = tkey(q), miss = bingoMissing(q).slice(0, 4);
    if (films.some(m => tkey(m.title) === k)) return '';
    const row = (i, ic, t, s) => `<div class="pal-item" data-i="${i}"><div class="av ic">${ic}</div><div class="tx"><div class="tt">${t}</div><div class="ts">${s}</div></div></div>`;
    let h = '';
    if (miss.length) h += '<div class="pal-sec">Il te manque</div>' + miss.map(x => row(go(() => bWish(x.title, x.ids)), ico('film'), hl(x.title, q), `Bingo ${esc(x.names.join(', '))} · ajouter à la wishlist`)).join('');
    if (!films.length && !miss.length) h += `<div class="pal-sec">« ${esc(q)} » n'est pas dans ta base</div>` + row(go(() => openEditor(null, { wish: true, prefill: { title: q } })), ico('gift'), 'Ajouter à ma wishlist', 'les infos du film se remplissent toutes seules') + row(go(() => openEditor(null, { prefill: { title: q } })), '💿', 'Ajouter à ma collection', 'je viens de l\'acheter');
    return h;
  };
  const paint = () => $$('.pal-item', box).forEach(el => el.classList.toggle('sel', +el.dataset.i === sel)) || $(`.pal-item[data-i="${sel}"]`, box)?.scrollIntoView({ block: 'nearest' });
  inp.addEventListener('input', debounce(render, 60));
  inp.addEventListener('keydown', e => {
    if (e.key === 'ArrowDown') { sel = Math.min(items.length - 1, sel + 1); paint(); e.preventDefault(); }
    else if (e.key === 'ArrowUp') { sel = Math.max(0, sel - 1); paint(); e.preventDefault(); }
    else if (e.key === 'Enter') { items[sel]?.(); e.preventDefault(); }
  });
  box.addEventListener('mousemove', e => { const it = e.target.closest('.pal-item'); if (it && +it.dataset.i !== sel) { sel = +it.dataset.i; paint(); } });
  box.addEventListener('click', e => { const it = e.target.closest('.pal-item'); if (it) items[+it.dataset.i](); });
  render(); setTimeout(() => inp.focus(), 30);
}

/* ==========================================================
   RÉGLAGES & QUALITÉ DES DONNÉES
   ========================================================== */
function issues() {
  const out = [];
  const add = (ic, t, films, hint) => films.length && out.push({ ic, t, films, hint });
  const ids = {}; S.movies.forEach(m => m.id && m.fk === m.key && (ids[m.id] ||= []).push(m));
  Object.entries(ids).filter(([, a]) => a.length > 1).forEach(([id, a]) => add('🆔', `Identifiant en double : ${id}`, a, 'Chaque film doit avoir son propre ID (IMDb). Le site les distingue, mais corrige-les à la source.'));
  const titles = {}; onePer(S.movies).forEach(m => (titles[tkey(m.title) + m.year] ||= []).push(m));
  Object.values(titles).filter(a => a.length > 1).forEach(a => add('👯', `Film présent plusieurs fois : ${a[0].title}`, a));
  add('🖼️', 'Sans affiche', S.movies.filter(m => !m.poster));
  add('📅', 'Date d\'ajout mal formée (ex. « 2026-6-10 »)', S.movies.filter(m => m.raw.added && m.raw.added !== m.added), 'Corrigée automatiquement à l\'affichage ; un export la remet au bon format.');
  add('🏷️', 'Possédés sans prix d\'achat', list('owned').filter(m => m.price == null));
  add('⚙️', 'Possédés sans infos techniques', list('owned').filter(m => !Object.keys(m.specs).length));
  add('🗂️', 'Possédés sans catégorie (absents des rangées de l\'accueil)', list('owned').filter(m => !m.cats.length));
  add('💿', 'Sans format (4K / Blu-ray)', S.movies.filter(m => !m.fmt));
  add('🔢', 'Année suspecte', S.movies.filter(m => !m.year || m.year < 1890 || m.year > nowD.getFullYear() + 2 || (m.added && m.year > +m.added.slice(0, 4) + 1)));
  return out;
}
const issueHTML = x => `<div class="issue"><span class="ic">${x.ic}</span><div><b>${esc(x.t)}</b> <span class="dim">(${x.films.length})</span>${x.hint ? `<div class="dim" style="font-size:13px">${esc(x.hint)}</div>` : ''}<div class="films" data-ctx>${x.films.slice(0, 40).map(m => `<span data-k="${esc(m.key)}">${esc(m.title)}</span>`).join(', ')}${x.films.length > 40 ? ` … +${x.films.length - 40}` : ''}</div></div></div>`;
/* Les liens d'images meurent avec le temps (photo retirée d'une boutique…) : on les essaie tous */
async function checkImages() {
  const btn = $('#sImg'), box = $('#imgRes');
  const jobs = S.movies.flatMap(m => [["Photo de l'édition", uniq([editionSrc(m.alt), m.alt]), m], ['Affiche', [tm(m.poster, SZ.mid)], m], ['Image paysage', [tm(m.land, SZ.landS)], m]]).filter(j => j[1][0]);
  const opens = u => new Promise(ok => { const i = new Image(), t = setTimeout(() => ok(false), 20000); i.referrerPolicy = 'no-referrer'; i.onload = () => { clearTimeout(t); ok(true); }; i.onerror = () => { clearTimeout(t); ok(false); }; i.src = u; });
  const bad = {}; let n = 0, done = 0;
  btn.disabled = true;
  await Promise.all(Array.from({ length: 8 }, async () => {
    while (n < jobs.length && btn.isConnected) {
      const [kind, urls, m] = jobs[n++];
      if (!await opens(urls[0]) && !(urls[1] && await opens(urls[1]))) (bad[kind] ||= []).push(m);
      btn.textContent = `Vérification… ${Math.round(++done / jobs.length * 100)} %`;
    }
  }));
  if (!btn.isConnected) return;
  btn.disabled = false; btn.innerHTML = ico('search') + ' Revérifier les images';
  box.innerHTML = Object.entries(bad).map(([t, films]) => issueHTML({ ic: '🔗', t: `${t} introuvable`, films, hint: t.startsWith('Photo') ? "Le site montre l'affiche à la place. Remplace le lien dans « Modifier »." : 'Remplace le lien dans « Modifier ».' })).join('') || `<div class="issue"><span class="ic">✨</span><div><b>Les ${jobs.length} images s'affichent toutes.</b></div></div>`;
}
function renderSettings() {
  const iss = issues();
  const nSeen = Object.keys(S.user.seen).length, nRat = Object.keys(S.user.ratings).length;
  const src = { file: 'Fichier <code>data/movies.json</code>', local: 'Copie enregistrée dans ce navigateur', none: 'Aucune donnée chargée' }[S.source];
  view.innerHTML = `<div class="page wrap"><div class="page-head"><div><h1 class="page-title">Données & réglages</h1><div class="page-sub">Source actuelle : ${src} · ${plural(S.movies.length, 'film')}</div></div></div>
  <div class="set-grid">
    <div class="set-card"><h3>${ico('box')} Ma collection</h3><p>${S.canSave ? '<b class="ok">✓ Enregistrement automatique.</b> Tes ajouts et modifications sont écrits directement dans <code>data/movies.json</code>. Une copie du jour est gardée dans <code>data/sauvegardes</code>.' : 'Les ajouts et modifications faits ici sont gardés dans ce navigateur. Exporte <code>movies.json</code> puis remplace celui du dossier <code>data/</code>, ou modifie ta collection sur le Mac avec « Lancer le site » : tout s\'enregistre alors tout seul.'}</p>
      <div class="btns"><button class="btn${S.canSave ? '' : ' primary'}" id="sExp">${ICON.dl} Exporter movies.json</button><button class="btn" id="sImp">${ICON.ul} Importer un JSON</button>${S.canSave ? '<button class="btn" id="sNotes">★ Mettre à jour les notes IMDb</button>' : ''}
      ${S.source === 'local' && S.fileAvailable ? '<button class="btn danger" id="sReset">Revenir au fichier data/movies.json</button>' : ''}</div><p id="sNotesRes" class="dim" style="font-size:13px;margin:10px 0 0" aria-live="polite"></p></div>
    <div class="set-card"><h3>${ico('eye')} Mes données perso</h3><p>${nSeen} films vus, ${nRat} notes personnelles, ${plural((S.user.bingos || []).length, 'défi')} Bingo perso et ${Object.keys(S.user.wish || {}).length} prix visés, gardés dans ce navigateur. Fais une sauvegarde pour les retrouver sur un autre appareil.</p>
      <div class="btns"><button class="btn" id="sUExp">${ICON.dl} Sauvegarder</button><button class="btn" id="sUImp">${ICON.ul} Restaurer</button></div></div>
    <div class="set-card"><h3>${ico('list')} Inventaire</h3><p>La liste de tes films avec édition, prix payé et valeur estimée, à imprimer ou à ouvrir dans un tableur. Utile pour l'assurance.</p>
      <div class="btns"><a class="btn" href="#/inventaire">Ouvrir l'inventaire</a></div></div>
    <div class="set-card kb-only"><h3>${ico('keys')} Raccourcis</h3><p style="line-height:2"><span class="kbd">Ctrl K</span> ou <span class="kbd">/</span> rechercher · <span class="kbd">R</span> film au hasard · <span class="kbd">N</span> ajouter un film · <span class="kbd">← →</span> film précédent / suivant · <span class="kbd">Échap</span> fermer</p></div>
  </div>
  <div class="section-title">Qualité des données <small>${iss.length ? plural(iss.length, 'point') + ' à vérifier' : 'tout est propre'}</small></div>
  <div>${iss.map(issueHTML).join('')}</div>
  <div id="imgRes"></div><button class="btn sm" id="sImg" style="margin-top:8px">${ico('search')} Vérifier les images</button></div>`;
  $('#sExp').onclick = exportCollection;
  $('#sImp').onclick = pickFile;
  $('#sNotes') && ($('#sNotes').onclick = async e => {
    const b = e.currentTarget, out = $('#sNotesRes'); b.disabled = true; out.innerHTML = '<span class="spin"></span> Lecture des notes officielles…';
    try {
      const { diff, total, none } = await refreshNotes();
      const f1 = v => v == null ? '–' : Number(v).toFixed(1), gap = d => Math.abs(d.now - (d.old || 0));
      out.innerHTML = (diff.length ? `<details><summary>✓ ${plural(diff.length, 'note')} mise${diff.length > 1 ? 's' : ''} à jour sur ${total}</summary>${diff.sort((a, b) => gap(b) - gap(a)).map(d => `${esc(d.title)} : ${f1(d.old)} → <b>${f1(d.now)}</b>`).join('<br>')}</details>` : `✓ Les ${total} notes sont déjà celles d'IMDb.`) + (none ? `<div>${plural(none, 'film')} sans note sur IMDb.</div>` : '');
      if (diff.length && S.unexported) out.insertAdjacentHTML('beforeend', '<div>⚠️ Elles ne sont pas encore dans movies.json.</div>');
    } catch (err) { out.textContent = '⚠️ ' + (err.name === 'TimeoutError' ? 'IMDb met trop de temps à répondre, réessaie plus tard' : err.message); }
    b.disabled = false;
  });
  $('#sImg').onclick = checkImages;
  $('#sReset') && ($('#sReset').onclick = () => { if (!confirm('Abandonner les modifications non exportées et recharger data/movies.json ?')) return; localStorage.removeItem(LS.col); location.reload(); });
  $('#sUExp').onclick = () => download('mes-donnees-cinematheque.json', { seen: S.user.seen, ratings: S.user.ratings, bingos: S.user.bingos || [], bingoPins: S.user.bingoPins || [], bingoDone: S.user.bingoDone || {}, wish: S.user.wish || {} });
  $('#sUImp').onclick = pickFile;
}
function renderWelcome() {
  view.innerHTML = `<div class="page wrap" style="max-width:720px"><div class="empty" style="padding-top:40px"><div class="big">🎬</div><h3 style="font-size:28px">Bienvenue dans ta Cinémathèque</h3>
  <p>La collection n'a pas pu être lue automatiquement. C'est normal si la page est ouverte en double-cliquant sur <code>index.html</code> : les navigateurs bloquent alors la lecture de <code>data/movies.json</code>.</p></div>
  <div class="dropzone" id="drop"><p style="margin-top:0"><b>Glisse ton fichier movies.json ici</b><br><span class="muted">ou</span></p><button class="btn primary" id="wImp">${ICON.ul} Choisir le fichier</button>
  <p class="dim" style="font-size:13px;margin-bottom:0">Il sera mémorisé dans ce navigateur : plus besoin de le réimporter.</p></div>
  <p class="muted" style="font-size:14px;margin-top:20px">Astuce : lance plutôt le site avec <b>« Lancer le site.bat »</b> (Windows) ou <b>« Lancer le site.command »</b> (Mac). Il s'ouvre alors sur <code>http://localhost:8010</code> et lit <code>data/movies.json</code> tout seul.</p></div>`;
  $('#wImp').onclick = pickFile;
}
['dragover', 'dragleave', 'drop'].forEach(ev => document.addEventListener(ev, e => {
  const dz = $('#drop'); if (!e.dataTransfer?.types?.includes('Files')) return;
  e.preventDefault();
  if (ev === 'dragover') dz?.classList.add('drag'); else dz?.classList.remove('drag');
  if (ev === 'drop') { const f = e.dataTransfer.files[0]; if (f) f.text().then(importText); }
}));

/* ==========================================================
   Démarrage & raccourcis
   ========================================================== */
$('#openSearch').onclick = openPalette;
$('#openRandom').onclick = openRandom;
$('#openAdd').onclick = () => openEditor(null);
/* Menu « Plus » de la barre d'onglets (téléphone) */
function openMore() {
  const c = { soon: list('soon').length };
  const it = [['#/prochainement', ico('cal'), 'Prochainement', c.soon ? plural(c.soon, 'précommande') : ''], ['#/steelbooks', ico('shield'), 'Steelbooks', ''], ['#/stats', ico('chart'), 'Statistiques', ''], ['#/inventaire', ico('list'), 'Inventaire', ''], ['#/reglages', ico('sliders'), 'Données & réglages', '']];
  const ov = overlay(`<div class="more-sheet"><div class="grab"></div>
    <div class="more-acts"><button data-a="search">${ICON.search}<span>Rechercher</span></button><button data-a="random">${ICON.dice}<span>Ce soir ?</span></button><button data-a="add"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M12 5v14M5 12h14"/></svg><span>Ajouter</span></button></div>
    ${it.map(([h, ic, t, s]) => `<a class="more-item" href="${h}"><span class="ic">${ic}</span><span class="t">${t}</span>${s ? `<span class="s">${s}</span>` : ''}${ICON.r}</a>`).join('')}</div>`);
  ov.classList.add('bottom');
  $$('[data-a]', ov).forEach(b => b.onclick = () => { closeOverlay(ov); setTimeout(() => ({ search: openPalette, random: openRandom, add: () => openEditor(null) })[b.dataset.a](), 180); });
}
$('#tabMore').onclick = openMore;
const totop = $('#totop');
const onScroll = () => { totop.classList.toggle('show', scrollY > 700); document.body.classList.toggle('scrolled', scrollY > 24); };
window.addEventListener('scroll', onScroll, { passive: true }); onScroll();
totop.onclick = () => scrollTo({ top: 0, behavior: 'smooth' });
document.addEventListener('keydown', e => {
  if (!e.key) return; // certains navigateurs envoient un keydown sans touche (remplissage automatique)
  const typing = /INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName) || document.activeElement?.isContentEditable;
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); openPalette(); return; }
  if (e.key === 'Escape' && stack.length) { e.preventDefault(); closeOverlay(); return; }
  if (e.key === 'Tab' && stack.length) { // la tabulation reste dans la fenêtre ouverte
    const top = stack[stack.length - 1], f = $$('a[href],button:not([disabled]),input,select,textarea,[tabindex="0"]', top).filter(x => x.offsetParent);
    const cur = document.activeElement, out = !top.contains(cur) || cur === top || cur === top.firstElementChild;
    if (f.length && (out || cur === (e.shiftKey ? f[0] : f[f.length - 1]))) { e.preventDefault(); (e.shiftKey ? f[f.length - 1] : f[0]).focus(); }
    return;
  }
  if (typing || e.ctrlKey || e.metaKey || e.altKey) return;
  if (filmOv && stack[stack.length - 1] === filmOv) {
    if (e.key === 'ArrowLeft') { navFilm(-1); e.preventDefault(); return; }
    if (e.key === 'ArrowRight') { navFilm(1); e.preventDefault(); return; }
  }
  if (e.key === 'Enter' && document.activeElement?.matches('[data-k],[data-p],[data-set]:not(button)')) { e.preventDefault(); document.activeElement.click(); return; }
  if (stack.length || document.body.classList.contains('guest')) return;
  if (e.key === '/') { e.preventDefault(); openPalette(); }
  else if (e.key.toLowerCase() === 'r' && S.movies.length) openRandom();
  else if (e.key.toLowerCase() === 'n') openEditor(null);
});

/* Appli restée ouverte depuis la veille : on recharge pour que « J-2 », « demain »… restent justes */
document.addEventListener('visibilitychange', () => {
  if (document.hidden || stack.length) return;
  const d = new Date();
  if (`${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}` !== TODAY) location.reload();
});

(async () => {
  // attend que tous les scripts soient chargés avant le premier affichage
  if (document.readyState === 'loading') await new Promise(r => document.addEventListener('DOMContentLoaded', r, { once: true }));
  if (typeof parseMovies !== 'function') { // index.html d'une ancienne version encore en cache : on recharge la bonne, une seule fois
    if (!sessionStorage.getItem('cine.maj')) { sessionStorage.setItem('cine.maj', '1'); await fetch('index.html', { cache: 'reload' }).catch(() => { }); location.reload(); }
    return;
  }
  sessionStorage.removeItem('cine.maj');
  await load();
  renderNotice(); route();
})();
if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
  window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => { }));
}
