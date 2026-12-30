/* ==========================================================
   Cinémathèque — VIE DE LA COLLECTION
   Films prêtés, inventaire (tableur ou papier) et index A–Z.
   Les prêts restent dans le navigateur, comme les prix visés : jamais dans movies.json, donc jamais en ligne.
   ========================================================== */
'use strict';

/* ---------- Prêts : { clé du film: { to: prénom, d: date } } ---------- */
S.user.loans ??= {};
const loanOf = m => m.owned && S.user.loans[m.key] || null;
const loanDays = l => Math.max(0, -daysUntil(l.d));
const loanAgo = l => { const n = loanDays(l); return !n ? "aujourd'hui" : n < 60 ? `${n} j` : `${Math.floor(n / 30.4)} mois`; };
const loanBadge = m => loanOf(m) ? '<div class="corner b"><span class="mini lent">PRÊTÉ</span></div>' : '';

function loanPanel(m) {
  const l = loanOf(m);
  return l ? `<div class="wpanel lent"><div class="lp"><div class="lbl">Prêté à</div><b>${esc(l.to)}</b> <span class="dim">depuis le ${fmtDate(l.d)}</span></div><button class="btn sm" id="mBack">${ico('check')} Rendu</button></div>` : '';
}
function bindLoan(ov, m) {
  const lend = $('#mLend', ov), back = $('#mBack', ov);
  const done = msg => { saveUser(); fillFilm(ov, m); refreshBehind(); toast(msg); };
  if (lend) lend.onclick = () => openLoan(m, done);
  if (back) back.onclick = () => { const { to } = loanOf(m); delete S.user.loans[m.key]; done(`« ${m.title} » est revenu de chez ${to}`); };
}
function openLoan(m, done) {
  const names = uniq([...(S.user.loanNames || []), ...Object.values(S.user.loans).map(l => l.to)]);
  const ov = overlay(`<div class="editor loan"><div class="editor-h"><h2>Prêter « ${esc(m.title)} »</h2><button class="icon-btn" data-close aria-label="Fermer">${ICON.x}</button></div>
    <form class="editor-b form-grid" autocomplete="off"><div class="c3"><label for="lnTo">À qui ?</label><input class="input" id="lnTo" required maxlength="40" placeholder="Prénom"></div>
      <div class="c3"><label for="lnD">Depuis le</label><input class="input" id="lnD" type="date" required max="${TODAY}" value="${TODAY}"></div>
      ${names.length ? `<div class="c6 chips">${names.slice(0, 8).map(n => `<button type="button" class="chip" data-n="${esc(n)}">${esc(n)}</button>`).join('')}</div>` : ''}
      <div class="c6 loan-ok"><button class="btn primary">Enregistrer le prêt</button></div></form></div>`);
  const to = $('#lnTo', ov);
  $('[data-close]', ov).onclick = () => closeOverlay(ov);
  $$('[data-n]', ov).forEach(b => b.onclick = () => { to.value = b.dataset.n; });
  $('form', ov).onsubmit = e => {
    e.preventDefault();
    const n = to.value.trim(); if (!n) { to.focus(); return; }
    S.user.loans[m.key] = { to: n, d: $('#lnD', ov).value || TODAY };
    S.user.loanNames = uniq([n, ...names]).slice(0, 8);
    closeOverlay(ov); done(`« ${m.title} » prêté à ${n}`);
  };
  setTimeout(() => to.focus(), 60);
}

