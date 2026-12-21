/* ==========================================================
   Cinémathèque — REMPLISSAGE AUTOMATIQUE d'une fiche
   Source : Wikidata (base libre, sans compte ni clé). Remplit titre français, année, durée, pays, genres,
   réalisation, casting et identifiant IMDb, et met une affiche provisoire venue de Wikipédia.
   Note IMDb : celle du fichier officiel qu'IMDb publie chaque jour, lue par serveur.py (« Lancer le site »).
   Sans le serveur, une page web n'y a pas accès : on prend celle de Cinemeta, parfois en retard de 0,1 ou 0,2
   pour les films récents, et on le signale. Le bouton de la page ⚙️ remet ensuite toutes les notes à jour.
   Ne touche jamais à un champ que tu as déjà rempli.
   ========================================================== */
'use strict';

const WD = 'https://www.wikidata.org/w/api.php';
async function wiki(url, params, again = true) {
  const r = await fetch(url + '?' + new URLSearchParams({ format: 'json', origin: '*', ...params }));
  if (r.status === 429 && again) { await new Promise(ok => setTimeout(ok, 3000)); return wiki(url, params, false); }
  if (r.status === 429) throw new Error('Wikidata reçoit trop de demandes, réessaie dans une minute');
  if (!r.ok) throw new Error('Wikidata ne répond pas');
  return r.json();
}
const wdText = x => (x?.fr || x?.mul || x?.en)?.value || '';

/* Recherche : les films les plus connus d'abord, et le titre exact en tête */
async function wdSearch(q) {
  const films = 'haswbstatement:P4947|P31=Q11424';
  const r = await wiki(WD, { action: 'query', list: 'search', srsearch: /^tt\d+$/.test(q) ? `haswbstatement:P345=${q}` : `${q} ${films}`, srlimit: 14, srsort: 'incoming_links_desc', srprop: '' });
  const ids = (r.query?.search || []).map(x => x.title);
  if (!ids.length) return [];
  const e = (await wiki(WD, { action: 'wbgetentities', ids: ids.join('|'), props: 'labels|descriptions', languages: 'fr|mul|en' })).entities || {};
  const k = tkey(q);
  const near = t => { const x = tkey(t); return x === k ? 0 : x.startsWith(k) ? 1 : 2; };
  return ids.map((id, i) => ({ id, i, title: wdText(e[id]?.labels), desc: wdText(e[id]?.descriptions) }))
    .filter(x => x.title && !/pornogra|érotique|série télé|épisode|episode of/i.test(x.desc))
    .sort((a, b) => near(a.title) - near(b.title) || a.i - b.i).slice(0, 7);
}

