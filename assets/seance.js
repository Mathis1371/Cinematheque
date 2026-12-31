/* ==========================================================
   Cinémathèque — QUE REGARDER CE SOIR ?
   Un film tiré au sort, ou une soirée de plusieurs films autour d'un thème qui tient dans le temps disponible.
   ========================================================== */
'use strict';

const PAUSE = 10; // minutes entre deux films
const hm = min => `${pad(Math.floor(min / 60) % 24)}:${pad(min % 60)}`;
const hFr = min => `${Math.floor(min / 60) % 24}h${pad(min % 60)}`;
const toMin = v => { const [h, m] = String(v || '').split(':').map(Number); return Number.isFinite(h) ? h * 60 + (m || 0) : null; };
function nextStart() { const d = new Date(), q = Math.ceil((d.getHours() * 60 + d.getMinutes() + 5) / 15) * 15; return Math.max(q, 20 * 60 + 30) % 1440; }

/* Thèmes possibles avec les films disponibles : { titre, films } */
function evenings(pool, kind) {
  const out = [], by = (get, label) => { const g = {}; pool.forEach(m => get(m).forEach(k => (g[k] ||= []).push(m))); Object.entries(g).forEach(([k, films]) => films.length > 1 && out.push({ kind: label, name: k, films })); };
  if (!kind || kind === 'saga') by(m => sagasOf(m), 'Saga');
  if (!kind || kind === 'director') by(m => m.directors, 'Réalisé par');
  if (!kind || kind === 'actor') by(m => m.people.slice(0, 5), 'Avec');
  if (!kind || kind === 'mood') by(m => m.decade ? m.genres.map(g => `${g}, années ${m.decade}`) : [], 'Ambiance');
  return out;
}
/* Tire un programme de 2 à 4 films tenant dans « room » minutes ; null si rien ne tient */
function compose(pool, kind, room, last) {
  const themes = shuffle(evenings(pool, kind));
  let best = null;
  for (const t of themes.slice(0, 160)) {
    for (let k = 0; k < 6; k++) {
      let left = room; const pick = [];
      for (const m of shuffle(t.films)) { const need = m.runtime + (pick.length ? PAUSE : 0); if (need <= left && pick.length < 4) { pick.push(m); left -= need; } }
      if (pick.length < 2) continue;
      pick.sort((a, b) => (a.year || 0) - (b.year || 0) || a.ftitle.localeCompare(b.ftitle));
      const id = pick.map(m => m.key).join();
      if (id !== last) { const p = { ...t, pick, left, id }; if (!best || left < best.left) best = p; if (left < 45) return p; }
    }
    if (best && Math.random() < .25) return best; // varie les soirées : pas toujours celle qui remplit le mieux
  }
  return best;
}