/* ---------- Inventaire : pour l'assurance, ou pour garder une trace ---------- */
const invFilms = () => list('owned').sort((a, b) => a.ftitle.localeCompare(b.ftitle, 'fr'));
const invEd = m => [m.fmt, m.ed].filter(Boolean).join(' · ');
function invCSV() {
  const cell = v => `"${String(v ?? '').replace(/"/g, '""')}"`, num = v => v == null ? '' : v.toFixed(2).replace('.', ',');
  const rows = [['Titre', 'Année', 'Format', 'Édition', 'Éditeur', 'EAN', "Date d'ajout", "Prix d'achat (€)", 'Valeur estimée (€)'],
  ...invFilms().map(m => [m.title, m.year, m.fmt, m.ed, m.publisher, m.ean, m.added.split('-').reverse().join('/'), num(m.price), num(m.value)])];
  download(`inventaire-cinematheque-${TODAY}.csv`, '\ufeff' + rows.map(r => r.map(cell).join(';')).join('\r\n'), 'text/csv'); // ; et virgule décimale : ouvert tel quel par Excel et Numbers en français
}
function renderInventory() {
  const films = invFilms(), noVal = films.filter(m => m.value == null).length, noPrice = films.filter(m => m.price == null).length;
  view.innerHTML = `<div class="page wrap inv"><div class="page-head"><div><h1 class="page-title">Inventaire</h1><div class="page-sub">${plural(films.length, 'film')} au ${fmtDate(TODAY)}</div></div>
      <div class="head-acts"><button class="btn" id="iCsv">${ICON.dl} Tableur</button><button class="btn primary" id="iPrint">Imprimer / PDF</button></div></div>
    <div class="inv-sum"><div><span>Films</span><b>${films.length}</b></div><div><span>Prix payé</span><b>${money(sum(films, m => m.price), 2)}</b></div><div><span>Valeur estimée</span><b>${money(sum(films, m => m.value), 2)}</b></div></div>
    ${noVal || noPrice ? `<p class="dim inv-note">Non compté${noVal + noPrice > 1 ? 's' : ''} dans les totaux : ${[noPrice && `${plural(noPrice, 'film')} sans prix`, noVal && `${plural(noVal, 'film')} sans valeur estimée`].filter(Boolean).join(', ')}.</p>` : ''}
    <div class="table-wrap"><table class="table"><thead><tr><th>Titre</th><th class="hide-sm">Année</th><th>Édition</th><th class="hide-sm">Éditeur</th><th class="hide-sm">Ajouté le</th><th class="num">Payé</th><th class="num">Valeur</th></tr></thead>
    <tbody data-ctx>${films.map(m => `<tr data-k="${esc(m.key)}" tabindex="0"><td class="t">${esc(m.title)}</td><td class="hide-sm">${m.year || ''}</td><td>${esc(invEd(m))}</td><td class="hide-sm">${esc(m.publisher)}</td><td class="hide-sm">${m.added.split('-').reverse().join('/')}</td><td class="num">${m.price != null ? money(m.price, 2) : '–'}</td><td class="num">${m.value != null ? money(m.value, 2) : '–'}</td></tr>`).join('')}</tbody></table></div></div>`;
  $('#iCsv').onclick = invCSV;
  $('#iPrint').onclick = () => print();
}

/* ---------- Index A–Z : aller droit à une lettre quand la liste est triée par titre ---------- */
const azOf = m => { const c = m.ftitle.replace(/^[^a-z0-9]+/, '')[0] || '#'; return /[a-z]/.test(c) ? c.toUpperCase() : '#'; };
function azHTML(res, f) {
  if (f.sort !== 'title' || f.group || f.q || res.length < 40) return '';
  const ls = uniq(res.map(azOf));
  return ls.length < 5 ? '' : `<nav class="az" aria-label="Aller à une lettre">${ls.map(l => `<button type="button" data-l="${l}" aria-label="${l === '#' ? 'Chiffres' : 'Lettre ' + l}">${l}</button>`).join('')}</nav>`;
}
function bindAz(out, res) {
  const az = $('.az', out); if (!az) return;
  let cur = null;
  const go = b => {
    if (!b || b === cur) return;
    cur?.classList.remove('on'); cur = b; b.classList.add('on');
    const el = $$('[data-k]', out)[res.findIndex(m => azOf(m) === b.dataset.l)]; if (!el) return;
    const jump = () => el.scrollIntoView({ block: 'start', behavior: 'instant' });
    jump(); requestAnimationFrame(() => requestAnimationFrame(jump)); // les cartes voisines ont pris leur vraie hauteur
  };
  const at = e => { const r = az.getBoundingClientRect(), n = az.children.length; return az.children[Math.max(0, Math.min(n - 1, Math.floor((e.clientY - r.top) / r.height * n)))]; };
  const end = () => { cur?.classList.remove('on'); cur = null; };
  az.addEventListener('pointerdown', e => { e.preventDefault(); az.setPointerCapture(e.pointerId); go(at(e)); });
  az.addEventListener('pointermove', e => { if (az.hasPointerCapture(e.pointerId)) go(at(e)); });
  az.addEventListener('pointerup', end); az.addEventListener('pointercancel', end);
  az.addEventListener('click', e => { if (!e.detail) { go(e.target.closest('button')); end(); } }); // au clavier
}

/* Demande au navigateur de ne pas effacer ces données tout seul quand la place manque */
navigator.storage?.persist?.().catch(() => { });
