/* ==========================================================
   Cinémathèque — onglet Statistiques
   Une section affichée à la fois (#/stats, #/stats/achats…) : la page reste courte et rapide.
   Partout, un clic sur une barre, une case ou une ligne ouvre la liste des films concernés.
   ========================================================== */
'use strict';

/* Mêmes couleurs que partout sur le site. Une couleur = un sens :
   rouge = la collection, violet = la wishlist, vert ▲ / rose ▼ = gain / perte (toujours avec la flèche ou la position), gris = le reste. */
const VZ = { own: '#dc393c', wish: '#b38cff', up: '#3ecf8e', loss: '#ff8a8c', rest: '#6b6b78', paid: '#a3a3b0' };
const HEAT = ['rgba(255,255,255,.04)', '#4b1a1d', '#7f2427', '#b32d30', '#e5383b', '#ff8b8d'];
const MON_S = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];

/* ---------- Infobulle ---------- */
const tipEl = document.createElement('div');
tipEl.className = 'tip';
document.body.appendChild(tipEl);
function tipAt(x0, y0) {
  const w = tipEl.offsetWidth, h = tipEl.offsetHeight;
  let x = x0 + 14, y = y0 - h - 12;
  if (x + w > innerWidth - 8) x = Math.max(8, x0 - w - 14);
  if (y < 8) y = y0 + 18;
  tipEl.style.transform = `translate(${x}px,${y}px)`;
}
const tipOff = () => tipEl.classList.remove('on');
function tipOn(html, x, y) { tipEl.innerHTML = html; tipEl.classList.add('on'); tipAt(x, y); }
document.addEventListener('mouseover', e => { const t = e.target.closest?.('[data-tip]'); if (t) tipOn(t.dataset.tip, e.clientX, e.clientY); else if (!e.target.closest?.('.ln')) tipOff(); });
document.addEventListener('mousemove', e => { if (tipEl.classList.contains('on')) tipAt(e.clientX, e.clientY); });
document.addEventListener('focusin', e => { const t = e.target.closest?.('[data-tip]'); if (t && t.matches(':focus-visible')) { const r = t.getBoundingClientRect(); tipOn(t.dataset.tip, r.right, r.top); } else tipOff(); });
document.addEventListener('click', tipOff, true);
addEventListener('scroll', tipOff, { passive: true });

/* ---------- Petits outils ---------- */
const pct = (a, b) => b ? Math.round(a / b * 100) : 0;
const eur = v => money(v, 0);
const dec1 = v => v.toFixed(1).replace('.', ',');
const median = a => { const s = [...a].sort((x, y) => x - y); const n = s.length; return n ? (n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2) : 0; };
const avg = (a, f) => a.length ? sum(a, f) / a.length : 0;
const bitrate = m => parseFloat(String(m.specs.bitrate || '').replace(',', '.')) || 0;
const tip = (title, films, more = '') => `<b>${esc(title)}</b><br>${plural(films.length, 'film')}${more ? ' · ' + more : ''}${films.length ? '<br>' + films.slice(0, 4).map(m => '· ' + esc(m.title)).join('<br>') + (films.length > 4 ? `<br><span class="dim">+ ${films.length - 4} autres</span>` : '') : ''}`;
/* Graduation ronde : 2 à 4 intervalles, sans gaspiller la moitié du graphique */
function scale(max) {
  for (let p = 1; ; p *= 10) for (const k of [1, 2, 5]) { const step = k * p, n = Math.ceil(max / step); if (n <= 4) return { step, top: Math.max(1, n) * step, n: Math.max(1, n) }; }
}
/* Groupe des films : { clé: [films] }, du plus fourni au moins fourni */
function groupBy(films, get) { const g = new Map(); films.forEach(m => [].concat(get(m)).filter(Boolean).forEach(k => { if (!g.has(k)) g.set(k, []); g.get(k).push(m); })); return [...g].sort((a, b) => b[1].length - a[1].length || String(a[0]).localeCompare(String(b[0]), 'fr')); }
function monthRange(from, to) { const out = []; let [y, m] = from.split('-').map(Number); const [ey, em] = to.split('-').map(Number); while (y < ey || (y === ey && m <= em)) { out.push(`${y}-${pad(m)}`); if (++m > 12) { m = 1; y++; } } return out; }
const combo = m => m.fmt && m.ed ? `${m.fmt} ${m.ed}` : m.fmt ? `${m.fmt}, boîtier non précisé` : m.ed || 'Non précisé';

/* ---------- Liste des films derrière un chiffre ---------- */
let SETS = [];
const set = (title, films) => films.length ? ` data-set="${SETS.push([title, films]) - 1}" tabindex="0" role="button"` : '';
document.addEventListener('click', e => { const t = e.target.closest('[data-set]'); if (t && !e.target.closest('a,[data-k],[data-p]')) openSet(...SETS[t.dataset.set]); });
function openSet(title, films) {
  const paid = sum(films, m => m.price), worth = sum(films, m => m.value);
  const ov = overlay(`<div class="editor set"><div class="editor-h"><div><h2>${esc(title)}</h2><div class="dim">${[plural(films.length, 'film'), paid && `payé ${eur(paid)}`, worth && `vaut ${eur(worth)}`].filter(Boolean).join(' · ')}</div></div><button class="icon-btn" data-close aria-label="Fermer">${ICON.x}</button></div>
    <div class="editor-b"><div class="pgrid" data-ctx>${[...films].sort((a, b) => b.added.localeCompare(a.added) || a.ftitle.localeCompare(b.ftitle)).map(m => pcard(m)).join('')}</div></div></div>`);
  $('[data-close]', ov).onclick = () => closeOverlay(ov);
}

/* ---------- Gabarits ---------- */
const kpi = (k, v, unit, s = '', cls = '') => `<div class="kpi ${cls}"><div class="k">${k}</div><div class="v">${v}${unit ? `<small>${unit}</small>` : ''}</div><div class="s">${s}</div></div>`;
const card = (title, body, cls = '', tools = '') => `<div class="card ${cls}"><h3><span>${title}</span>${tools}</h3>${body}</div>`;
const note = t => `<div class="note">${t}</div>`;
/* Petit sélecteur dans une carte ; le choix est mémorisé */
const pick = (name, opts) => { if (!opts.some(o => o[0] === S.ui[name])) S.ui[name] = opts[0][0]; return `<span class="seg sm" role="group">${opts.map(([k, l]) => `<button data-ui="${name}" data-v="${k}" class="${S.ui[name] === k ? 'on' : ''}" aria-pressed="${S.ui[name] === k}">${l}</button>`).join('')}</span>`; };
const gain = v => `<span class="${v > 0 ? 'up' : v < 0 ? 'down' : 'dim'}">${v > 0 ? '▲ +' : v < 0 ? '▼ −' : '= '}${eur(Math.abs(v))}</span>`;
const delta = (cur, prev, lbl) => cur === prev ? `autant qu'en ${lbl}` : `${cur > prev ? '▲ +' : '▼ −'}${Math.abs(cur - prev)} par rapport à ${lbl}`;

