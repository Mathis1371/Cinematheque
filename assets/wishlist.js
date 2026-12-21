/* ==========================================================
   Cinémathèque — WISHLIST
   Prix visés et liste de cadeaux à partager.
   Choix de Mathis : aucune priorité ni classement des envies, et pas de bandeau de chiffres en haut de la page.
   ========================================================== */
'use strict';

S.user.wish ??= {};      // { clé du film: { t: prix visé } }
const SITE_URL = /\.github\.io$/.test(location.hostname) ? location.origin + location.pathname : 'https://mathis1371.github.io/Cinematheque/';

const wMeta = m => (m && S.user.wish[m.key]) || {};
function setTarget(key, v) {
  const o = { ...(S.user.wish[key] || {}), t: v };
  if (!v) delete o.t;
  if (Object.keys(o).length) S.user.wish[key] = o; else delete S.user.wish[key];
  saveUser();
}

/* ---------- Prix : prix visé, sinon estimation d'après tes achats ---------- */
let PREF = null;
function priceRef() {
  if (PREF && PREF.src === S.movies) return PREF;
  const by = {}, all = [];
  S.movies.filter(m => !m.wish && m.price > 0).forEach(m => { (by[m.fmt + '|' + m.ed] ||= []).push(m.price); (by[m.fmt + '|'] ||= []).push(m.price); all.push(m.price); });
  const r = {}; for (const k in by) if (by[k].length >= 2) r[k] = median(by[k]);
  return (PREF = { src: S.movies, r, all: median(all) || 25 });
}
const usualPrice = m => { const P = priceRef(); return P.r[m.fmt + '|' + m.ed] ?? P.r[m.fmt + '|'] ?? P.all; };
function wishPrice(m) { const t = wMeta(m).t; return t ? { v: t, est: false } : { v: usualPrice(m), est: true }; }

/* ---------- Bloc dans la fiche d'un film de la wishlist ---------- */
function wishSheetHTML(m) {
  const t = wMeta(m).t, est = usualPrice(m);
  return `<div class="wpanel"><div class="lbl">Prix visé</div><div class="wtarget"><input class="input" type="number" inputmode="decimal" min="0" step="0.5" id="wT" value="${t || ''}" placeholder="${Math.round(est)}" aria-label="Prix visé"><span>€</span></div>
    <div class="dim">tu paies d’habitude ≈ ${money(est)} ${m.fmt || ''} ${m.ed ? m.ed.toLowerCase() : ''}</div></div>`;
}
function bindWishSheet(ov, m) {
  const i = $('#wT', ov); if (!i) return;
  i.onchange = () => { const v = Math.max(0, +i.value || 0); setTarget(m.key, v); toast(v ? `Prix visé : ${money(v, 2)}` : 'Prix visé retiré'); refreshBehind(); };
}

/* ==========================================================
   LISTE DE CADEAUX : tu coches des films, tu envoies un lien
   Le lien contient seulement les identifiants : la page affiche l'état actuel de la collection en ligne,
   donc un film acheté entre-temps y apparaît comme « déjà trouvé ».
   ========================================================== */
const edText = m => [m.fmt === '4K' ? '4K Ultra HD' : m.fmt, m.ed].filter(Boolean).join(' · ') || 'Blu-ray ou 4K';
const packId = m => encodeURIComponent(/^tt\d+$/.test(m.key) ? m.key.slice(2) : m.key);
const unpackId = x => { x = decodeURIComponent(x); return S.byKey.get(/^\d+$/.test(x) ? 'tt' + x : x); };