/* Genres de Wikidata → genres de la collection */
const WD_GENRES = [[/science-fiction|dystop|space opera|extraterrestre/, 'Science-fiction'], [/super-h[ée]ros/, 'Super héros'], [/horreur|horror|slasher/, 'Horreur'], [/thriller|suspense/, 'Thriller'], [/crimin|policier|gangster|casse|film noir|néo-noir/, 'Crime'], [/d'action/, 'Action'], [/aventure/, 'Aventure'], [/com[ée]die musicale|film musical/, 'Comédie musicale'], [/com[ée]die(?! musicale)/, 'Comédie'], [/satir|comédie noire/, 'Satire'], [/dram/, 'Drame'], [/fantasy|fantastique|merveilleux/, 'Fantastique'], [/animation|anime/, 'Animation'], [/guerre/, 'Guerre'], [/western/, 'Western'], [/biogra/, 'Biopic'], [/histori/, 'Histoire'], [/énigme|mystère/, 'Mystère'], [/amour|romantique|romance/, 'Romance'], [/famil|enfants/, 'Famille'], [/sport|football|boxe/, 'Sport'], [/catastrophe/, 'Catastrophe'], [/espion/, 'Espion'], [/péplum/, 'Péplum'], [/zombie/, 'Zombies'], [/vampire/, 'Vampire'], [/survie/, 'Survie'], [/monstre|kaiju/, 'Monstres']];
const toGenres = l => uniq(l.flatMap(t => WD_GENRES.filter(([re]) => re.test(t.toLowerCase())).map(x => x[1]))).slice(0, 4);

/* Notes officielles d'IMDb : { tt…: 8.3 | null }. Échoue si le site n'est pas ouvert avec « Lancer le site ». */
async function imdbNotes(ids, ms = 100000) {
  const r = await fetch('api/notes?ids=' + ids.join(','), { signal: AbortSignal.timeout(ms) });
  if (!r.ok) throw new Error(r.status === 503 ? 'Le fichier des notes IMDb est indisponible : vérifie ta connexion' : 'Relance le site avec « Lancer le site »');
  return r.json();
}
/* Note d'un film : { n: '8.3', sure: true }. Vide s'il n'est pas noté ou si rien ne répond : la fiche se remplit quand même. */
async function imdbNote(id) {
  if (!/^tt\d+$/.test(id || '')) return { n: '' };
  if (S.canSave) {
    try { const n = (await imdbNotes([id], 20000))[id]; return { n: n ? n.toFixed(1) : '', sure: true }; } catch (e) { /* on essaie l'autre source */ }
  }
  try {
    const r = await fetch(`https://v3-cinemeta.strem.io/meta/movie/${id}.json`, { signal: AbortSignal.timeout(5000) });
    const n = r.ok ? Number((await r.json()).meta?.imdbRating) : 0;
    return { n: n > 0 && n <= 10 ? n.toFixed(1) : '' };
  } catch (e) { return { n: '' }; }
}
/* Remet toutes les notes de la collection à la valeur officielle du jour */
async function refreshNotes() {
  const raws = S.raw.filter(r => /^tt\d+$/.test(r.id || '')), N = await imdbNotes(raws.map(r => r.id)), diff = [];
  S.raw = S.raw.map(r => {
    const now = N[r.id]; if (!now || Number(r.rating) === now) return r;
    const o = { ...r, rating: now }; derive(o, r); touch(o); // une copie, pas une retouche sur place : c'est ce que format.js attend pour réécrire la ligne
    diff.push({ title: r.title, old: r.rating, now }); return o;
  });
  if (diff.length) { build(); await persist(); }
  return { diff, total: raws.length, none: raws.filter(r => !N[r.id]).length };
}

async function wdFilm(qid) {
  const e = (await wiki(WD, { action: 'wbgetentities', ids: qid, props: 'labels|claims|sitelinks', languages: 'fr|mul|en', sitefilter: 'enwiki' })).entities[qid];
  const best = p => { const c = (e.claims[p] || []).filter(x => x.rank !== 'deprecated' && x.mainsnak.datavalue), top = c.filter(x => x.rank === 'preferred'); return (top.length ? top : c).map(x => x.mainsnak.datavalue.value); };
  const ref = p => best(p).map(v => v.id), imdb = best('P345')[0] || '', noteP = imdbNote(imdb); // demandée en même temps que le reste
  /* Animation : Wikidata range les voix à part (P725), et le casting classique (P161) est vide ou presque.
     Les doublages étrangers y sont signalés par leur langue (P407) : on garde la ou les langues d'origine (P364). */
  const vo = ref('P364'), actors = ref('P161'), voices = uniq((e.claims.P725 || []).filter(x => {
    const langs = (x.qualifiers?.P407 || []).map(q => q.datavalue?.value.id);
    return x.rank !== 'deprecated' && x.mainsnak.datavalue && (!langs.length || !vo.length || langs.some(l => vo.includes(l)));
  }).map(x => x.mainsnak.datavalue.value.id)), voiced = voices.length > actors.length;
  const dirs = ref('P57'), cast = voiced ? uniq([...voices, ...actors]).slice(0, 15) : actors.slice(0, 12), genres = ref('P136').slice(0, 12), country = ref('P495').slice(0, 1);
  const L = {}, ids = uniq([...dirs, ...cast, ...genres, ...country]).slice(0, 50);
  if (ids.length) Object.entries((await wiki(WD, { action: 'wbgetentities', ids: ids.join('|'), props: 'labels', languages: 'fr|mul|en' })).entities).forEach(([k, v]) => L[k] = wdText(v.labels));
  const names = a => a.map(x => L[x]).filter(Boolean);
  const years = best('P577').map(v => +v.time.slice(1, 5)).filter(Boolean), run = best('P2047')[0];
  const minutes = run && Math.round(+run.amount * (/Q25235$/.test(run.unit) ? 60 : /Q11574$/.test(run.unit) ? 1 / 60 : 1));
  let poster = '';
  if (e.sitelinks?.enwiki) {
    try {
      const p = Object.values((await wiki('https://en.wikipedia.org/w/api.php', { action: 'query', prop: 'pageimages', piprop: 'original', pilicense: 'any', redirects: 1, titles: e.sitelinks.enwiki.title })).query.pages)[0];
      if (p.original && p.original.height > p.original.width) poster = p.original.source.split('?')[0];
    } catch (err) { /* pas d'affiche : tant pis */ }
  }
  const note = await noteP;
  return { title: wdText(e.labels), year: years.length ? Math.min(...years) : '', runtime: minutes || '', country: names(country)[0] || '', directors: names(dirs).join(', '), people: names(cast).join(', '), voiced, genres: toGenres(names(genres)).join(', '), id: imdb, rating: note.n, sure: note.sure, poster, tmdb: best('P4947')[0] || '' };
}

function bindAutofill(box, form, { isNew, refresh }) {
  const F = form.elements;
  const LABEL = { title: 'titre', year: 'année', runtime: 'durée', country: 'pays', directors: 'réalisation', people: 'casting', genres: 'genres', id: 'identifiant IMDb', rating: 'note IMDb', poster: 'affiche provisoire' };
  form.addEventListener('input', e => { if (e.isTrusted) delete e.target.dataset.auto; });
  /* Depuis le Bingo, l'acteur ou le réalisateur du défi est déjà inscrit : ce n'est pas une saisie, la liste
     complète le remplace. On l'y garde toujours, sinon le film ne compterait pas dans le défi. */
  const names = t => t.split(',').map(x => x.trim()).filter(Boolean), given = {};
  if (isNew) ['directors', 'people'].forEach(n => { if (F[n].value.trim()) { given[n] = names(F[n].value); F[n].dataset.auto = 1; } });
  const withGiven = (n, v) => { const l = names(v || ''); return [...l, ...given[n].filter(g => !l.some(x => tkey(x) === tkey(g)))].join(', '); };
  box.innerHTML = isNew
    ? `<label>${ico('spark')} Remplissage automatique</label><div class="af-row"><input class="input" id="afQ" type="search" placeholder="Tape le titre du film puis Entrée…" autocomplete="off" value="${esc(F.title.value)}"><button type="button" class="btn primary" id="afGo">${ICON.search} Chercher</button></div><div id="afRes"></div>`
    : `<button type="button" class="btn sm" id="afGo">${ico('spark')} Compléter les champs vides</button><div id="afRes"></div>`;
  const q = $('#afQ', box), res = $('#afRes', box), go = $('#afGo', box);
  const say = t => { res.innerHTML = `<div class="af-msg">${t}</div>`; };
  let job = 0;

  const fill = async id => {
    const me = ++job; say('<span class="spin"></span> Je remplis la fiche…');
    const d = await wdFilm(id); if (me !== job) return;
    Object.keys(given).forEach(n => d[n] = withGiven(n, d[n]));
    const done = [];
    Object.keys(LABEL).forEach(n => {
      const el = F[n];
      if (!d[n]) { if (el.dataset.auto && el.value) { el.value = ''; delete el.dataset.auto; } return; } // ne garde rien d'un film choisi par erreur juste avant
      if (el.value.trim() && !el.dataset.auto && !(n === 'title' && isNew)) return;
      el.value = d[n]; el.dataset.auto = 1; done.push(n === 'people' && d.voiced ? 'casting (voix originales)' : LABEL[n]);
    });
    refresh();
    const tm = d.tmdb && `https://www.themoviedb.org/movie/${encodeURIComponent(d.tmdb)}`;
    const late = !d.sure && done.includes(LABEL.rating) ? ' La note peut avoir 0,1 ou 0,2 point de retard : seul « Lancer le site » lit la note officielle du jour.' : '';
    say(`${done.length ? `✓ Rempli : ${done.join(', ')}.${late}` : 'Rien à compléter : ces champs étaient déjà remplis.'}${tm ? `<br>Pour le reste : <a class="plink" href="${tm}/images/posters?image_language=fr" target="_blank" rel="noopener">affiches françaises ↗</a> · <a class="plink" href="${tm}/images/backdrops" target="_blank" rel="noopener">images paysage ↗</a> · <a class="plink" href="${tm}?language=fr-FR" target="_blank" rel="noopener">synopsis${d.rating ? '' : ' et note'} ↗</a>` : ''}`);
  };
  const guard = fn => async (...a) => { go.disabled = true; try { await fn(...a); } catch (e) { say('⚠️ ' + esc(navigator.onLine ? e.message : 'Il faut une connexion internet')); } go.disabled = false; };
  const search = guard(async () => {
    const t = isNew ? q.value.trim() : /^tt\d+$/.test(F.id.value.trim()) ? F.id.value.trim() : F.title.value.trim();
    if (!t) { q?.focus(); return; }
    const me = ++job; say('<span class="spin"></span> Recherche…');
    const l = await wdSearch(t); if (me !== job) return;
    if (!l.length) { say('Aucun film trouvé. Essaie le titre original, ou remplis la fiche à la main.'); return; }
    if (/^tt/.test(t)) { await fill(l[0].id); return; }
    res.innerHTML = `<div class="af-list">${l.map(x => `<button type="button" data-id="${x.id}"><b>${esc(x.title)}</b><span>${esc(x.desc)}</span></button>`).join('')}</div>`;
    $$('[data-id]', res).forEach(b => b.onclick = guard(() => fill(b.dataset.id)));
  });
  go.onclick = search;
  if (q) {
    q.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); search(); } });
    setTimeout(() => q.focus(), 250);
    if (q.value.trim()) search();
  }
}