/* Colonnes : peu de barres → la valeur au-dessus de chacune ; beaucoup → un axe gradué */
function colChart(series, { fmt = v => v, h = 170, caps = series.length <= 9 } = {}) {
  const max = Math.max(0, ...series.map(s => s.v)), sc = caps ? { top: max || 1, n: 0 } : scale(max);
  return `<div class="cc${caps ? ' caps' : ''}" style="--h:${h}px"><div class="cc-plot">
    ${caps ? '' : Array.from({ length: sc.n + 1 }, (_, i) => `<div class="cc-gl" style="bottom:${i / sc.n * 100}%"><span>${fmt(sc.step * i)}</span></div>`).join('')}
    <div class="cc-bars">${series.map(s => `<div class="cc-col${s.films?.length ? ' click' : ''}" data-tip="${esc(s.tip)}"${set(s.title || s.label, s.films || [])}>${caps ? `<span class="cap">${s.v ? fmt(s.v) : ''}</span>` : ''}<div class="cc-bar" style="--v:${s.v / sc.top}"></div></div>`).join('')}</div></div>
    <div class="cc-x">${series.map(s => `<span>${s.tick ?? s.label}</span>`).join('')}</div></div>`;
}
/* Barres horizontales */
function hList(groups, { n = 8, fmt = v => v, more } = {}) {
  if (!groups.length) return '<div class="dim">Pas assez de données.</div>';
  const top = groups.slice(0, n), max = top[0][1].length;
  return top.map(([k, f]) => `<div class="hbar click" data-tip="${esc(tip(k, f, more?.(f)))}"${set(k, f)}><span class="n">${esc(k)}</span><div class="t"><div class="f" style="width:${f.length / max * 100}%"></div></div><span class="c">${fmt(f.length)}</span></div>`).join('');
}
/* Répartition d'un tout : la part principale en bleu, le reste en gris, les pourcentages dans la barre */
function shareBar(title, total, parts) {
  parts = parts.filter(p => p[1].length);
  return `<div class="share"><div class="sub">${title}</div><div class="share-bar">${parts.map(([l, f], i) => { const p = pct(f.length, total); return `<div class="p${Math.min(i, 2)}" style="flex:${f.length}" data-tip="${esc(tip(l, f, p + ' %'))}" aria-label="${esc(l)}, ${p} %"${set(l, f)}>${p >= 12 ? p + ' %' : ''}</div>`; }).join('')}</div>
    <div class="legend">${parts.map(([l, f], i) => `<span><i class="p${Math.min(i, 2)}"></i>${esc(l)} <b>${f.length}</b></span>`).join('')}</div></div>`;
}
const people = (films, get, n) => leaders(groupBy(films, get).map(([k, f]) => [k, f.length]), n);

/* ---------- Période ---------- */
function periodOf(key) {
  const ago = d => new Date(Date.now() - d * 864e5).toISOString().slice(0, 10);
  if (key === '12m') return { from: ago(365), to: TODAY, label: 'les 12 derniers mois', prev: { from: ago(730), to: ago(366), label: 'l’année d’avant' } };
  if (/^\d{4}$/.test(key)) return { from: `${key}-01-01`, to: `${key}-12-31`, label: key, prev: { from: `${key - 1}-01-01`, to: `${key - 1}-12-31`, label: String(key - 1) } };
  return { from: '0000', to: '9999', label: '', prev: null };
}
const inP = (m, p) => m.added >= p.from && m.added <= p.to;

/* ==========================================================
   PAGE
   ========================================================== */
const ST_TABS = [['vue', "Vue d'ensemble", () => tabOverview()], ['achats', 'Achats & valeur', () => tabBuy()], ['films', 'Films', () => tabFilms()], ['technique', 'Technique', () => tabTech()],
  ['vus', 'Vus & notes', () => tabSeen()], ['wishlist', 'Wishlist', () => tabWish()], ['trophees', 'Trophées', () => tabTrophies()]];
let D = null; // données de la page en cours : { tab, P, o (films de la période), prev, all, narrow }

function renderStats(tab = 'vue', still = false) {
  const all = list('owned');
  if (!all.length) { view.innerHTML = `<div class="page wrap"><div class="empty"><div class="big">${ico('chart')}</div><h3>Pas encore de statistiques</h3><p>Elles apparaîtront avec ton premier film.</p></div></div>`; return; }
  // « Vus & notes » n'apparaît que si tu t'en sers
  const tabs = ST_TABS.filter(([id]) => id !== 'vus' || all.some(m => isSeen(m) || myRating(m)));
  const cur = tabs.find(t => t[0] === tab) || tabs[0];
  const years = uniq(all.map(m => m.added.slice(0, 4)).filter(Boolean)).sort().reverse();
  if (S.ui.statsP !== '12m' && !years.includes(S.ui.statsP)) S.ui.statsP = 'all';
  const P = periodOf(S.ui.statsP), scoped = !['wishlist', 'trophees'].includes(cur[0]);
  D = { tab: cur[0], P, all, o: all.filter(m => inP(m, P)), prev: P.prev && all.filter(m => inP(m, P.prev)), narrow: innerWidth < 620 };
  SETS = [];
  const body = scoped && !D.o.length ? `<div class="empty"><div class="big">${ico('cal')}</div><h3>Aucun achat sur cette période</h3><p>Choisis une autre période.</p></div>` : cur[2]();
  view.innerHTML = `<div class="page wrap stats-page${still ? ' still' : ''}">
    <div class="page-head"><h1 class="page-title">Statistiques</h1></div>
    <div class="st-bar"><nav class="st-tabs no-sb" aria-label="Sections des statistiques">${tabs.map(([id, l]) => `<button${id === cur[0] ? ' class="on" aria-current="page"' : ''} data-tab="${id}">${l}</button>`).join('')}</nav></div>
    ${scoped ? `<div class="chips st-period no-sb" role="group" aria-label="Période">${[['all', 'Tout'], ['12m', '12 derniers mois'], ...years.map(y => [y, y])].map(([k, l]) => `<button class="chip${S.ui.statsP === k ? ' on' : ''}" data-sp="${k}">${l}</button>`).join('')}</div>` : ''}
    <div class="st-body">${body}</div></div>`;
  // Après un clic, la page est redessinée au même endroit et le clavier reste sur le même bouton
  const again = (b, fn) => { const y = scrollY, at = Object.entries(b.dataset).map(([k, v]) => `[data-${k}="${v}"]`).join(''); fn(); renderStats(D.tab, true); scrollTo({ top: y, behavior: 'instant' }); $(at, view)?.focus({ preventScroll: true }); };
  $$('[data-tab]', view).forEach(b => b.onclick = () => {
    history.replaceState(history.state, '', b.dataset.tab === 'vue' ? '#/stats' : '#/stats/' + b.dataset.tab); // « retour » quitte les stats au lieu de remonter les sections
    lastPath = curPath(); renderStats(b.dataset.tab);
    const top = $('.page-head', view).getBoundingClientRect().bottom + scrollY - parseFloat(getComputedStyle($('.st-bar', view)).top); if (scrollY > top) scrollTo({ top, behavior: 'instant' });
    $('.st-tabs .on', view).focus({ preventScroll: true });
  });
  $$('[data-sp]', view).forEach(b => b.onclick = () => again(b, () => { S.ui.statsP = b.dataset.sp; saveUI(); }));
  $$('[data-ui]', view).forEach(b => b.onclick = () => again(b, () => { S.ui[b.dataset.ui] = b.dataset.v; saveUI(); }));
  const on = $('.st-tabs .on', view), bar = $('.st-tabs', view); bar.scrollLeft = on.offsetLeft - (bar.clientWidth - on.offsetWidth) / 2;
  $$('[data-draw]', view).forEach(el => DRAW[el.dataset.draw](el));
}
/* Les graphiques SVG sont dessinés à la largeur réelle (texte lisible sur téléphone) : on les refait si elle change */
let statW = innerWidth;
addEventListener('resize', debounce(() => { if (innerWidth === statW) return; statW = innerWidth; if (document.body.dataset.page === 'stats' && D && $('.stats-page')) { const y = scrollY; renderStats(D.tab, true); scrollTo({ top: y, behavior: 'instant' }); } }, 180));