function openShare() {
  const all = list('wish').sort((a, b) => a.ftitle.localeCompare(b.ftitle));
  const U = S.ui.share ||= { title: nowD.getMonth() === 11 ? 'Ma liste de Noël' : 'Ma liste de cadeaux', keys: [] };
  const sel = new Set(U.keys.filter(k => S.byKey.get(k)?.wish));
  let q = '', only = '';
  const ov = overlay(`<div class="editor share" style="width:min(640px,100%)"><div class="editor-h"><h2>${ico('gift')} Liste de cadeaux</h2><button class="icon-btn" data-close aria-label="Fermer">${ICON.x}</button></div>
    <div class="editor-b"><p class="muted" style="margin:0 0 14px">Coche les films à mettre dans la liste, puis envoie le lien à tes proches : ils voient l'édition exacte et où l'acheter.</p>
      <div class="form-grid"><div class="c6"><label for="shT">Titre de la liste</label><input class="input" id="shT" maxlength="60" value="${esc(U.title)}"></div></div>
      <div class="sh-tools"><div class="field">${ICON.search}<input class="input" id="shQ" type="search" placeholder="Filtrer…" autocomplete="off" aria-label="Filtrer les films"></div>
        <div class="chips">${[['', 'Tous'], ['steel', 'Steelbooks'], ['sel', 'Cochés']].map(([k, l]) => `<button type="button" class="chip${k ? '' : ' on'}" data-only="${k}">${l}</button>`).join('')}</div></div>
      <div class="sh-list" id="shL"></div></div>
    <div class="editor-f"><span class="sh-n" id="shN"></span><button class="btn" id="shText">Copier en texte</button><button class="btn" id="shSee">Aperçu</button><button class="btn primary" id="shGo">${ICON.ext} Envoyer le lien</button></div></div>`);
  const box = $('#shL', ov);
  const picked = () => all.filter(m => sel.has(m.key));
  const hash = () => `#/liste/${encodeURIComponent(U.title || 'Ma liste')}/${picked().map(packId).join(',')}`;
  const count = () => { U.keys = [...sel]; saveUI(); $('#shN', ov).textContent = sel.size ? plural(sel.size, 'film') : 'Aucun film coché'; ['#shText', '#shSee', '#shGo'].forEach(s => $(s, ov).disabled = !sel.size); };
  const draw = () => {
    const l = (q ? searchMovies(q, all) : all).filter(m => only === 'steel' ? m.steel : only === 'sel' ? sel.has(m.key) : true);
    box.innerHTML = l.length ? l.map(m => `<label class="sh-row"><input type="checkbox" value="${esc(m.key)}"${sel.has(m.key) ? ' checked' : ''}><span class="th">${img(posterSrc(m, SZ.thumb), '')}</span><span class="tx"><b>${esc(m.title)}</b><small>${[m.year, edText(m)].filter(Boolean).join(' · ')}</small></span></label>`).join('') : '<div class="dim" style="padding:20px;text-align:center">Aucun film</div>';
  };
  box.addEventListener('change', e => { const k = e.target.value; if (e.target.checked) sel.add(k); else sel.delete(k); count(); });
  $('#shQ', ov).addEventListener('input', debounce(e => { q = e.target.value; draw(); }, 100));
  $$('[data-only]', ov).forEach(b => b.onclick = () => { only = b.dataset.only; $$('[data-only]', ov).forEach(x => x.classList.toggle('on', x === b)); draw(); });
  $('#shT', ov).addEventListener('input', e => { U.title = e.target.value.trim(); saveUI(); });
  $('[data-close]', ov).onclick = () => closeOverlay(ov);
  const copy = (t, ok) => (navigator.clipboard?.writeText(t) || Promise.reject()).then(() => toast(ok), () => prompt('Copie ce texte :', t));
  $('#shText', ov).onclick = () => copy(`${U.title || 'Ma liste'}\n` + picked().map(m => `• ${m.title}${m.year ? ` (${m.year})` : ''} — ${edText(m)}`).join('\n'), 'Liste copiée');
  $('#shSee', ov).onclick = () => { location.hash = hash(); };
  $('#shGo', ov).onclick = () => {
    const url = SITE_URL + hash();
    if (navigator.share && matchMedia('(pointer: coarse)').matches) navigator.share({ title: U.title, url }).catch(() => { });
    else copy(url, 'Lien copié : colle-le dans un message');
  };
  draw(); count();
}

/* Page ouverte par les proches : la liste seule, sans le reste du site */
function renderShared(title, ids) {
  const films = uniq(ids.split(',').map(unpackId).filter(Boolean));
  const todo = films.filter(m => m.wish), got = films.filter(m => !m.wish);
  document.title = title;
  view.innerHTML = `<div class="page wrap gift"><div class="page-head"><div><h1 class="page-title">${esc(title)}</h1>
      <div class="page-sub">${todo.length ? `${plural(todo.length, 'film')} en Blu-ray · vérifie bien l'édition indiquée avant d'acheter` : 'Tous les films de cette liste sont déjà trouvés 🎉'}</div></div></div>
    <div class="gift-grid">${todo.map(m => `<article class="gift-card"><div class="pp skel">${img([m.steel && editionSrc(m.alt), m.steel && m.alt, tm(m.poster, SZ.big), m.poster], m.title, m.steel && m.alt ? 'fit' : '')}</div>
      <div class="tx"><h2>${esc(m.title)}</h2><div class="muted">${[m.year, m.directors[0]].filter(Boolean).map(esc).join(' · ')}</div>
        <div class="ed">${m.fmt ? `<span class="pill ${m.fmt === '4K' ? 'k4' : 'br'}">${m.fmt === '4K' ? '4K Ultra HD' : 'Blu-ray'}</span>` : ''}${m.steel ? '<span class="pill steel">Boîtier métal (Steelbook)</span>' : ''}</div>
        <div class="buy">${shopLinks(m).filter(([n]) => ['Fnac', 'Amazon', 'Leboncoin', 'Vinted'].includes(n)).map(([n, u]) => `<a class="btn sm" href="${u}" target="_blank" rel="noopener">${n}</a>`).join('')}</div></div></article>`).join('')}</div>
    ${got.length ? `<div class="section-title">Déjà trouvés</div><div class="gift-got">${got.map(m => `<span>${ico('check')} ${esc(m.title)}</span>`).join('')}</div>` : ''}
    <a class="gift-back" href="#/wishlist">Ouvrir toute la Cinémathèque ›</a></div>`;
}