function openRandom() {
  const o = list('owned');
  const genres = uniq(o.flatMap(m => m.genres)).sort((a, b) => a.localeCompare(b, 'fr'));
  const U = S.ui.tonight ||= { mode: 'one', unseen: true };
  const ov = overlay(`<div class="editor" style="width:min(560px,100%)"><div class="editor-h"><h2>${ico('dice')} Que regarder ce soir ?</h2><button class="icon-btn" data-close aria-label="Fermer">${ICON.x}</button></div>
    <div class="roulette">
      <div class="seg sm wide" id="rMode"><button data-v="one">Un film</button><button data-v="many">Plusieurs films</button></div>
      <div id="rOne"><div class="roul-stage" id="rStage"><div class="ph">${ico('dice')}</div></div><div class="roul-title" id="rTitle">Prêt à tirer au sort</div><div class="muted" id="rSub" style="margin-top:6px;min-height:22px"></div></div>
      <div id="rMany" class="hidden"></div>
      <div class="form-grid" style="text-align:left;margin-top:18px">
        <div class="c3" data-m="one"><label for="rG">Genre</label><select class="select" id="rG"><option value="">Peu importe</option>${genres.map(g => `<option>${esc(g)}</option>`).join('')}</select></div>
        <div class="c3" data-m="one"><label for="rD">Durée</label><select class="select" id="rD"><option value="">Peu importe</option><option value="105">Moins de 1h45</option><option value="130">Moins de 2h10</option><option value="999">Une grosse soirée</option></select></div>
        <div class="c2" data-m="many"><label for="rS">Début</label><input class="input" type="time" id="rS" value="${hm(nextStart())}"></div>
        <div class="c2" data-m="many"><label for="rE">Fini avant</label><input class="input" type="time" id="rE" value="${U.end || '01:00'}"></div>
        <div class="c2" data-m="many"><label for="rT">Thème</label><select class="select" id="rT"><option value="">Surprise</option><option value="saga">Même saga</option><option value="director">Même réalisateur</option><option value="actor">Même acteur</option><option value="mood">Même genre, même époque</option></select></div>
        <div class="c6"><label class="check"><input type="checkbox" id="rU"${U.unseen ? ' checked' : ''}> Seulement les films que je n'ai pas encore vus</label></div>
      </div>
      <div class="roul-acts"><button class="btn primary" id="rGo"></button><button class="btn hidden" id="rOpen">${ICON.info} Voir la fiche</button></div></div></div>`);
  const q = s => $(s, ov);
  q('[data-close]').onclick = () => closeOverlay(ov);
  let spinning = false, winner = null, last = '';
  const pool = () => onePer(o).filter(m => !q('#rU').checked || !isSeen(m));
  const mode = v => {
    U.mode = v; saveUI();
    $$('#rMode button', ov).forEach(b => b.classList.toggle('on', b.dataset.v === v));
    $$('[data-m]', ov).forEach(x => x.classList.toggle('hidden', x.dataset.m !== v));
    q('#rOne').classList.toggle('hidden', v !== 'one'); q('#rMany').classList.toggle('hidden', v !== 'many');
    q('#rOpen').classList.toggle('hidden', v !== 'one' || !winner);
    q('#rGo').innerHTML = `${ICON.dice} ${v === 'one' ? (winner ? 'Relancer' : 'Lancer') : 'Autre programme'}`;
    if (v === 'many') evening();
  };
  function evening() {
    const a = toMin(q('#rS').value) ?? nextStart(), e = toMin(q('#rE').value) ?? 60;
    const room = ((e - a) % 1440 + 1440) % 1440;
    const p = compose(pool().filter(m => m.runtime), q('#rT').value, room, last), box = q('#rMany');
    if (!p) { box.innerHTML = `<div class="empty" style="padding:26px 10px"><h3>Rien ne tient entre ${hFr(a)} et ${hFr(e)}</h3><p>Finis plus tard, change de thème${q('#rU').checked ? ' ou décoche « pas encore vus »' : ''}.</p></div>`; return; }
    last = p.id; let t = a;
    box.innerHTML = `<div class="ev-head"><span class="dim">${p.kind}</span> <b>${esc(p.name)}</b></div><div class="ev-list">${p.pick.map((m, i) => {
      const s = t, f = t + m.runtime; t = f + PAUSE;
      return `${i ? `<div class="ev-pause">${PAUSE} min de pause</div>` : ''}<div class="ev-film" data-k="${esc(m.key)}" tabindex="0" role="button"><span class="h">${hFr(s)}</span><span class="th">${img(posterSrc(m, SZ.thumb), '')}</span><span class="tx"><b>${esc(m.title)}</b><small>${[m.year, fmtRt(m.runtime), m.rating && '★ ' + m.rating].filter(Boolean).join(' · ')}</small></span></div>`;
    }).join('')}</div><div class="ev-end">Fin à <b>${hFr(t - PAUSE)}</b></div>`;
  }
  $$('#rMode button', ov).forEach(b => b.onclick = () => mode(b.dataset.v));
  ['#rS', '#rE', '#rT', '#rU'].forEach(s => q(s).addEventListener('change', () => { U.end = q('#rE').value; U.unseen = q('#rU').checked; saveUI(); if (U.mode === 'many') evening(); }));
  q('#rGo').onclick = () => {
    if (U.mode === 'many') { evening(); return; }
    if (spinning) return;
    const g = q('#rG').value, d = +q('#rD').value;
    const cand = pool().filter(m => (!g || m.genres.includes(g)) && (!d || (d === 999 ? m.runtime > 150 : m.runtime && m.runtime <= d)));
    if (!cand.length) { q('#rTitle').textContent = 'Aucun film ne correspond'; q('#rSub').textContent = 'Assouplis les critères.'; return; }
    spinning = true; q('#rOpen').classList.add('hidden');
    const stage = q('#rStage'); stage.classList.remove('win');
    const pre = shuffle(cand).slice(0, 20); pre.forEach(m => { const i = new Image(); i.src = tm(m.poster, SZ.mid); });
    winner = cand[Math.random() * cand.length | 0];
    let delay = calmMotion.matches ? 999 : 60, n = calmMotion.matches ? 1 : 0;
    const tick = () => {
      if (!ov.isConnected) return;
      const end = n > 0 && delay > 340, m = end ? winner : pre[n++ % pre.length];
      stage.innerHTML = img(posterSrc(m, end ? SZ.big : SZ.mid), m.title); q('#rTitle').textContent = m.title; q('#rSub').textContent = '';
      if (end) {
        spinning = false; stage.classList.add('win');
        const now = new Date(), f = now.getHours() * 60 + now.getMinutes() + (winner.runtime || 0);
        q('#rSub').innerHTML = `${[winner.year, fmtRt(winner.runtime), esc(winner.directors[0] || '')].filter(Boolean).join(' · ')}<br><span class="dim">${winner.runtime ? `lancé maintenant, il finit à ${hFr(f)} · ` : ''}tiré parmi ${plural(cand.length, 'film')}</span>`;
        if (U.mode === 'one') { q('#rGo').innerHTML = ICON.dice + ' Relancer'; q('#rOpen').classList.remove('hidden'); }
        return;
      }
      delay *= 1.12; setTimeout(tick, delay);
    };
    tick();
  };
  q('#rOpen').onclick = () => { closeOverlay(ov); openFilm(winner.key, [winner.key]); };
  mode(U.mode);
}