/* ---------- 1. Vue d'ensemble ---------- */
function tabOverview() {
  const { o, prev, P } = D, spent = sum(o, m => m.price), worth = sum(o, m => m.value), paid = o.filter(m => m.price > 0), films = onePer(o), hours = sum(films, m => m.runtime) / 60;
  const d30 = new Date(Date.now() - 30 * 864e5).toISOString().slice(0, 10), recent = films.filter(m => m.added >= d30);
  return `<div class="kpis four">
    ${kpi('Films', films.length, o.length > films.length ? `· ${o.length} éditions` : '', prev ? delta(films.length, onePer(prev).length, P.prev.label) : `${recent.length ? '+' + recent.length : 'aucun'} ces 30 derniers jours`, 'hl')}
    ${kpi('Valeur estimée', Math.round(worth).toLocaleString('fr-FR'), '€', `${gain(worth - spent)} par rapport au prix payé`)}
    ${kpi('Dépensé', Math.round(spent).toLocaleString('fr-FR'), '€', `${money(avg(paid, m => m.price), 2)} par film`)}
    ${kpi('Temps de film', Math.round(hours), 'h', `${dec1(hours / 24)} jours sans s'arrêter`)}
  </div>
  <div class="st-grid">
    ${card('Ce que j’ai payé, ce que ça vaut', '<div class="ln" data-draw="line"></div>', 's8')}
    ${card('À retenir', `<ul class="facts">${facts().map(([ic, t, attr]) => `<li${attr || ''}><span>${ic}</span><div>${t}</div></li>`).join('')}</ul>`, 's4')}
    ${card('Éditions', editions(o) + hdrShare(o), 's4')}
    ${card('Genres', hList(groupBy(films, m => m.genres), { n: 7 }), 's4')}
    ${card('Réalisateurs', people(films, m => m.directors, 5), 's4')}
  </div>`;
}
const hdrShare = o => { const k4 = o.filter(m => m.fmt === '4K'); return k4.length ? shareBar('HDR des disques 4K', k4.length, [...groupBy(k4, m => m.hdr), ['Non renseigné', k4.filter(m => !m.hdr)]].slice(0, 3)) : ''; };
const editions = o => shareBar('Format', o.length, [['4K Ultra HD', o.filter(m => m.fmt === '4K')], ['Blu-ray', o.filter(m => m.fmt === 'Blu-ray')], ['Non précisé', o.filter(m => !m.fmt)]])
  + shareBar('Boîtier', o.length, [['Steelbook', o.filter(m => m.steel)], ['Amaray', o.filter(m => m.amaray && !m.steel)], ['Autre', o.filter(m => !m.steel && !m.amaray)]]);

/* Phrases écrites à partir des données : les plus parlantes d'abord, 5 au maximum */
function facts() {
  const { o, all, P } = D, out = [], add = (ic, t, title, films) => out.push([ic, t.replace(/ %/g, '\u00a0%'), films && set(title, films)]);
  const months = groupBy(o, m => m.added.slice(0, 7)), [bk, bf] = months[0];
  const mName = k => `${MONTHS[+k.slice(5) - 1]} ${k.slice(0, 4)}`;
  if (months.length > 1 && bf.length > 2) add(ico('cal'), `Mois record : <b>${mName(bk)}</b>, avec ${plural(bf.length, 'film')} pour ${eur(sum(bf, m => m.price))}.`, `Achetés en ${mName(bk)}`, bf);
  const both = o.filter(m => m.price > 0 && m.value != null), up = both.filter(m => m.value > m.price);
  if (both.length > 4) add(ico('chart'), `<b>${up.length} films sur ${both.length}</b> valent aujourd'hui plus que leur prix d'achat.`, 'Valent plus que leur prix', up);
  const byEd = valueGroups(both, combo, 4), b = byEd[0];
  if (byEd.length > 1 && b.p > 5) add(ico('gem'), `Les <b>${esc(b.k)}</b> prennent le plus de valeur : ${b.p > 0 ? '+' : ''}${b.p} % en moyenne.`, b.k, b.films);
  const top = [...o].sort((x, y) => (y.value || 0) - (x.value || 0)).slice(0, 10), worth = sum(o, m => m.value);
  if (o.length >= 30) add(ico('crown'), `Tes 10 films les plus cotés représentent <b>${pct(sum(top, m => m.value), worth)} %</b> de la valeur totale.`, 'Les 10 plus cotés', top);
  const dir = groupBy(onePer(o), m => m.directors)[0];
  if (dir && dir[1].length > 2) { const a = groupBy(dir[1], m => m.people.filter(p => p !== dir[0]))[0]; add(ico('clap'), `<b>${esc(dir[0])}</b> est le plus présent : ${dir[1].length} films${a && a[1].length > 1 ? `, dont ${a[1].length} avec ${esc(a[0])}` : ''}.`, dir[0], dir[1]); }
  if (!P.prev) { const t = trophies(all).find(x => x.cur < x.goal); if (t) out.push([ico('trophy'), `Prochain trophée : <b>${esc(t.nm)}</b>, tu en es à ${t.eur ? eur(t.cur) : t.cur}.`]); }
  return out.slice(0, 5);
}

/* ---------- 2. Achats & valeur ---------- */
function tabBuy() {
  const { o, P, narrow } = D, paid = o.filter(m => m.price > 0), both = paid.filter(m => m.value != null), free = o.filter(m => m.price === 0);
  const spent = sum(o, m => m.price), worth = sum(o, m => m.value);
  const first = [...o].map(m => m.added).sort()[0].slice(0, 7);
  const months = P.prev ? monthRange(P.from.slice(0, 7), (P.to > TODAY ? TODAY : P.to).slice(0, 7)) : monthRange(first, TODAY.slice(0, 7));
  const byM = new Map(groupBy(o, m => m.added.slice(0, 7)));

  const tools = pick('statsView', [['bars', 'Barres'], ['cal', 'Calendrier']]) + pick('statsM', [['count', 'Films'], ['spend', 'Dépenses']]);
  const money_ = S.ui.statsM === 'spend', val = f => money_ ? sum(f, m => m.price) : f.length, name = k => `${MONTHS[+k.slice(5) - 1]} ${k.slice(0, 4)}`;
  let rhythm;
  if (S.ui.statsView === 'cal') {
    const yrs = uniq(months.map(k => k.slice(0, 4))).reverse(), max = Math.max(1, ...[...byM.values()].map(val));
    rhythm = `<div class="heat"><span></span>${MON_S.map(m => `<span class="hm">${m[0].toUpperCase()}</span>`).join('')}${yrs.map(y => `<span class="hy">${y}</span>${MON_S.map((_, i) => {
      const k = `${y}-${pad(i + 1)}`, f = byM.get(k) || [], v = val(f), l = v ? Math.min(5, Math.ceil(v / max * 5)) : 0;
      return `<span class="hc${f.length ? ' click' : ''}" style="background:${HEAT[l]};color:${l >= 5 ? '#0a0a0c' : '#fff'}" data-tip="${esc(tip(name(k), f, eur(sum(f, m => m.price))))}"${set(`Achetés en ${name(k)}`, f)}>${v ? Math.round(v) : ''}</span>`;
    }).join('')}`).join('')}</div><div class="heat-legend"><span>Moins</span>${HEAT.map(c => `<i style="background:${c}"></i>`).join('')}<span>Plus</span></div>`;
  } else {
    // sur téléphone, une longue période est regroupée par trimestre : des barres assez larges pour le doigt
    const quarter = narrow && months.length > 18, key = k => quarter ? `T${Math.ceil(+k.slice(5) / 3)} ${k.slice(0, 4)}` : k;
    const bins = uniq(months.map(key)).map(b => [b, months.filter(k => key(k) === b).flatMap(k => byM.get(k) || [])]);
    rhythm = colChart(bins.map(([k, f]) => { const l = quarter ? k.replace('T', 'trimestre ') : name(k); return {
      label: l, title: quarter ? `Achetés au ${l}` : `Achetés en ${l}`, v: val(f), films: f, tip: tip(quarter ? k : l, f, eur(sum(f, m => m.price))),
      tick: quarter ? (k.startsWith('T1') ? k.slice(3) : '') : months.length <= 14 ? MON_S[+k.slice(5) - 1].replace('.', '') : k.endsWith('-01') ? k.slice(0, 4) : '' }; }), { fmt: v => money_ ? eur(v) : v, h: 210, caps: false });
  }

  const buckets = [['Offert', m => m.price === 0], ['< 10 €', m => m.price > 0 && m.price < 10], ['10–20', m => m.price >= 10 && m.price < 20], ['20–30', m => m.price >= 20 && m.price < 30], ['30–40', m => m.price >= 30 && m.price < 40], ['40 € +', m => m.price >= 40]];
  const prices = colChart(buckets.map(([l, f]) => { const a = o.filter(m => m.price != null && f(m)); return { label: l, title: l === 'Offert' ? 'Films offerts' : `Payés ${l.replace('–', ' à ')}${/€/.test(l) ? '' : ' €'}`, v: a.length, films: a, tip: tip(l, a) }; }), { h: 210 });

  const GV = { ed: ['Édition', combo, 1], pub: ['Éditeur', m => m.publisher, 3], dir: ['Réalisateur', m => m.directors, 3], genre: ['Genre', m => m.genres, 3] };
  const gv = pick('statsG', Object.entries(GV).map(([k, v]) => [k, v[0]])), rows = valueGroups(both, GV[S.ui.statsG][1], GV[S.ui.statsG][2]).slice(0, 8);
  const top = scale(Math.max(1, ...rows.flatMap(r => [r.paid, r.value]))).top, X = v => v / top * 100;
  const worthBy = rows.length ? `<div class="db-list">${rows.map(r => `<div class="db click" data-tip="${esc(`<b>${esc(r.k)}</b><br>${plural(r.films.length, 'film')}<br>Payé en moyenne ${money(r.paid, 2)}<br>Vaut en moyenne ${money(r.value, 2)}`)}"${set(r.k, r.films)}><span class="n">${esc(r.k)}</span>
      <span class="t"><i class="ln0 ${r.p < 0 ? 'neg' : ''}" style="left:${X(Math.min(r.paid, r.value))}%;width:${X(Math.abs(r.value - r.paid))}%"></i><i class="dot a" style="left:${X(r.paid)}%"></i><i class="dot b ${r.p < 0 ? 'neg' : ''}" style="left:${X(r.value)}%"></i></span>
      <span class="c">${r.p > 0 ? '▲ +' : r.p < 0 ? '▼ −' : ''}${Math.abs(r.p)} %</span></div>`).join('')}<div class="db axis"><span></span><span class="t"><em style="left:0">0 €</em><em style="left:100%">${eur(top)}</em></span><span></span></div></div>
    <div class="legend"><span><i class="ring"></i>Prix payé (moyenne)</span><span><i style="background:${VZ.up}"></i>▲ Valeur en hausse</span><span><i style="background:${VZ.loss}"></i>▼ Valeur en baisse</span></div>${GV[S.ui.statsG][2] > 1 ? note('Groupes d’au moins 3 films achetés.') : ''}` : '<div class="dim">Pas assez de films achetés sur cette période.</div>';

  const moves = both.map(m => [m, m.value - m.price]).sort((a, b) => b[1] - a[1]), side = pick('statsMv', [['up', '▲ Hausses'], ['down', '▼ Baisses']]);
  const mv = (S.ui.statsMv === 'up' ? moves.filter(x => x[1] > 0) : moves.filter(x => x[1] < 0).reverse()).slice(0, 6);
  const moveList = mv.length ? `<div class="records one" data-ctx>${mv.map(([m, g]) => record(`${money(m.price, 2)} → ${eur(m.value)}`, m, `${gain(g)} <span class="dim">(${g > 0 ? '+' : '−'}${pct(Math.abs(g), m.price)} %)</span>`)).join('')}</div>` : `<div class="dim">${S.ui.statsMv === 'up' ? 'Aucune hausse sur cette période.' : 'Aucune baisse sur cette période 🎉'}</div>`;

  return `<div class="kpis four">
    ${kpi('Plus-value', `${worth - spent < 0 ? '−' : '+'}${Math.abs(Math.round(worth - spent)).toLocaleString('fr-FR')}`, '€', spent ? `${worth >= spent ? '+' : '−'}${pct(Math.abs(worth - spent), spent)} % du prix payé` : '')}
    ${kpi('Prix médian', dec2(median(paid.map(m => m.price))), '€', 'hors films offerts')}
    ${kpi('Rythme', dec1(o.length / months.length), '/ mois', `soit ${eur(spent / months.length)} par mois`)}
    ${kpi('Offerts', free.length, '', free.length ? `valeur ${eur(sum(free, m => m.value))}` : 'aucun film à 0 €')}
  </div>
  <div class="st-grid">
    ${card('Rythme d’achat', rhythm, 's8', tools)}${card('Prix payés', prices, 's4')}
    ${card('Qu’est-ce qui prend de la valeur ?', worthBy, 's7', gv)}${card('Année par année', yearTable(), 's5')}
    ${both.length > 3 ? card('Chaque film : prix payé et valeur', '<div data-draw="scatter" data-ctx></div>', 's7') : ''}${card('Plus gros écarts', moveList, both.length > 3 ? 's5' : 's12', side)}
  </div>`;
}
const dec2 = v => v.toFixed(2).replace('.', ',');
/* Prix moyen payé et valeur moyenne par groupe, du plus rentable au moins rentable (films offerts exclus) */
function valueGroups(films, get, min) {
  return groupBy(films, get).filter(([k, f]) => f.length >= min && k !== 'Non précisé').map(([k, f]) => { const paid = avg(f, m => m.price), value = avg(f, m => m.value); return { k, films: f, paid, value, p: Math.round((value / paid - 1) * 100) }; }).sort((a, b) => b.p - a.p);
}
function yearTable() {
  const line = (label, a, attr = '') => { const paid = sum(a, m => m.price), worth = sum(a, m => m.value); return `<tr${attr}><td><b>${label}</b></td><td class="num">${a.length}</td><td class="num">${eur(paid)}</td><td class="num">${eur(worth)}</td><td class="num">${gain(worth - paid)}</td></tr>`; };
  return `<div class="table-wrap"><table class="table st-table"><thead><tr><th>Année</th><th class="num">Films</th><th class="num">Payé</th><th class="num">Vaut</th><th class="num">Écart</th></tr></thead><tbody>
    ${groupBy(D.all, m => m.added.slice(0, 4)).sort((a, b) => b[0] - a[0]).map(([y, a]) => line(y, a, `${set(`Achetés en ${y}`, a)} class="${S.ui.statsP === y ? 'sel' : ''}"`)).join('')}${line('Total', D.all, ' class="tot"')}</tbody></table></div>`;
}

/* ---------- 3. Films ---------- */
function tabFilms() {
  const { narrow } = D, o = onePer(D.o), yrs = o.map(m => m.year).filter(Boolean), rated = o.filter(m => m.rating), rt = o.filter(m => m.runtime);
  const what = pick('statsC', [['genre', 'Genres'], ['cat', 'Catégories'], ['saga', 'Sagas']]), who = pick('statsWho', [['dir', 'Réalisateurs'], ['act', 'Acteurs'], ['duo', 'Duos']]), where = pick('statsPub', [['pub', 'Éditeurs'], ['country', 'Pays']]);
  const lists = { genre: m => m.genres, cat: m => m.cats, saga: m => sagasOf(m) };
  const duos = () => groupBy(o, m => m.directors.flatMap(d => m.people.filter(p => p !== d).map(p => d + '|' + p))).filter(e => e[1].length > 1).slice(0, narrow ? 8 : 14)
    .map(([k, f]) => { const [d, p] = k.split('|'); return `<div class="duo click"${set(`${d} × ${p}`, f)}><span class="av">${avatar(d)}</span><span class="av">${avatar(p)}</span><span class="nm">${esc(d)} <span class="dim">×</span> ${esc(p)}</span><span class="ct">${f.length}</span></div>`; }).join('') || '<div class="dim">Pas encore de duo récurrent.</div>';
  const whoBody = S.ui.statsWho === 'duo' ? duos() : people(o, S.ui.statsWho === 'dir' ? m => m.directors : m => m.people, narrow ? 8 : 14);
  const noPub = o.filter(m => !m.publisher), pubs = groupBy(o, m => S.ui.statsPub === 'pub' ? m.publisher : m.country);
  const dur = [['< 1h30', 0, 90], ['1h30', 90, 110], ['1h50', 110, 130], ['2h10', 130, 150], ['2h30', 150, 170], ['2h50 +', 170, 1e9]];
  const durT = (a, b) => a === 0 ? 'Moins de 1h30' : b > 1e6 ? '2h50 et plus' : `De ${fmtRt(a)} à ${fmtRt(b - 1)}`;
  const by = (f, v, d = 1) => D.o.filter(f).sort((a, b) => (v(a) - v(b)) * d)[0];
  const rec = [['Le plus ancien', by(m => m.year, m => m.year), m => m.year], ['Le plus récent', by(m => m.year, m => m.year, -1), m => m.year], ['Le plus court', by(m => m.runtime, m => m.runtime), m => fmtRt(m.runtime)], ['Le plus long', by(m => m.runtime, m => m.runtime, -1), m => fmtRt(m.runtime)],
    ['Le mieux noté', by(m => m.rating, m => m.rating, -1), m => '★ ' + m.rating], ['Le moins bien noté', by(m => m.rating, m => m.rating), m => '★ ' + m.rating], ['Le plus cher', by(m => m.price, m => m.price, -1), m => money(m.price, 2)], ['Le plus coté', by(m => m.value, m => m.value, -1), m => eur(m.value)]];
  return `<div class="kpis four">
    ${kpi('Note moyenne', rated.length ? dec1(avg(rated, m => m.rating)) : '–', '/10', 'note du public')}
    ${kpi('Durée médiane', rt.length ? fmtRt(Math.round(median(rt.map(m => m.runtime)))) : '–', '', `${Math.round(sum(rt, m => m.runtime) / 60)} h en tout`)}
    ${kpi('Âge moyen', yrs.length ? Math.round(nowD.getFullYear() - avg(yrs, y => y)) : '–', 'ans', yrs.length ? `sortis entre ${Math.min(...yrs)} et ${Math.max(...yrs)}` : '')}
    ${kpi('Réalisateurs', uniq(o.flatMap(m => m.directors)).length, '', `${pct(o.filter(m => m.country && m.country !== 'États-Unis').length, o.length)} % de films hors États-Unis`)}
  </div>
  <div class="st-grid">
    ${card('Classement', hList(groupBy(o, lists[S.ui.statsC]), { n: narrow ? 8 : 12 }), 's6', what)}${card('Qui revient le plus', `<div class="two">${whoBody}</div>`, 's6', who)}
    ${card('Décennies de sortie', colChart(groupBy(o, m => m.decade).sort((a, b) => a[0] - b[0]).map(([d, f]) => ({ label: `${String(d).slice(2)}s`, title: `Années ${d}`, v: f.length, films: f, tip: tip(`Années ${d}`, f) })), { h: 205 }), 's4')}
    ${card('Durées', colChart(dur.map(([l, a, b]) => { const f = rt.filter(m => m.runtime >= a && m.runtime < b); return { label: l, title: durT(a, b), v: f.length, films: f, tip: tip(durT(a, b), f) }; }), { h: 205 }), 's4')}
    ${card('Origine', hList(pubs, { n: 7 }) + (S.ui.statsPub === 'pub' && noPub.length ? `<button class="link-note"${set('Éditeur non renseigné', noPub)}>${plural(noPub.length, 'film')} sans éditeur renseigné ›</button>` : ''), 's4', where)}
    ${card('Records', `<div class="records four" data-ctx>${rec.map(([l, m, f]) => record(l, m, m ? f(m) : '')).join('')}</div>`, 's12')}
  </div>`;
}

/* ---------- 4. Technique ---------- */
function tabTech() {
  const { o } = D, k4 = o.filter(m => m.fmt === '4K'), bd = o.filter(m => m.fmt === 'Blu-ray'), br = o.filter(bitrate), empty = o.filter(m => !Object.keys(m.specs).length), imax = o.filter(m => m.imax);
  const share = (f, t) => t.length ? pct(f.length, t.length) : 0, dv = k4.filter(m => m.hdr === 'Dolby Vision'), atmos = o.filter(m => m.audio === 'Dolby Atmos');
  const buckets = [['< 30', 0, 30], ['30–45', 30, 45], ['45–60', 45, 60], ['60–75', 60, 75], ['75 +', 75, 1e9]];
  const mbps = a => { const x = a.filter(bitrate); return x.length ? Math.round(avg(x, bitrate)) + ' Mbps' : '–'; };
  return `<div class="kpis four">
    ${kpi('En 4K', share(k4, o), '%', `${k4.length} films sur ${o.length}`)}${kpi('En steelbook', share(o.filter(m => m.steel), o), '%', `${o.filter(m => m.steel).length} boîtiers métal`)}
    ${kpi('Dolby Vision', share(dv, k4), '%', 'des disques 4K')}${kpi('Dolby Atmos', share(atmos, o), '%', `${atmos.length} pistes VO`)}
  </div>
  <div class="st-grid">
    ${card('Éditions', editions(o) + shareBar('Master des disques 4K', k4.length, [['4K natif', k4.filter(m => m.res === '4K')], ['2K agrandi', k4.filter(m => m.res === '2K')], ['Non renseigné', k4.filter(m => !['4K', '2K'].includes(m.res))]]), 's4')}
    ${card('Image et son', `<div class="sub">HDR des disques 4K</div>${hList(groupBy(k4, m => m.hdr || 'Non renseigné'), { n: 4 })}<div class="sub gap">Audio VO</div>${hList(groupBy(o, m => m.audio || 'Non renseigné'), { n: 5 })}${imax.length ? `<button class="link-note"${set('Séquences IMAX', imax)}>${plural(imax.length, 'film')} avec séquences IMAX ›</button>` : ''}`, 's4')}
    ${card('Débit vidéo <small>en Mbps</small>', br.length ? colChart(buckets.map(([l, a, b]) => { const f = br.filter(m => bitrate(m) >= a && bitrate(m) < b); return { label: l, title: `Débit ${l} Mbps`, v: f.length, films: f, tip: tip(`${l} Mbps`, f) }; }), { h: 195 }) + note(`En moyenne <b>${mbps(k4)}</b> en 4K et <b>${mbps(bd)}</b> en Blu-ray.`) : '<div class="dim">Aucun débit renseigné.</div>', 's4')}
    ${br.length ? card('Les plus gros débits', `<div class="records one" data-ctx>${[...br].sort((a, b) => bitrate(b) - bitrate(a)).slice(0, 6).map((m, i) => record(`n° ${i + 1}`, m, m.specs.bitrate)).join('')}</div>`, 's4') : ''}
    ${bd.length ? card(`Encore en Blu-ray <small>${plural(bd.length, 'film')}</small>`, `<div class="minis" data-ctx>${[...bd].sort((a, b) => a.ftitle.localeCompare(b.ftitle)).map(m => `<div class="th" data-k="${esc(m.key)}" data-tip="${esc(`<b>${esc(m.title)}</b><br>${m.ed}`)}" tabindex="0" role="button" aria-label="${esc(m.title)}">${img(posterSrc(m, SZ.mid), m.title)}</div>`).join('')}</div>`, br.length ? 's8' : 's12') : ''}
    ${empty.length ? card('Fiches à compléter', `<div class="two">${plural(empty.length, 'film')} sans infos techniques.</div><button class="link-note"${set('Sans infos techniques', empty)}>Voir la liste ›</button>`, 's12') : ''}
  </div>`;
}

/* ---------- 5. Vus & notes (seulement si tu t'en sers) ---------- */
function tabSeen() {
  const o = onePer(D.o), seen = o.filter(isSeen), unseen = o.filter(m => !isSeen(m)), mine = o.filter(myRating), diffs = mine.filter(m => m.rating).map(m => [m, myRating(m) - m.rating]).sort((a, b) => Math.abs(b[1]) - Math.abs(a[1])).slice(0, 5);
  return `<div class="kpis four">${kpi('Vus', pct(seen.length, o.length), '%', `${seen.length} films sur ${o.length}`)}${kpi('Reste à voir', Math.round(sum(unseen, m => m.runtime) / 60), 'h', plural(unseen.length, 'film'))}
    ${kpi('Ma note moyenne', mine.length ? dec1(avg(mine, myRating)) : '–', '/10', plural(mine.length, 'film noté', 'films notés'))}${kpi('Note du public', mine.length ? dec1(avg(mine.filter(m => m.rating), m => m.rating)) : '–', '/10', 'pour les mêmes films')}</div>
  <div class="st-grid">
    ${seen.length ? card('Vus par décennie <small>en %</small>', colChart(groupBy(o, m => m.decade).sort((a, b) => a[0] - b[0]).map(([d, f]) => { const s = f.filter(isSeen); return { label: `${String(d).slice(2)}s`, title: `Vus · années ${d}`, v: pct(s.length, f.length), films: s, tip: `<b>Années ${d}</b><br>${s.length} vus sur ${f.length}` }; }), { h: 260 }), mine.length ? 's4' : 's12') : ''}
    ${mine.length ? card('Mes notes', colChart(Array.from({ length: 10 }, (_, i) => { const f = mine.filter(m => Math.round(myRating(m)) === i + 1); return { label: String(i + 1), title: `Notés ${i + 1}/10`, v: f.length, films: f, tip: tip(`${i + 1}/10`, f) }; }), { caps: true, h: 260 }), 's4') : ''}
    ${diffs.length ? card('Là où je ne suis pas d’accord', `<div class="records one" data-ctx>${diffs.map(([m, d]) => record(`Moi ${myRating(m)} · public ${m.rating}`, m, d > 0 ? '<span class="up">▲ je l’aime plus</span>' : '<span class="down">▼ je l’aime moins</span>')).join('')}</div>`, 's4') : ''}
  </div>`;
}

/* ---------- 6. Wishlist & précommandes ---------- */
function tabWish() {
  const w = list('wish'), soon = list('soon').sort((a, b) => a.added.localeCompare(b.added)), own = D.all, next = soon[0];
  if (!w.length && !soon.length) return `<div class="empty"><div class="big">${ico('gift')}</div><h3>Ta wishlist est vide</h3></div>`;
  const cost = f => sum(f, m => wishPrice(m).v), ed = groupBy(w, combo);
  // deux ensembles de tailles différentes : on compare des parts, pas des nombres
  const pair = (get, keys) => keys.map(k => { const a = own.filter(m => [].concat(get(m)).includes(k)), b = w.filter(m => [].concat(get(m)).includes(k)); return { k, a, b, pa: pct(a.length, own.length), pb: pct(b.length, w.length) }; });
  const genres = pair(m => m.genres, groupBy([...own, ...w], m => m.genres).slice(0, 9).map(x => x[0])), decs = pair(m => m.decade, groupBy([...own, ...w], m => m.decade).map(x => x[0]).sort((a, b) => a - b));
  const max = r => Math.max(1, ...r.flatMap(x => [x.pa, x.pb]));
  const twin = (r, lab) => `<div class="tw-list"><div class="tw head"><span></span><span></span><span class="c">Collection</span><span class="c">Wishlist</span></div>${r.map(x => `<div class="tw"><span class="n">${esc(lab(x.k))}</span><span class="t"><i style="width:${x.pa / max(r) * 100}%;background:${VZ.own}" data-tip="${esc(tip(`${lab(x.k)} · collection`, x.a, x.pa + ' %'))}"${set(`${lab(x.k)} · collection`, x.a)}></i><i style="width:${x.pb / max(r) * 100}%;background:${VZ.wish}" data-tip="${esc(tip(`${lab(x.k)} · wishlist`, x.b, x.pb + ' %'))}"${set(`${lab(x.k)} · wishlist`, x.b)}></i></span><span class="c">${x.pa} %</span><span class="c">${x.pb} %</span></div>`).join('')}</div>
    <div class="legend"><span><i style="background:${VZ.own}"></i>Collection</span><span><i style="background:${VZ.wish}"></i>Wishlist</span></div>`;
  return `<div class="kpis four">
    ${kpi('Wishlist', w.length, 'films', `${w.filter(m => m.steel).length} en steelbook · ${w.filter(m => m.fmt === '4K').length} en 4K`)}${kpi('Pour tout avoir', `≈ ${Math.round(cost(w)).toLocaleString('fr-FR')}`, '€', 'd’après tes prix habituels')}
    ${kpi('Précommandes', soon.length, '', soon.length ? `${money(sum(soon, m => m.price), 2)} à prévoir` : 'aucune en cours')}${kpi('Prochaine arrivée', next ? daysUntil(next.added) : '–', next ? (daysUntil(next.added) > 1 ? 'jours' : 'jour') : '', next ? esc(next.title) : '')}
  </div>
  ${w.length ? `<div class="st-grid">
    ${card('Mes envies ressemblent-elles à ma collection ?', twin(genres, k => k), 's6')}${card('Et par époque ?', twin(decs, k => `Années ${k}`), 's6')}
    ${card('Réalisateurs les plus présents', `<div class="two">${people(w, m => m.directors, D.narrow ? 6 : 12)}</div>`, 's6')}
    ${card('Éditions visées', `<div class="table-wrap"><table class="table st-table"><thead><tr><th>Édition</th><th class="num">Films</th><th class="num">Prix habituel</th><th class="num">Total</th></tr></thead><tbody>${ed.map(([k, f]) => `<tr${set(`Wishlist · ${k}`, f)}><td><b>${esc(k)}</b></td><td class="num">${f.length}</td><td class="num">≈ ${eur(usualPrice(f[0]))}</td><td class="num">≈ ${eur(cost(f))}</td></tr>`).join('')}<tr class="tot"><td><b>Total</b></td><td class="num">${w.length}</td><td></td><td class="num">≈ ${eur(cost(w))}</td></tr></tbody></table></div>`, 's6')}
  </div>` : ''}`;
}

/* ---------- 7. Trophées ---------- */
function trophies(o) {
  const films = onePer(o), n = f => o.filter(f).length, nf = f => films.filter(f).length, g = s => nf(m => m.genres.some(x => fold(x).includes(s))), worth = sum(o, m => m.value), seen = nf(isSeen);
  const bingo = ['directors', 'sagas', 'actors'].reduce((t, k) => t + Object.keys(BINGO[k].ref()).filter(name => bingoState(k, name).done).length, 0);
  return [
    ['📼', '50 films', 50, films.length], ['📀', '100 films', 100, films.length], ['🏛️', '250 films', 250, films.length], ['✨', '50 films en 4K', 50, n(m => m.fmt === '4K')], ['💎', '100 films en 4K', 100, n(m => m.fmt === '4K')],
    ['🛡️', '25 steelbooks', 25, n(m => m.steel)], ['⚔️', '100 steelbooks', 100, n(m => m.steel)], ['🚀', '25 films de SF', 25, g('science')], ['🦇', "10 films d'horreur", 10, g('horreur')], ['🎞️', "10 films d'avant 1980", 10, nf(m => m.year && m.year < 1980)],
    ['🇫🇷', '10 films français', 10, nf(m => m.country === 'France')], ['🌍', '5 pays différents', 5, uniq(o.map(m => m.country).filter(Boolean)).length], ['🎬', '100 réalisateurs différents', 100, uniq(o.flatMap(m => m.directors)).length],
    ['🔊', '50 pistes Dolby Atmos', 50, n(m => m.audio === 'Dolby Atmos')], ['🌈', '50 disques Dolby Vision', 50, n(m => m.hdr === 'Dolby Vision')], ['💰', 'Collection à 5 000 €', 5000, Math.round(worth), true], ['🎯', 'Un bingo complété', 1, bingo], ['🏅', '5 bingos complétés', 5, bingo],
    ...(seen ? [['🍿', '50 films vus', 50, seen], ['👑', 'Tout vu', films.length, seen]] : []),
  ].map(([ic, nm, goal, cur, eur]) => ({ ic, nm, goal, cur, eur, k: Math.min(1, cur / goal) })).sort((a, b) => b.k - a.k);
}
function tabTrophies() {
  const T = trophies(D.all), won = T.filter(t => t.k === 1), todo = T.filter(t => t.k < 1), f = (t, v) => t.eur ? eur(v) : v;
  return `${todo.length ? `<div class="section-title">Les plus proches</div><div class="next-t">${todo.map(t => `<div class="nt"><span class="ic">${t.ic}</span><div><div class="nm">${t.nm}</div><div class="prog"><div style="width:${t.k * 100}%"></div></div></div><b>${f(t, t.cur)}<small>encore ${f(t, t.goal - t.cur)}</small></b></div>`).join('')}</div>` : ''}
    <div class="section-title">Débloqués <small>${won.length} sur ${T.length}</small></div><div class="trophies">${won.map(t => `<div class="trophy won"><div class="ic">${t.ic}</div><div class="nm">${t.nm}</div><div class="pc">tu en es à ${f(t, t.cur)}</div></div>`).join('')}</div>`;
}

/* ==========================================================
   GRAPHIQUES SVG (dessinés à la largeur réelle)
   ========================================================== */
const svgText = (x, y, t, cls = 'ax', anchor = 'middle') => `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" class="${cls}" text-anchor="${anchor}">${t}</text>`;
const DRAW = {
  /* Cumul mois par mois : prix payé et valeur actuelle des films déjà achetés à cette date */
  line(el) {
    const { o, P } = D, W = el.clientWidth, H = D.narrow ? 230 : 290, L = 52, R = 62, T = 14, B = 26;
    const from = P.prev ? P.from.slice(0, 7) : [...o].map(m => m.added).sort()[0].slice(0, 7), ks = monthRange(from, (P.to > TODAY ? TODAY : P.to).slice(0, 7));
    let a = 0, b = 0; const pts = ks.map(k => { const f = o.filter(m => m.added.slice(0, 7) === k); a += sum(f, m => m.price); b += sum(f, m => m.value); return { k, a, b, n: f.length }; });
    if (pts.length < 2) { el.innerHTML = '<div class="dim">Il faut au moins deux mois d’achats pour tracer la courbe.</div>'; return; }
    const sc = scale(Math.max(a, b)), X = i => L + i / (pts.length - 1) * (W - L - R), Y = v => H - B - v / sc.top * (H - T - B);
    const path = key => pts.map((p, i) => `${i ? 'L' : 'M'}${X(i).toFixed(1)},${Y(p[key]).toFixed(1)}`).join('');
    const yearly = pts.length > 14, end = pts[pts.length - 1];
    let ya = Y(end.a), yb = Y(end.b); if (Math.abs(ya - yb) < 16) { const mid = (ya + yb) / 2, s = yb <= ya ? -8 : 8; yb = mid + s; ya = mid - s; }
    el.innerHTML = `<svg width="${W}" height="${H}" role="img" aria-label="Payé ${eur(end.a)}, vaut ${eur(end.b)}">
      ${Array.from({ length: sc.n + 1 }, (_, i) => `<line x1="${L}" x2="${W - R}" y1="${Y(i * sc.step)}" y2="${Y(i * sc.step)}" class="gl"/>${svgText(L - 8, Y(i * sc.step) + 4, eur(i * sc.step), 'ax', 'end')}`).join('')}
      ${pts.map((p, i) => yearly ? (p.k.endsWith('-01') ? svgText(X(i), H - 6, p.k.slice(0, 4)) : '') : (!D.narrow || i % 2 === 0 ? svgText(X(i), H - 6, MON_S[+p.k.slice(5) - 1].replace('.', '')) : '')).join('')}
      <path d="${path('b')}${[...pts].reverse().map((p, i) => `L${X(pts.length - 1 - i).toFixed(1)},${Y(p.a).toFixed(1)}`).join('')}Z" fill="${VZ.up}" opacity=".12"/>
      <path d="${path('a')}" fill="none" stroke="${VZ.paid}" stroke-width="2" stroke-linejoin="round"/><path d="${path('b')}" fill="none" stroke="${VZ.up}" stroke-width="2" stroke-linejoin="round"/>
      <circle cx="${X(pts.length - 1)}" cy="${Y(end.a)}" r="4" fill="${VZ.paid}" class="ring"/><circle cx="${X(pts.length - 1)}" cy="${Y(end.b)}" r="4" fill="${VZ.up}" class="ring"/>
      ${svgText(W - R + 9, yb + 4, eur(end.b), 'sl', 'start')}${svgText(W - R + 9, ya + 4, eur(end.a), 'sl', 'start')}
      <g class="cross" visibility="hidden"><line y1="${T}" y2="${H - B}" class="cr"/><circle r="4" fill="${VZ.paid}" class="ring"/><circle r="4" fill="${VZ.up}" class="ring"/></g></svg>
      <div class="legend"><span><i style="background:${VZ.up}"></i>Valeur aujourd’hui</span><span><i style="background:${VZ.paid}"></i>Prix payé</span><span class="dim">cumul des achats, mois par mois</span></div>`;
    const g = $('.cross', el), svg = $('svg', el), [l, ca, cb] = g.children;
    const move = e => {
      const i = Math.max(0, Math.min(pts.length - 1, Math.round((e.clientX - svg.getBoundingClientRect().left - L) / (W - L - R) * (pts.length - 1)))), p = pts[i], x = X(i);
      g.setAttribute('visibility', 'visible'); l.setAttribute('x1', x); l.setAttribute('x2', x); ca.setAttribute('cx', x); ca.setAttribute('cy', Y(p.a)); cb.setAttribute('cx', x); cb.setAttribute('cy', Y(p.b));
      tipOn(`<b>${MONTHS[+p.k.slice(5) - 1]} ${p.k.slice(0, 4)}</b><br>Vaut ${eur(p.b)}<br>Payé ${eur(p.a)}<br><span class="dim">${p.n ? plural(p.n, 'film') + ' ce mois-là' : 'aucun achat ce mois-là'}</span>`, e.clientX, e.clientY);
    };
    svg.addEventListener('pointermove', move); svg.addEventListener('pointerdown', move);
    svg.addEventListener('pointerleave', () => { g.setAttribute('visibility', 'hidden'); tipOff(); });
  },
  /* Un point par film ; au-dessus de la diagonale, il vaut plus que son prix */
  scatter(el) {
    const pts = D.o.filter(m => m.price > 0 && m.value != null), W = el.clientWidth, H = Math.round(Math.min(400, Math.max(260, W * .62))), L = 46, R = 12, T = 12, B = 40;
    const sx = scale(Math.max(...pts.map(m => m.price))), sy = scale(Math.max(...pts.map(m => m.value))), X = v => L + v / sx.top * (W - L - R), Y = v => H - B - v / sy.top * (H - T - B), lim = Math.min(sx.top, sy.top);
    const byGap = [...pts].sort((a, b) => (b.value - b.price) - (a.value - a.price)), named = byGap.filter(m => m.value > m.price).slice(0, 2);
    const color = m => m.value > m.price ? VZ.up : m.value < m.price ? VZ.loss : VZ.rest, up = pts.filter(m => m.value > m.price), down = pts.filter(m => m.value < m.price);
    /* Les films au même endroit forment un seul point, plus gros, qui ouvre leur liste */
    const dots = [];
    pts.forEach(m => { const x = X(m.price), y = Y(m.value), d = dots.find(d => color(d.f[0]) === color(m) && Math.hypot(d.x - x, d.y - y) < 9); d ? d.f.push(m) : dots.push({ x: +x.toFixed(1), y: +y.toFixed(1), f: [m] }); });
    dots.sort((a, b) => b.f.length - a.f.length); // les petits points par-dessus les gros
    dots.forEach(d => { const [m] = d.f, n = d.f.length; d.at = n > 1 ? `${set(`Autour de ${eur(m.price)} payés, ${eur(m.value)} de valeur`, d.f)} data-tip="${esc(tip(`≈ ${eur(m.price)} payés, ≈ ${eur(m.value)} de valeur`, d.f))}"` : `data-k="${esc(m.key)}" data-tip="${esc(`<b>${esc(m.title)}</b><br>Payé ${money(m.price, 2)}, vaut ${eur(m.value)}<br>${gain(m.value - m.price)}`)}"`; });
    el.innerHTML = `<svg width="${W}" height="${H}" role="img" aria-label="${up.length} films valent plus que leur prix, ${down.length} valent moins">
      ${Array.from({ length: sy.n + 1 }, (_, i) => `<line x1="${L}" x2="${W - R}" y1="${Y(i * sy.step)}" y2="${Y(i * sy.step)}" class="gl"/>${svgText(L - 8, Y(i * sy.step) + 4, eur(i * sy.step), 'ax', 'end')}`).join('')}
      ${Array.from({ length: sx.n + 1 }, (_, i) => svgText(X(i * sx.step), H - B + 17, eur(i * sx.step), 'ax', i === sx.n ? 'end' : 'middle')).join('')}${svgText((L + W - R) / 2, H - 5, 'Prix payé')}
      <line x1="${X(0)}" y1="${Y(0)}" x2="${X(lim)}" y2="${Y(lim)}" class="diag"/>${svgText(X(lim) - 2, Y(lim) + 30, 'valeur = prix', 'ax', 'end')}
      ${dots.map(d => `<circle cx="${d.x}" cy="${d.y}" r="12" class="pt-hit" ${d.at}/>`).join('')}${dots.map(d => `<circle cx="${d.x}" cy="${d.y}" r="${d.f.length > 1 ? 6.5 : 4.5}" fill="${color(d.f[0])}" class="ring pt" ${d.at}/>`).join('')}
      ${named.map(m => { const right = X(m.price) + 10 + m.title.length * 7 < W; return svgText(X(m.price) + (right ? 10 : -10), Y(m.value) + 4, esc(m.title.length > 26 ? m.title.slice(0, 25) + '…' : m.title), 'sl', right ? 'start' : 'end'); }).join('')}</svg>
      <div class="legend"><span${set('Valent plus que leur prix', up)}><i style="background:${VZ.up}"></i>▲ Vaut plus <b>${up.length}</b></span><span${set('Valent moins que leur prix', down)}><i style="background:${VZ.loss}"></i>▼ Vaut moins <b>${down.length}</b></span>${dots.some(d => d.f.length > 1) ? '<span class="dim">gros point = plusieurs films</span>' : ''}</div>`;
  },
};
