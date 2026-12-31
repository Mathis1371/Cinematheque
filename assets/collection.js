/* ==========================================================
   Cinémathèque — INVENTAIRE ET INDEX
   Inventaire (tableur ou papier) et index A–Z.
   ========================================================== */
'use strict';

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
  view.innerHTML = `<div class="page wrap inv"><div class="page-head"><div><h1 class="page-title">Inventaire</h1><div class="page-sub">${plural(onePer(films).length, 'film')}${nEditions(films)} au ${fmtDate(TODAY)}</div></div>
      <div class="head-acts"><button class="btn" id="iCsv">${ICON.dl} Tableur</button><button class="btn primary" id="iPrint">Imprimer / PDF</button></div></div>
    <div class="inv-sum"><div><span>${nEditions(films) ? 'Éditions' : 'Films'}</span><b>${films.length}</b></div><div><span>Prix payé</span><b>${money(sum(films, m => m.price), 2)}</b></div><div><span>Valeur estimée</span><b>${money(sum(films, m => m.value), 2)}</b></div></div>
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

/* Demande au navigateur de ne pas effacer « vu », notes et prix visés tout seul quand la place manque */
navigator.storage?.persist?.().catch(() => { });
