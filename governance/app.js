/* CRUX Policy – one place to answer, read and change the company's policies.
   Data lives in Supabase and is reached only through checked functions with each person's own link (?k=...). */
'use strict';
const SUPA = 'https://pahzxpileudulljgaciw.supabase.co', PUB = 'sb_publishable_L2ykSIC91lAxg1Verk-8yQ_rP9-p80F';
const S = { k: null, me: null, meta: {}, qs: [], ans: {}, docs: [], dmap: {}, projects: [], dept: null, qi: {}, extra: {}, docCache: {}, since: null, view: 'questions', busy: {} };
const $ = (s, el = document) => el.querySelector(s);
const E = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const toast = (m, ms = 2600) => { const t = $('#toast'); t.textContent = m; t.classList.add('show'); clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove('show'), ms); };
const when = t => t ? new Date(t).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '';

async function rpc(fn, body) {
  const r = await fetch(`${SUPA}/rest/v1/rpc/${fn}`, { method: 'POST', headers: { apikey: PUB, 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const j = await r.json().catch(() => null);
  if (!r.ok) throw new Error((j && (j.message || j.hint)) || ('Error ' + r.status));
  if (j && j.denied) throw new Error(j.error || 'Not allowed');
  return j;
}
async function fn(body) {
  const r = await fetch(`${SUPA}/functions/v1/gq-apply`, { method: 'POST', headers: { apikey: PUB, 'Content-Type': 'application/json' }, body: JSON.stringify({ k: S.k, ...body }) });
  const j = await r.json().catch(() => ({ error: 'No response' }));
  if (!r.ok || j.error) throw new Error(j.error || ('Error ' + r.status));
  return j;
}

/* ---------------- values written into the documents ---------------- */
function inr(n) { let s = String(Math.round(+n)), h = s.slice(0, -3), t = s.slice(-3); while (h.length > 2) { t = h.slice(-2) + ',' + t; h = h.slice(0, -2); } return h ? h + ',' + t : t; }
function fmt(kind, v) {
  if (v === undefined || v === null || v === '') return null;
  switch (kind) {
    case 'ordinal': { const n = +v, s = (n % 100 >= 10 && n % 100 <= 20) ? 'th' : ({ 1: 'st', 2: 'nd', 3: 'rd' }[n % 10] || 'th'); return n + s; }
    case 'int': return String(parseInt(v, 10));
    case 'days': return parseInt(v, 10) + ' days';
    case 'rupee': return '₹' + inr(v);
    case 'rupee_holds': return '₹' + inr(v) + ' (holds)';
    case 'upto_pct': return 'Up to ' + parseInt(v, 10) + '%';
    default: return String(v);
  }
}
function paramValues() {
  const out = {};
  for (const q of S.qs) if (q.type === 'value') { const a = S.ans[q.id]; if (a && a.value && typeof a.value === 'object') for (const f of q.fields || []) if (a.value[f.param] !== undefined && a.value[f.param] !== '') out[f.param] = a.value[f.param]; }
  return out;
}
function inl(s) {
  const P = S.pv || {};
  let h = E(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>');
  if (window.ASSIST && !S.noLinks) h = ASSIST.linkRefs(h, S.renderSelf);
  return h.replace(/⟦p:([a-z_]+)\|([^⟧]*)⟧/g, (m, name, def) => {
    const kind = (S.meta.params || {})[name]?.fmt, v = fmt(kind, P[name]);
    return `<span class="pv${v ? ' set' : ''}" data-p="${name}" title="${v ? 'Set by a department answer' : 'Standard value – a department can change it'}">${v ? E(v) : def}</span>`;
  });
}

/* ---------------- document rendering (same layout as the books) ---------------- */
function blocks(bl, sn, svg, si) {
  let h = '', k = 0;
  const A = (bi, i) => si == null ? '' : ` data-a="${si}.${bi}${i == null ? '' : '.' + i}"`;   // line position for comments
  for (const [bi, b] of (bl || []).entries()) {
    if (!b || typeof b !== 'object') continue;
    if ('h2' in b) { k++; h += `<h3${A(bi)}>${sn}.${k} ${inl(b.h2)}</h3>`; }
    else if ('p' in b) h += `<p${A(bi)}>${inl(b.p)}</p>`;
    else if ('note' in b) h += `<div class="note"${A(bi)}>${inl(b.note)}</div>`;
    else if ('b' in b) h += '<ul>' + b.b.map((x, i) => `<li${A(bi, i)}>${inl(x)}</li>`).join('') + '</ul>';
    else if ('n' in b) h += '<ol>' + b.n.map((x, i) => `<li${A(bi, i)}>${inl(x)}</li>`).join('') + '</ol>';
    else if ('fig' in b) { if (svg) h += `<figure>${svg}<figcaption>Figure – ${inl(b.caption || '')}</figcaption></figure>`; }
    else if ('t' in b && b.t) {
      const t = b.t, cls = c => ({ R: 'rr', A: 'ra', C: 'rc', I: 'ri' })[String(c).trim().charAt(0).toUpperCase()] || '';
      h += '<div style="overflow-x:auto"><table><thead><tr>' + (t.cols || []).map(c => `<th>${inl(c)}</th>`).join('') + '</tr></thead><tbody>' +
        (t.rows || []).map((r, ri) => `<tr${A(bi, ri)}>` + r.map((c, i) => t.raci && i ? `<td class="${cls(c)}">${E(c)}</td>` : `<td>${inl(c)}</td>`).join('') + '</tr>').join('') + '</tbody></table></div>';
    }
  }
  return h;
}
const LETTERHEAD = `<div class="lh"><img src="logo.png" alt="CRUX – You can bank on us"><div><b>CRUX Risk Management Private Limited</b><br>CIN U74999MH2015PTC271164 · Regd. office: 301, Surya Sadan, Ram Maruti Road, Naupada, Thane (W) 400602, Maharashtra · cruxindia.co.in</div></div>`;
function docHTML(d, compact) {
  const m = (d.spec && d.spec.meta) || {};
  let n = 0; S.renderSelf = d.id;
  const secs = (d.spec.sections || []).map((s, i) => { n++; return `<h2 data-s="${i}">${n}. ${E(s.h)}</h2>` + blocks(s.blocks, n, d.svg, i); }).join('');
  S.renderSelf = null;
  const conf = S.qs.filter(q => (q.docs || []).includes(d.id) && S.ans[q.id]).map(q => `<div><b>${E(deptName(q.dept))}:</b> ${E(answerText(q, S.ans[q.id]))} <span class="mut small">· ${E(S.ans[q.id].by || '')}, ${when(S.ans[q.id].at)}</span></div>`).join('');
  return `<article class="doc" id="doc-${E(d.id)}">${compact ? '' : LETTERHEAD}<div class="ctl">CRUX_${E(d.id)} · Version 1.${d.v - 1}${d.v > 1 ? ` · updated ${when(d.u)} by ${E(d.by || '')}` : ''} · Owner: ${E(d.owner || m.owner || '')}</div><h1>${E(d.title)}</h1>
    ${conf ? `<div class="conf"><b>What the departments confirmed</b>${conf}</div>` : ''}${secs}</article>`;
}

/* ---------------- helpers ---------------- */
const deptName = k => ((S.meta.depts || []).find(d => d[0] === k) || [k, k])[1];
const docTitle = id => (S.dmap[id] || {}).t || id;
const can = k => !!(S.me && S.me.can && S.me.can[k]);
const scope = () => (S.me && S.me.scope) || [];
const canDept = d => scope().includes(d);
const inDept = (doc, k) => doc.d === k || (doc.x || []).includes(k);
const canDocFull = d => canDept(d.dept) || (d.xdepts || []).some(canDept);
const myDepts = () => (S.meta.depts || []).filter(([k]) => scope().includes(k));
const dcfg = k => (S.deptCfg || []).find(d => d.key === k);
function answerText(q, a) {
  const v = a.value;
  if (q.type === 'practice') return ({ yes: 'Yes, this is what we do', diff: 'We do it differently: ' + (v.how || ''), partly: 'Partly in place' + (v.how ? ': ' + v.how : ''), no: 'Not done yet' + (v.how ? ': ' + v.how : ''), na: 'Not applicable' })[v.s] || '';
  if (q.type === 'value') return (q.fields || []).map(f => `${f.label}: ${fmt(f.fmt, v[f.param]) ?? v[f.param]}`).join(' · ');
  if (Array.isArray(v.c)) return v.c.join(', ');
  return v.c ?? v.t ?? '';
}
function deptQs(d) { return S.qs.filter(q => q.dept === d && (q.tier === 1 || (S.extra[d] || []).includes(q.id))); }
function deptProgress(d) { const qs = S.qs.filter(q => q.dept === d && q.tier === 1); return [qs.filter(q => S.ans[q.id]).length, qs.length]; }

/* ---------------- boot & polling ---------------- */
async function boot() {
  const u = new URL(location.href); let k = u.searchParams.get('k') || (location.hash.match(/k=([a-f0-9]+)/) || [])[1];
  if (k) { try { localStorage.setItem('crux_k', k); } catch (e) {} u.searchParams.delete('k'); history.replaceState(null, '', u.pathname + u.search + location.hash.replace(/&?k=[a-f0-9]+/, '')); }
  else { try { k = localStorage.getItem('crux_k'); } catch (e) {} }
  if (!k) return noLink();
  try { if (localStorage.getItem('crux_k_last') !== k) { localStorage.removeItem('crux_boot'); localStorage.setItem('crux_k_last', k); } } catch (e) {}
  S.k = k;
  const apply = b => { S.me = b.me; S.meta = b.meta || {}; S.deptCfg = b.dept_cfg || []; S.qs = b.questions || []; S.ans = b.answers || {}; S.docs = b.docs || []; S.projects = b.projects || [];
    S.dmap = Object.fromEntries(S.docs.map(d => [d.id, d])); S.pv = paramValues(); };
  try { S.extra = JSON.parse(localStorage.getItem('crux_extra') || '{}'); } catch (e) {}
  let cached = null; try { cached = JSON.parse(localStorage.getItem('crux_boot') || 'null'); } catch (e) {}
  const fresh = rpc('gq_boot', { p_k: k }).then(b => { S.since = new Date().toISOString(); try { localStorage.setItem('crux_boot', JSON.stringify(b)); } catch (e) {} return b; });
  if (cached && cached.me) { apply(cached); fresh.then(b => { apply(b); route(true); }).catch(e => noLink(e.message)); }
  else { try { apply(await fresh); } catch (e) { return noLink(e.message); } }
  $('#who').textContent = S.me.name + (S.me.mgmt ? ' · Management' : scope().length ? ' · ' + scope().map(deptName).join(', ') : '');
  if (!$('#signout')) $('#who').insertAdjacentHTML('afterend', ' <a href="#" id="signout" class="small" style="color:#cfd9ff;margin-left:6px" title="Forget this link on this browser – use on shared computers">Sign out</a>');
  $('#signout').onclick = e => { e.preventDefault(); try { ['crux_k', 'crux_boot', 'crux_k_last'].forEach(x => localStorage.removeItem(x)); } catch (x) {} location.href = location.pathname; };
  if (!scope().length) { if (!window.UNIVERSE) return noAccess(); S.noScope = true; window.addEventListener('hashchange', route); return route(); }
  const depts = myDepts().map(d => d[0]);
  S.dept = (depts.find(d => { const [a, n] = deptProgress(d); return a < n; }) || depts[0]);
  jobsWatch();
  window.addEventListener('hashchange', route); route();
  setInterval(poll, 20000); document.addEventListener('visibilitychange', () => { if (!document.hidden) poll(); });
}
function noAccess() {
  $('#tabs').innerHTML = '';
  $('#main').innerHTML = `<div class="card empty"><h1>No department assigned yet</h1><p>Your link works, but no department has been assigned to you in CRUX Policy, so there is nothing to show.</p><p>Please contact Shantanu (Governance Office – Business Excellence) to have your department added. Nothing else is needed from you.</p></div>`;
}
function noLink(msg) {
  $('#tabs').innerHTML = '';
  $('#main').innerHTML = `<div class="card empty"><h1>Open your personal link</h1><p>This page opens from the personal link you were sent (it ends in <code>?k=…</code>).${msg ? '<br><br><span class="mut">' + E(msg) + '</span>' : ''}</p><p class="small mut">Ask the Governance Office – Business Excellence for a link if you don't have one.</p></div>`;
}
async function poll() {
  if (!S.k || document.hidden || !S.since) return;
  try {
    const p = await rpc('gq_poll', { p_k: S.k, p_since: S.since }); S.since = p.now;
    let ch = false;
    for (const [q, a] of Object.entries(p.answers || {})) { S.ans[q] = a; ch = true; }
    for (const d of p.docs || []) { const x = S.dmap[d.id]; if (x && (x.v !== d.v)) { Object.assign(x, d); delete S.docCache[d.id]; ch = true; } }
    if (ch) {
      S.pv = paramValues();
      const busy = document.activeElement && /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName);
      const h = location.hash.split('/');
      if ((S.view === 'questions' && !busy && !$('.spin')) || S.view === 'changes' || (S.view === 'documents' && !h[1] && !busy)) route(true);
      else if (S.view === 'documents' && h[1] && !S.docCache[h[1]] && !busy) route(true);
    }
  } catch (e) {}
}

/* ---------------- navigation: a hamburger menu that slides in from the left (23-Dec-2026) ---------------- */
const NAV = [
  ['Work', [['progress', '📊', 'Progress'], ['questions', '①', 'Questions'], ['review', '②', 'Review'], ['requests', '③', 'Requests']]],
  ['Library', [['documents', '📄', 'Documents'], ['changes', '✎', 'Changes'], ['laws', '⚖', 'Laws'], ['books', '📚', 'Books'], ['roles', '🧭', 'Know your role'], ['training', '🎓', 'Training'], ['sign', '✍', 'Sign & print']]],
  ['Explore', [['universe', '🌐', 'Process Universe'], ['org', '🏢', 'Org chart']]],
  ['You', [['mine', '🗂', 'My submissions'], ['admin', '👥', 'People']]]
];
function navAllowed(k) {
  if (S.noScope) return k === 'universe';
  if (k === 'progress') return can('dashboard');
  if (k === 'books') return can('books');
  if (k === 'admin') return can('people');
  if (k === 'sign') return typeof canPrint === 'function' && canPrint();
  return true;
}
function navLabel(k) { for (const [, items] of NAV) for (const [key, , l] of items) if (key === k) return l; return ''; }
function mineInner(n) { return `<i aria-hidden="true">🗂</i><span>My submissions</span>${n ? ` <span class="badge">${n}</span>` : ''}`; }
function tabs() {
  const cur = S.view || 'universe', jobs = S.jobsOpen || 0;
  const groups = NAV.map(([g, items]) => { const its = items.filter(([k]) => navAllowed(k)); if (!its.length) return '';
    return `<div class="dr-grp"><div class="dr-gt">${g}</div>${its.map(([k, ic, l]) => `<a href="${k === 'roles' ? 'roles/' : '#' + k}"${k === 'roles' ? ' target="_blank" rel="noopener"' : ''} class="${cur === k ? 'on' : ''}"${cur === k ? ' aria-current="page"' : ''}${k === 'mine' ? ' id="minetab"' : ''}>${k === 'mine' ? mineInner(jobs) : `<i aria-hidden="true">${ic}</i><span>${l}</span>`}</a>`).join('')}</div>`; }).join('');
  const who = S.me ? E(S.me.name) + (S.me.mgmt ? ' · Management' : scope().length ? ' · ' + E(scope().map(deptName).join(', ')) : '') : '';
  $('#tabs').innerHTML = `<div class="dr-head"><span class="logochip"><img src="logo.png" alt=""></span><b>CRUX Policy</b><button class="dr-x" id="menux" type="button" aria-label="Close the menu">✕</button></div>${groups}<div class="dr-foot">${who}<button class="dr-out" id="drout" type="button">Sign out</button></div>`;
  const pt = $('#pagetitle'); if (pt) pt.textContent = navLabel(cur);
  const mb = $('#menubadge'); if (mb) { mb.hidden = !jobs; mb.textContent = jobs || ''; }
  $('#menux').onclick = () => menu(false);
  $('#drout').onclick = () => { const so = $('#signout'); if (so) so.click(); };
  $('#tabs').querySelectorAll('a').forEach(a => a.addEventListener('click', () => menu(false)));
}
function menu(open) {
  const d = $('#tabs'), b = $('#menubtn'); if (!d || !b) return;
  if (open === undefined) open = !document.body.classList.contains('menu-open');
  document.body.classList.toggle('menu-open', open); b.setAttribute('aria-expanded', String(open)); b.setAttribute('aria-label', open ? 'Close the menu' : 'Open the menu');
  if (open) { const a = d.querySelector('a.on') || d.querySelector('a'); setTimeout(() => a && a.focus(), 60); } else if (d.contains(document.activeElement)) b.focus();
}
(function wireMenu() {
  const b = $('#menubtn'); if (!b) return;
  b.onclick = () => menu();
  const sc = $('#scrim'); if (sc) sc.onclick = () => menu(false);
  document.addEventListener('keydown', e => {
    if (!document.body.classList.contains('menu-open')) return;
    if (e.key === 'Escape') { e.preventDefault(); menu(false); return; }
    if (e.key === 'Tab') { const f = [...$('#tabs').querySelectorAll('a,button')]; if (!f.length) return; const i = f.indexOf(document.activeElement);
      if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); } else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); } }
  });
})();
/* tell people when a newer version of the app is live, so an open tab never keeps showing old screens */
(function versionWatch() {
  const list = urls => urls.filter(u => /\?v=/.test(u)).sort().join('|');
  const LOADED = list([...document.querySelectorAll('script[src],link[rel="stylesheet"][href]')].map(x => x.getAttribute('src') || x.getAttribute('href')));
  let shown = false;
  async function check() {
    if (shown || document.hidden || !LOADED) return;
    try { const r = await fetch('index.html?cb=' + Date.now(), { cache: 'no-store' }); if (!r.ok) return; const t = await r.text();
      const now = list([...t.matchAll(/(?:src|href)="([^"]+\?v=[^"]+)"/g)].map(m => m[1])); if (now && now !== LOADED) show(); } catch (e) { /* offline – try later */ }
  }
  function show() {
    shown = true; const d = document.createElement('div'); d.className = 'newver'; d.setAttribute('role', 'status');
    d.innerHTML = '<span>A newer version of CRUX Policy is ready.</span><button class="btn" type="button">Reload now</button><button class="btn ghost" type="button">Later</button>';
    document.body.appendChild(d); const [r, l] = d.querySelectorAll('button'); r.onclick = () => location.reload(); l.onclick = () => d.remove();
  }
  setTimeout(check, 45000); setInterval(check, 5 * 60 * 1000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) check(); });
})();
function route(keep) {
  const h = location.hash.replace(/^#/, '') || 'universe', [v, a, b, c] = h.split('/');
  if (v !== 'universe' && window.UNIVERSE) UNIVERSE.stop();
  if (S.noScope && v !== 'universe') { location.hash = '#universe'; return; }
  S.view = v; tabs(); if (window.COMMENTS) COMMENTS.detach(); if (!(v === 'review' && a) && !(v === 'sign' && a === 'print' && b)) document.body.classList.remove('wide');
  const y = keep ? scrollY : 0;
  const views = { questions: vQuestions, documents: () => a ? Promise.resolve(vDoc(a)).then(() => b && jumpSec(b)) : vDocuments(), books: () => a ? Promise.resolve(vBook(a, b)).then(() => c && jumpDoc(c)) : vBooks(), changes: vChanges, admin: vAdmin, requests: () => a ? vRequest(+a) : vRequests(), sign: () => vSign(a, b), training: vTraining, progress: vProgress, mine: vMine,
    review: () => a ? ASSIST.vReviewDoc(a) : ASSIST.vReview(), laws: () => a ? ASSIST.vLaw(a) : ASSIST.vLaws(),
    universe: () => window.UNIVERSE ? UNIVERSE.view(a, b ? decodeURIComponent(b) : null) : vQuestions(),
    org: () => window.ORGCHART ? ORGCHART.view(a, b ? decodeURIComponent(b) : null) : vQuestions() };
  if ((v === 'admin' && !can('people')) || (v === 'progress' && !can('dashboard')) || (v === 'books' && !can('books'))) { location.hash = '#questions'; return; }
  (views[v] || vQuestions)();
  if (keep) scrollTo(0, y); else scrollTo(0, 0);
}

/* ---------------- Questions ---------------- */
function vQuestions() {
  const depts = myDepts();
  const chips = depts.map(([k, l]) => { const [a, n] = deptProgress(k); return `<button class="chip${k === S.dept ? ' on' : ''}${a === n ? ' done' : ''}" data-dept="${k}"><b>${E(l)}</b><span class="n">${a === n ? '✓' : a + '/' + n}</span></button>`; }).join('');
  const qs = deptQs(S.dept);
  let i = S.qi[S.dept];
  if (i === undefined) { i = qs.findIndex(q => !S.ans[q.id]); if (i < 0) i = qs.length; S.qi[S.dept] = i; }
  const done = qs.filter(q => S.ans[q.id]).length;
  let body;
  if (i >= qs.length) {
    const more = S.qs.filter(q => q.dept === S.dept && q.tier === 2 && !(S.extra[S.dept] || []).includes(q.id));
    body = `<div class="card"><div class="q">All done for ${E(deptName(S.dept))} ✓</div><p class="mut">${done} answers saved. They are already in the documents and the web books.</p>
      <div class="row">${more.length ? `<button class="btn" id="more">Answer 5 more (${more.length} left)</button>` : ''}<button class="btn ghost" id="review">Review my answers</button></div></div>`;
  } else body = questionCard(qs[i], i, qs.length);
  $('#main').innerHTML = `<div class="chips noprint">${chips}</div><div class="bar"><i style="width:${qs.length ? Math.round(done / qs.length * 100) : 0}%"></i></div>${body}<div id="rev"></div>`;
  $('#main').querySelectorAll('[data-dept]').forEach(b => b.onclick = () => { S.dept = b.dataset.dept; route(); });
  const m = $('#more'); if (m) m.onclick = () => { const more = S.qs.filter(q => q.dept === S.dept && q.tier === 2 && !(S.extra[S.dept] || []).includes(q.id)).slice(0, 5); S.extra[S.dept] = [...(S.extra[S.dept] || []), ...more.map(q => q.id)]; try { localStorage.setItem('crux_extra', JSON.stringify(S.extra)); } catch (e) {} route(); };
  const r = $('#review'); if (r) r.onclick = () => review(qs);
  if (i < qs.length) wireQuestion(qs[i], i, qs.length);
}
function questionCard(q, i, n) {
  const a = S.ans[q.id], v = a ? a.value : null, ro = !canDept(q.dept);
  let ctl = '';
  if (q.type === 'practice') {
    const o = [['yes', 'Yes, this is what we do', ''], ['diff', 'We do it differently', 'Tell us how – the policy is rewritten to match'], ['partly', 'Partly', 'A project is drafted to finish it'], ['no', 'Not done yet', 'A project is drafted for management']];
    ctl = `<div class="opts">${o.map(([k, l, s]) => `<button class="opt${v && v.s === k ? ' sel' : ''}" data-s="${k}"${ro ? ' disabled' : ''}>${l}${s ? `<small>${s}</small>` : ''}</button>`).join('')}</div>
      <div id="how" style="display:${v && ['diff', 'partly', 'no'].includes(v.s) ? 'block' : 'none'}"><label class="f" id="howl">${v && v.s === 'diff' ? 'How is it done today?' : 'Anything management should know? (optional)'}</label><textarea id="howt" placeholder="Write it the way you would explain it to a new colleague">${E(v && v.how || '')}</textarea></div>
      <div class="row" style="margin-top:6px"><button class="btn link" data-s="na"${ro ? ' disabled' : ''}>Not applicable to us</button></div>`;
  } else if (q.type === 'value') {
    ctl = `<div class="fields">${(q.fields || []).map(f => {
      const cur = v && v[f.param] !== undefined ? v[f.param] : f.default;
      const inp = f.kind === 'choice' ? `<select id="f_${f.param}">${f.options.map(o => `<option${String(o) === String(cur) ? ' selected' : ''}>${E(o)}</option>`).join('')}</select>`
        : f.kind === 'time' ? `<input id="f_${f.param}" type="time" value="${E(cur)}">`
        : `<div class="unit">${f.unit === '₹' ? '<span>₹</span>' : ''}<input id="f_${f.param}" type="number" inputmode="numeric" value="${E(cur)}"${f.min != null ? ` min="${f.min}"` : ''}${f.max != null ? ` max="${f.max}"` : ''}>${f.unit && f.unit !== '₹' ? `<span>${E(f.unit)}</span>` : ''}</div>`;
      return `<div><label class="f" for="f_${f.param}">${E(f.label)}</label>${inp}</div>`; }).join('')}</div>`;
  } else if (q.type === 'choice') {
    const multi = /all that apply/i.test(q.help || ''), cur = v ? (Array.isArray(v.c) ? v.c : [v.c]) : [];
    ctl = `<div class="opts" data-multi="${multi ? 1 : 0}">${q.options.map(o => `<button class="opt${cur.includes(o) ? ' sel' : ''}" data-c="${E(o)}"${ro ? ' disabled' : ''}>${E(o)}</button>`).join('')}</div>`;
  } else ctl = `<input id="txt" value="${E(v && v.t || '')}" placeholder="Type the answer">`;
  const docs = (q.docs || []).map(id => `<a href="#documents/${E(id)}">${E(id)}</a>`).join(', ');
  return `<div class="card" id="qcard"><div class="row small mut"><span>${E(deptName(q.dept))} · Question ${i + 1} of ${n}</span><span class="sp"></span>${docs ? `<span>Changes: ${docs}</span>` : ''}</div>
    <div class="q">${E(q.text)}</div>${q.books_say ? `<div class="books"><b>The books say</b>${E(q.books_say)}</div>` : ''}${q.help ? `<p class="small mut">${E(q.help)}</p>` : ''}
    ${ro ? '<p class="res bad">This question is for ' + E(deptName(q.dept)) + '. You can read it but not answer it.</p>' : ''}${ctl}
    <div class="row noprint" style="margin-top:14px"><button class="btn ghost" id="back"${i ? '' : ' disabled'}>Back</button><span class="sp"></span>
    <button class="btn ghost" id="skip">Skip</button><button class="btn" id="save"${ro ? ' disabled' : ''}>${a ? 'Save change' : 'Save'} &amp; next</button></div>
    <div id="out">${a ? resultLine(q, a) : ''}</div></div>`;
}
function resultLine(q, a) {
  const st = a.st, note = a.sn || '';
  if (st === 'applied') return `<div class="res ok">Written into the documents: ${linkDocs(note)}</div>`;
  if (st === 'project') return `<div class="res ok">Project drafted for management – <a href="#changes">open it in Changes</a>.</div>`;
  if (st === 'failed') return `<div class="res bad">${E(note || 'Action required – your answer is saved; Shantanu has been alerted.')}</div>`;
  if (st === 'queued' || st === 'processing') return `<div class="res wait">✓ Answer saved. ${st === 'processing' ? 'Processing now' : E(note || 'Waiting in the processing queue')} – the documents are updated automatically. You can carry on with the next question; see <a href="#mine">My submissions</a>.</div>`;
  if (q.type === 'value') return `<div class="res ok">Saved by ${E(a.by || '')} · ${when(a.at)}. Live in ${E(String(docsUsing(q).length))} document(s).</div>`;
  return `<div class="res ok">Saved by ${E(a.by || '')} · ${when(a.at)}.</div>`;
}
const linkDocs = s => E(s).replace(/\b([A-Z]{2,4}-\d{2,3})\b/g, '<a href="#documents/$1">$1</a>');
const docsUsing = q => { const ps = (q.fields || []).map(f => f.param); return S.docs.filter(d => (d.p || []).some(p => ps.includes(p))).map(d => d.id); };
function wireQuestion(q, i, n) {
  let pick = (S.ans[q.id] || {}).value || {};
  const card = $('#qcard');
  card.querySelectorAll('.opt[data-s]').forEach(b => b.onclick = () => {
    card.querySelectorAll('.opt[data-s]').forEach(x => x.classList.toggle('sel', x === b)); pick = { s: b.dataset.s, how: $('#howt') ? $('#howt').value : '' };
    $('#how').style.display = ['diff', 'partly', 'no'].includes(pick.s) ? 'block' : 'none';
    $('#howl').textContent = pick.s === 'diff' ? 'How is it done today?' : 'Anything management should know? (optional)';
    if (pick.s === 'diff') $('#howt').focus();
  });
  const na = card.querySelector('.btn.link[data-s="na"]'); if (na) na.onclick = () => { pick = { s: 'na' }; save(q, pick, i, n); };
  const om = card.querySelector('.opts[data-multi]');
  card.querySelectorAll('.opt[data-c]').forEach(b => b.onclick = () => {
    if (om.dataset.multi === '1') b.classList.toggle('sel'); else card.querySelectorAll('.opt[data-c]').forEach(x => x.classList.toggle('sel', x === b));
    const sel = [...card.querySelectorAll('.opt[data-c].sel')].map(x => x.dataset.c); pick = { c: om.dataset.multi === '1' ? sel : sel[0] };
  });
  $('#back').onclick = () => { S.qi[S.dept] = Math.max(0, i - 1); route(); };
  $('#skip').onclick = () => { S.qi[S.dept] = i + 1; route(); };
  $('#save').onclick = () => {
    if (q.type === 'practice') { if (!pick.s) return toast('Choose one answer first'); pick.how = $('#howt').value.trim(); if (pick.s === 'diff' && pick.how.length < 5) return toast('Please say how it is done today'); }
    else if (q.type === 'value') { pick = {}; for (const f of q.fields) { const el = $('#f_' + f.param); pick[f.param] = f.kind === 'number' ? Number(el.value) : el.value; if (f.kind === 'number' && (el.value === '' || isNaN(pick[f.param]))) return toast('Please fill ' + f.label); if (f.max != null && pick[f.param] > f.max) return toast(f.label + ': at most ' + f.max); } }
    else if (q.type === 'choice') { if (pick.c === undefined || (Array.isArray(pick.c) && !pick.c.length)) return toast('Choose an answer'); }
    else { pick = { t: $('#txt').value.trim() }; if (!pick.t) return toast('Type the answer'); }
    save(q, pick, i, n);
  };
}
async function save(q, value, i, n) {
  const btn = $('#save'); btn.disabled = true; btn.innerHTML = '<span class="spin"></span>Saving';
  try {
    const r = await rpc('gq_answer', { p_k: S.k, p_qid: q.id, p_value: value });
    Object.assign(S.ans, r); S.pv = paramValues();
    for (const id of docsUsing(q)) delete S.docCache[id];
    if (q.type === 'practice' && ['diff', 'partly', 'no'].includes(value.s)) {
      const out = $('#out');
      out.innerHTML = '<div class="res wait"><span class="spin"></span>Saving to the processing queue…</div>';
      try {
        const j = await fn({ action: 'answer', qid: q.id });
        S.ans[q.id].st = j.status === 'done' ? S.ans[q.id].st : 'queued'; S.ans[q.id].sn = 'Saved and added to the processing queue.';
        out.innerHTML = resultLine(q, S.ans[q.id]); jobsWatch(true);
      } catch (e) { out.innerHTML = `<div class="res ok">✓ Answer saved.</div><div class="res bad small">It could not be added to the processing queue just now (${E(e.message)}). Your answer is safe – press Save again later, or tell Shantanu.</div>`; }
      btn.disabled = false; btn.textContent = 'Next';
      btn.onclick = () => { S.qi[S.dept] = i + 1; route(); };
      return;
    }
    toast(q.type === 'value' ? `Saved – updated in ${docsUsing(q).length} document(s)` : 'Saved');
    S.qi[S.dept] = i + 1; route();
  } catch (e) { toast(e.message, 5000); btn.disabled = false; btn.textContent = 'Save & next'; }
}
function review(qs) {
  $('#rev').innerHTML = `<div class="card"><h2 style="margin-top:0">Answers – ${E(deptName(S.dept))}</h2>${qs.filter(q => S.ans[q.id]).map((q, j) => `<div class="part"><div style="flex:1"><b>${E(q.text)}</b><div class="small mut">${E(answerText(q, S.ans[q.id]))}</div></div><button class="btn ghost sm" data-go="${qs.indexOf(q)}">Change</button></div>`).join('') || '<p class="mut">No answers yet.</p>'}</div>`;
  $('#rev').querySelectorAll('[data-go]').forEach(b => b.onclick = () => { S.qi[S.dept] = +b.dataset.go; route(); });
}

/* ---------------- Ask a question (searches the text of every document the person can see) ---------------- */
async function ask() {
  const q = S.ask || ''; if (q.length < 3) { $('#ar').innerHTML = ''; return; }
  $('#ar').innerHTML = '<p class="small mut"><span class="spin"></span> Looking through the documents…</p>';
  try { S.askR = await rpc('gq_ask', { p_k: S.k, p_q: q }); S.askQ = q; S.askA = null; } catch (e) { $('#ar').innerHTML = `<p class="small bad">${E(e.message)}</p>`; return; }
  drawAsk();
  if (!S.askR.length) return;
  const box = $('#aa'); if (box) box.innerHTML = '<p class="small mut"><span class="spin"></span> Writing the answer from these policies…</p>';
  try {
    const r = await fetch(`${SUPA}/functions/v1/gq-ask`, { method: 'POST', headers: { apikey: PUB, 'Content-Type': 'application/json' }, body: JSON.stringify({ k: S.k, q }) });
    const j = await r.json(); if (S.askQ !== q) return; S.askA = j.answer || { err: j.error || 'No answer could be written – use the sections below.' };
  } catch (e) { S.askA = { err: 'No answer could be written just now – use the sections below.' }; }
  drawAsk();
}
function drawAnswer() {
  const a = S.askA; if (!a) return '<div id="aa"></div>';
  if (a.err) return `<div id="aa"><p class="small mut">${E(a.err)}</p></div>`;
  const cite = t => E(t).replace(/\[S(\d+)\]/g, (m, n) => { const r = (S.askR || [])[+n - 1]; return r ? `<a class="cite" href="${r.book ? bookLink(r) : `#documents/${E(r.doc)}/s${r.sec}`}" title="${E(r.doc + ' – ' + r.title)}">${E(r.doc)}</a>` : ''; });
  return `<div id="aa" class="ans"><div class="ans-sum">${cite(a.summary || '')}</div>
    ${a.answer ? `<h4>In detail</h4><div>${String(a.answer).split(/\n+/).map(p => `<p>${cite(p)}</p>`).join('')}</div>` : ''}
    ${(a.steps || []).length ? `<h4>What to do</h4><ol>${a.steps.map(x => `<li>${cite(x)}</li>`).join('')}</ol>` : ''}
    ${a.connections ? `<h4>How the policies connect</h4><p>${cite(a.connections)}</p>` : ''}
    ${(a.refs || []).length ? `<h4>Read the full policy</h4><ul class="refs">${a.refs.map(r => `<li><a href="${r.book ? bookLink(r) : `#documents/${E(r.doc)}/s${r.sec}`}"><b>${E(r.doc)}</b> ${E(r.title)}</a> <span class="small mut">– section ${r.sec + 1} ${E(r.h || '')}${r.why ? ': ' + E(r.why) : ''}</span></li>`).join('')}</ul>` : ''}
    ${(a.gaps || []).length ? `<div class="ans-gap"><b>For department heads – open points</b><ul>${a.gaps.map(g => `<li>${cite(g)}</li>`).join('')}</ul></div>` : ''}
    <p class="small mut">Written from the policy text by the assistant – the linked sections are the final word.</p></div>`;
}
function drawAsk() {
  const R = S.askR || [], el = $('#ar'); if (!el) return;
  const hl = t => E(String(t).replace(/⟦p:([^|⟧]*)\|([^⟧]*)⟧/g, (m, n, d) => { n = n.replace(/<<|>>/g, ''); const v = fmt((S.meta.params || {})[n]?.fmt, (S.pv || {})[n]); return v || d.replace(/<<|>>/g, ''); }))
    .replace(/&lt;&lt;/g, '<mark>').replace(/&gt;&gt;/g, '</mark>');
  el.innerHTML = R.length ? drawAnswer() + `<p class="small mut" style="margin:10px 0 4px">${R.length} place${R.length > 1 ? 's' : ''} in the documents that answer “${E(S.askQ)}” – best match first:</p>` + R.map((r, k) => `<a class="askr" href="${r.book ? bookLink(r) : `#documents/${E(r.doc)}/s${r.sec}`}">
      <div><span class="id">${E(r.doc)}</span> <b>${E(r.title)}</b>${k === 0 ? ' <span class="tag ok">best match</span>' : ''}</div>
      <div class="small mut">Section ${r.sec + 1} · ${E(r.h || '')}${r.book ? ' · opens in the web book' : ''}</div><div class="small">${hl(r.snip)}</div></a>`).join('')
    : `<p class="small mut" style="margin-top:8px">Nothing found in the documents you can see. Try other words (for example “pay” instead of “CTC”), or raise it in Requests – it may be a gap in the policies.</p>`;
}
function bookLink(r) {
  const B = (S.meta.books || {})[r.book]; if (!B) return '#books';
  const pi = B.parts.findIndex(p => p.docs.includes(r.doc)); return `#books/${r.book}/${pi < 0 ? 0 : pi}/${r.doc}.s${r.sec}`;
}
function jumpDoc(c) {
  const [doc, sec] = String(c).split('.s');
  const tries = n => { const a = document.getElementById('doc-' + doc); const h = a && a.querySelector(`h2[data-s="${sec}"]`);
    if (h || a) { (h || a).scrollIntoView({ behavior: 'smooth', block: 'start' }); if (h) { h.classList.add('flash'); setTimeout(() => h.classList.remove('flash'), 2600); } } else if (n) setTimeout(() => tries(n - 1), 400); };
  tries(25);
}
function jumpSec(b) {
  const k = String(b || '').replace(/^s/, ''); if (!/^\d+$/.test(k)) return;
  const tries = (n) => { const h = document.querySelector(`h2[data-s="${k}"]`); if (h) { h.scrollIntoView({ behavior: 'smooth', block: 'start' }); h.classList.add('flash'); setTimeout(() => h.classList.remove('flash'), 2600); } else if (n) setTimeout(() => tries(n - 1), 300); };
  tries(10);
}

/* ---------------- Documents ---------------- */
function vDocuments() {
  const q = (S.dq || '').toLowerCase(), dep = S.dd || '';
  const L = S.docs.filter(d => (!dep || inDept(d, dep)) && (!q || (d.id + ' ' + d.t).toLowerCase().includes(q)));
  if (window.COMMENTS && !S.ccount) { S.ccount = 1; COMMENTS.counts().then(() => { if (S.view === 'documents' && !location.hash.split('/')[1]) vDocuments(); }); }
  $('#main').innerHTML = `<h1>Documents</h1><p class="mut">Every policy, procedure and form, always the current text. Highlighted values come from department answers.</p>
    <div class="card ask noprint"><label for="aq"><b>Ask a question</b> <span class="small mut">– in your own words; the answer shows the exact section of every document that covers it</span></label>
      <form id="af" class="row" style="margin-top:6px"><input id="aq" placeholder="e.g. Can I discuss my salary with colleagues?" value="${E(S.ask || '')}" style="flex:1;min-width:220px" autocomplete="off"><button class="btn" id="ab">Ask</button></form><div id="ar"></div></div>
    <div class="row noprint"><input id="dq" placeholder="Search by title or ID" value="${E(S.dq || '')}" style="flex:2;min-width:200px"><select id="dd" style="flex:1;min-width:160px"><option value="">All my departments</option>${myDepts().map(([k, l]) => `<option value="${k}"${k === dep ? ' selected' : ''}>${E(l)}</option>`).join('')}</select></div>
    <div class="card list" style="padding:6px 14px">${L.slice(0, 400).map(d => `<a class="it" href="#documents/${E(d.id)}"><span class="id">${E(d.id)}</span><span style="flex:1">${E(d.t)}</span>${d.c ? '<span class="tag live">changed live</span>' : ''}${d.v > 1 ? `<span class="tag">v1.${d.v - 1}</span>` : ''}${rvTag(d.id)}${window.COMMENTS ? COMMENTS.badge(d.id) : ''}</a>`).join('') || '<div class="empty">Nothing matches.</div>'}</div>`;
  const dq = $('#dq'); dq.oninput = () => { S.dq = dq.value; const p = dq.selectionStart; vDocuments(); const n = $('#dq'); n.focus(); n.setSelectionRange(p, p); };
  $('#dd').onchange = e => { S.dd = e.target.value; vDocuments(); };
  $('#af').onsubmit = e => { e.preventDefault(); S.ask = $('#aq').value.trim(); ask(); };
  if (S.ask && S.askR) drawAsk(); else if (S.ask) ask();
  if (!S.rv && window.ASSIST) ASSIST.reviewStatus().then(() => { if (S.view === 'documents' && !location.hash.split('/')[1]) vDocuments(); }).catch(() => {});
}
function rvTag(id) { if (!S.rv || !window.ASSIST) return ''; const st = ASSIST.rvState(id); return st === 'changes' ? '<span class="tag bad">changes requested</span>' : st.startsWith('approved') ? '<span class="tag ok">reviewed</span>' : st === 'recheck' ? '<span class="tag warn">changed since review</span>' : ''; }
async function getDoc(id) {
  const c = S.docCache[id]; if (c && c.v === (S.dmap[id] || {}).v) return c;
  const d = await rpc('gq_doc', { p_k: S.k, p_id: id }); if (!d) throw new Error('Not found');
  if (d.dg_live && d.dg && window.VIZMAP) { try { d.svg = await VIZMAP.svg(d.dg); } catch (e) { /* keep the book chart */ } }
  S.docCache[id] = d; if (S.dmap[id]) S.dmap[id].v = d.v; return d;
}
async function vDoc(id) {
  $('#main').innerHTML = '<div class="loading">Loading ' + E(id) + '…</div>';
  let d; try { d = await getDoc(id); } catch (e) { $('#main').innerHTML = `<div class="card empty">${E(e.message)}</div>`; return; }
  const can = canDocFull(d);
  const hist = (d.history || []);
  $('#main').innerHTML = `<div class="row noprint"><a href="#documents" class="btn ghost sm">← All documents</a><span class="sp"></span>
      ${can ? `<a class="btn ghost sm" href="#review/${E(id)}">Review this document</a><button class="btn sm" id="chg">Change this document</button>` : ''}${window.COMMENTS ? COMMENTS.button() : ''}<button class="btn ghost sm" onclick="print()">Print / PDF</button></div>
    <div id="chgbox"></div>${docHTML(d)}
    ${hist.length ? `<div class="card hist noprint"><h2 style="margin-top:0">Versions</h2>${hist.map(h => `<div class="row"><span><b>v1.${h.v - 1}</b> · ${E(h.reason || '')} <span class="mut">– ${E(h.by || '')}, ${when(h.at)}</span></span><span class="sp"></span>${can && h.v !== d.v ? `<button class="btn link" data-undo="${h.v}">Restore this version</button>` : (h.v === d.v ? '<span class="tag ok">current</span>' : '')}</div>`).join('')}</div>` : ''}`;
  const c = $('#chg'); if (c) c.onclick = () => changeBox(d);
  if (window.COMMENTS) { COMMENTS.attach($('#main article.doc'), id); COMMENTS.wireButton(); }
  $('#main').querySelectorAll('[data-undo]').forEach(b => b.onclick = async () => {
    if (b.dataset.sure !== '1') { b.dataset.sure = '1'; b.textContent = 'Press again to restore'; return; }
    try { await rpc('gq_revert', { p_k: S.k, p_doc: id, p_version: +b.dataset.undo }); delete S.docCache[id]; S.dmap[id].v++; toast('Version restored'); vDoc(id); } catch (e) { toast(e.message, 5000); }
  });
}
/* An AI draft of a document change: saved and queued first, then shown when ready (the person may leave the page). */
async function changeDraft(docId, request, box, onApplied, onBack) {
  box.innerHTML = '<div class="res wait"><span class="spin"></span>Saving your request…</div>';
  let j; try { j = await fn({ action: 'change', doc: docId, request, preview: true }); } catch (e) { box.innerHTML = `<div class="res bad">${E(e.message)}</div>`; if (onBack) onBack(); return; }
  const show = res => {
    if (!box.isConnected) return;
    if (res.none) {   // nothing in the document changed – say so plainly (the AI's own summary can sound as if it did)
      box.innerHTML = `<div class="res wait"><b>No change was made to the document.</b>${res.summary ? ` The AI's note: “${E(res.summary)}”.` : ''} Your comments are saved with the review. If the document still needs the change, try again and say which section and what it should say.
        <div class="row" style="margin-top:8px"><span class="sp"></span><button class="btn sm" id="cdretry">Try again</button></div></div>`;
      const rb = $('#cdretry'); if (rb) rb.onclick = () => changeDraft(docId, request, box, onApplied, onBack);
      if (onBack) onBack(); return;
    }
    previewBox(box, res, async () => { const k = await fn({ action: 'change_apply', plan: res.plan }); delete S.docCache[docId]; if (S.dmap[docId]) { S.dmap[docId].v = k.v; S.dmap[docId].c = true; } toast('Applied – ' + k.summary, 5000); onApplied && onApplied(k); }, onBack);
  };
  if (j.result) return show(j.result);
  box.innerHTML = `<div class="res wait"><span class="spin"></span><b>Saved and added to the processing queue.</b> The draft usually appears here within a minute. You can leave this page – it will also be in <a href="#mine">My submissions</a>.</div>`;
  jobsWatch(true);
  const t0 = Date.now();
  const tick = async () => {
    if (!box.isConnected) return;
    try { const [x] = await rpc('gq_jobs_mine', { p_k: S.k, p_ids: [j.job] }); if (x && x.status === 'done') return show(x.result);
      if (x && x.status === 'failed') { box.innerHTML = `<div class="res bad">${E(x.note)}</div>`; return; }
      if (x && x.status === 'retry') box.innerHTML = `<div class="res wait">${E(x.note)} It will appear in <a href="#mine">My submissions</a>.</div>`;
    } catch (e) {}
    if (Date.now() - t0 < 180000) setTimeout(tick, 4000);
  };
  setTimeout(tick, 3000);
}
function changeBox(d) {
  $('#chgbox').innerHTML = `<div class="card noprint"><b>What should change in ${E(d.id)}?</b><p class="small mut">Describe it in plain words, for example “Leave requests are approved in the HRMS by the reporting manager within 2 working days.” You first see exactly which lines and which parts of the process map change; nothing is written until you press Apply. Every earlier version stays and can be restored.</p>
    <textarea id="chgt"></textarea><div class="row" style="margin-top:8px"><span class="sp"></span><button class="btn ghost" id="chgc">Cancel</button><button class="btn" id="chgs">Draft the change</button></div><div id="chgo"></div></div>`;
  $('#chgt').focus(); $('#chgc').onclick = () => $('#chgbox').innerHTML = '';
  $('#chgs').onclick = async () => {
    const t = $('#chgt').value.trim(); if (t.length < 8) return toast('Please describe the change');
    const b = $('#chgs'); b.disabled = true;
    changeDraft(d.id, t, $('#chgo'), () => vDoc(d.id), () => { b.disabled = false; });
  };
}

/* ---------------- Books ---------------- */
function vBooks() {
  const B = S.meta.books || {}, order = S.meta.book_order || Object.keys(B);
  $('#main').innerHTML = `<h1>Books</h1><p class="mut">The web books always show the current text, including today's answers. The PDF edition on Drive is rebuilt every day.</p>
    ${order.filter(k => B[k]).map(k => { const b = B[k]; const n = b.parts.reduce((s, p) => s + p.docs.length, 0); return `<div class="card bookhead"><div style="flex:1"><a href="#books/${k}"><b style="font-size:17px">${E(b.title)}</b></a><div class="small mut">${E(b.edn)} · ${n} documents</div></div><a class="btn sm" href="#books/${k}">Read</a>${b.pdf && can('people') ? `<a class="btn ghost sm" href="${E(b.pdf)}" target="_blank" rel="noopener">PDF edition</a>` : ''}</div>`; }).join('')}
    ${S.meta.pack_pdf && can('people') ? `<p class="small"><a href="${E(S.meta.pack_pdf)}" target="_blank" rel="noopener">Adoption pack (PDF)</a></p>` : ''}
    <h2>For clients</h2><div id="rbclient"><div class="loading">Loading…</div></div>
    <h2>By department &amp; designation</h2><p class="mut small">One book for each department and each designation: the charter, the processes the role runs, the department's policies and forms, and the policies for everyone. Read it here or download the PDF to share inside Crux. Everyone else finds their own role in <a href="roles/" target="_blank" rel="noopener">Know your role</a>.</p>
    <div id="rbooks"><div class="loading">Loading…</div></div>`;
  roleBooks();
}
/* Department, designation and client books (role library, 24-Dec-2026). PDFs are private: each download is a link that works for 5 minutes. */
async function roleIndex() { if (!S.roleIx) S.roleIx = await rpc('gq_roles_get', { p_code: null, p_k: S.k, p_id: 'index' }); return S.roleIx; }
const mbs = b => b ? (b / 1048576).toFixed(1) + ' MB' : '';
async function roleBooks() {
  let X; try { X = await roleIndex(); } catch (e) { const el = $('#rbooks'); if (el) el.innerHTML = `<div class="card empty">${E(e.message)}</div>`; const c = $('#rbclient'); if (c) c.innerHTML = ''; return; }
  const B = X.books || {}, row = (k, label, sub) => { const b = B[k]; if (!b) return `<div class="part"><div style="flex:1"><b>${E(label)}</b><div class="small mut">${E(sub || '')} · book not built yet</div></div></div>`;
    return `<div class="part"><div style="flex:1"><a href="#books/${E(k)}"><b>${E(label)}</b></a><div class="small mut">${E(sub || b.edn)} · ${b.docs} documents · ${b.pages} pages · ${mbs(b.bytes)}</div></div><a class="btn ghost sm" href="#books/${E(k)}">Read</a><button class="btn sm" data-pdf="${E(k)}">PDF</button></div>`; };
  const c = $('#rbclient');
  if (c) c.innerHTML = B.client ? `<div class="card"><p class="small mut" style="margin-top:0">The company policies banks and other clients ask for in due diligence, tenders and empanelment – ethics and anti-bribery, data protection and information security, business continuity, service quality, people and workplace, and the controls on Business Associates. Internal review notes are left out. Send it only to the client named in your covering letter.</p>${row('client', B.client.title, B.client.edn)}</div>` : '';
  const el = $('#rbooks'); if (!el) return;
  el.innerHTML = X.departments.map(g => `<div class="card"><div class="dr-gt" style="margin:0 0 4px">${E(g.name)}</div>${row(g.book || 'dept_' + g.id, g.name + ' – department book', g.title)}
      ${X.designations.filter(d => d.department === g.id).map(d => row(d.book || 'role_' + d.id, d.title, 'Role book · ' + d.id)).join('')}</div>`).join('')
    + (X.designations.some(d => !d.department) ? `<p class="small mut">Not in a book yet: ${X.designations.filter(d => !d.department).map(d => E(d.title) + ' (' + E(d.id) + ')').join(', ')} – the position charter needs to be confirmed first.</p>` : '');
  $('#main').querySelectorAll('[data-pdf]').forEach(b => b.onclick = () => roleBookPdf(b.dataset.pdf, b));
}
async function roleBookPdf(key, btn) {
  const t = btn.textContent; btn.disabled = true; btn.textContent = 'Preparing…';
  try {
    const r = await fetch(`${SUPA}/functions/v1/crux-roles/book`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ b: key, k: S.k }) });
    const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.error || 'Could not prepare the PDF');
    const a = document.createElement('a'); a.href = j.url; a.rel = 'noopener'; document.body.appendChild(a); a.click(); a.remove(); toast('Downloading ' + j.file);
  } catch (e) { toast(e.message, 5000); } finally { btn.disabled = false; btn.textContent = t; }
}
async function vBook(k, part) {
  let b = (S.meta.books || {})[k], rb = null;
  if (!b && /^(role_|dept_)[A-Z]{2}-\d{3}$|^client$/.test(k)) { try { await roleIndex(); } catch (e) {} rb = ((S.roleIx || {}).books || {})[k];
    if (rb) b = { title: rb.title, edn: rb.edn, parts: rb.parts.map((p, i) => ({ n: ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII'][i], ...p })) }; }
  if (!b) return vBooks();
  if (part === undefined) {
    $('#main').innerHTML = `<div class="row noprint"><a href="#books" class="btn ghost sm">← Books</a>${rb ? `<span class="sp"></span><button class="btn sm" id="rbpdf">PDF · ${rb.pages} pages · ${mbs(rb.bytes)}</button>` : ''}</div><h1>${E(b.title)}</h1><p class="mut">${E(b.edn)}</p>
      <div class="card">${b.parts.map((p, i) => `<div class="part"><div style="flex:1"><b>Part ${E(p.n)} – ${E(p.title)}</b><div class="small mut">${p.docs.length} documents</div></div><a class="btn sm" href="#books/${k}/${i}">Read</a></div>`).join('')}</div>`;
    const pb = $('#rbpdf'); if (pb) pb.onclick = () => roleBookPdf(k, pb);
    return;
  }
  const p = b.parts[+part]; if (!p) return vBook(k);
  $('#main').innerHTML = `<div class="row noprint"><a href="#books/${k}" class="btn ghost sm">← ${E(b.title)}</a><span class="sp"></span><button class="btn ghost sm" id="pr" disabled>Print / save as PDF</button></div>
    <h1>Part ${E(p.n)} – ${E(p.title)}</h1><p class="mut small">${E(p.desc || '')}</p><div id="bk"></div><div class="loading" id="bkl">Loading…</div>`;
  const ids = p.docs;
  for (let i = 0; i < ids.length; i += 20) {
    const need = ids.slice(i, i + 20).filter(id => !(S.docCache[id] && S.docCache[id].v === (S.dmap[id] || {}).v));
    if (need.length) { try { const got = rb ? (await rpc('gq_roles_docs', { p_code: null, p_k: S.k, p_ids: need })).docs || {} : await rpc('gq_book', { p_k: S.k, p_ids: need });
      for (const [id, d] of Object.entries(got)) S.docCache[id] = { id, ...d, owner: (S.dmap[id] || {}).o, history: [] }; } catch (e) { toast(e.message); } }
    if (!$('#bk')) return;
    $('#bk').insertAdjacentHTML('beforeend', ids.slice(i, i + 20).map(id => S.docCache[id] ? docHTML(S.docCache[id]) : '').join(''));
  }
  const l = $('#bkl'); if (l) l.remove(); const pr = $('#pr'); if (pr) { pr.disabled = false; pr.onclick = () => print(); }
}

/* ---------------- Changes (one place for everything that changed) ---------------- */
function vChanges() {
  const live = S.docs.filter(d => d.v > 1).sort((a, b) => (b.u || '').localeCompare(a.u || ''));
  const recent = Object.entries(S.ans).sort((a, b) => (b[1].at || '').localeCompare(a[1].at || '')).slice(0, 30);
  const qmap = Object.fromEntries(S.qs.map(q => [q.id, q]));
  $('#main').innerHTML = `<h1>Changes</h1><p class="mut">Everything that changed, in one place: documents rewritten from answers or requests, projects for management, and the latest answers.</p>
    <div class="kpis"><div class="kpi"><b>${Object.keys(S.ans).length}</b><span class="mut small">answers</span></div><div class="kpi"><b>${live.length}</b><span class="mut small">documents changed live</span></div><div class="kpi"><b>${S.projects.length}</b><span class="mut small">projects</span></div></div>
    ${packCard()}<h2>Projects for management</h2><p class="small mut">Drafted when a department answers “Partly” or “Not done yet”. Grouped by department; “similar” marks drafts that look like the same piece of work – open both and keep one.</p>
    <div class="row" style="gap:8px;flex-wrap:wrap;margin-bottom:8px"><input id="pjq" placeholder="Search projects" style="flex:1;min-width:200px" value="${E(S.pjq || '')}"><select id="pjs" style="max-width:220px"><option value="">Any status</option>${[...new Set(S.projects.map(p => p.status))].map(st => `<option${S.pjs === st ? ' selected' : ''}>${E(st)}</option>`).join('')}</select></div>
    <div id="pjl">${projectList()}</div>
    <h2>Documents changed live</h2><div class="card list" style="padding:6px 14px">${live.map(d => `<a class="it" href="#documents/${E(d.id)}"><span class="id">${E(d.id)}</span><span style="flex:1">${E(d.t)}</span><span class="tag live">v1.${d.v - 1}</span><span class="mut small">${when(d.u)}</span></a>`).join('') || '<div class="empty">No document has been changed yet.</div>'}</div>
    <h2>Latest answers</h2><div class="card list" style="padding:6px 14px">${recent.map(([id, a]) => { const q = qmap[id]; return q ? `<div class="it"><span style="flex:1"><b>${E(q.text)}</b><br><span class="small mut">${E(answerText(q, a))}</span></span><span class="tag">${E(deptName(q.dept))}</span><span class="mut small">${E(a.by || '')} · ${when(a.at)}</span></div>` : ''; }).join('') || '<div class="empty">No answers yet.</div>'}</div>`;
  const wirePj = () => $('#main').querySelectorAll('[data-pj]').forEach(a => a.onclick = e => { e.preventDefault(); openProject(+a.dataset.pj); });
  wirePj();
  $('#pjq').oninput = e => { S.pjq = e.target.value; $('#pjl').innerHTML = projectList(); wirePj(); };
  $('#pjs').onchange = e => { S.pjs = e.target.value; $('#pjl').innerHTML = projectList(); wirePj(); };
}
/* Pack check (24-Dec-2026): after each daily run, did everything built from the documents follow the changes – books, role books, charts,
   Know your role / HRMS, org chart, universe, trainings, read-and-sign packs? Written by the pipeline (pack/impact.py) into meta.pack_report. */
function packCard() {
  const r = S.meta.pack_report; if (!r || !Array.isArray(r.checks)) return '';
  const ok = r.checks.filter(c => c.status === 'ok').length, all = ok === r.checks.length;
  return `<h2>Pack check <span class="tag ${all ? 'ok' : 'warn'}">${E(r.status)}</span></h2>
    <p class="small mut">Checked ${E(when(r.built))}${r.since ? ' against the check of ' + E(when(r.since)) : ''}: ${r.n_changed || 0} document(s) changed${(r.added || []).length ? ', ' + r.added.length + ' added' : ''}${(r.removed || []).length ? ', ' + r.removed.length + ' retired' : ''}. Everything built from the documents is checked – ${ok} of ${r.checks.length} areas are in step${all ? '.' : '; the rest catch up as shown.'}</p>
    <div class="card list" style="padding:6px 14px">${r.checks.map(c => `<details class="it" style="display:block"><summary style="display:flex;gap:8px;align-items:center;cursor:pointer"><span aria-hidden="true">${c.status === 'ok' ? '✅' : '🔄'}</span><b style="flex:1">${E(c.name)}</b><span class="small mut">${c.status === 'ok' ? 'in step' : 'catching up' + (c.when ? ' – ' + E(c.when) : '')}</span></summary>
      <p class="small" style="margin:6px 0">${E(c.summary)}</p>${(c.items || []).length ? `<ul class="small" style="margin:0 0 6px">${c.items.map(x => `<li>${E(x)}</li>`).join('')}</ul>${c.n > c.items.length ? `<p class="small mut">+${c.n - c.items.length} more</p>` : ''}` : ''}</details>`).join('')}</div>
    ${(r.changed || []).length ? `<details class="small" style="margin:6px 0 14px"><summary>Documents changed since the last check (${r.n_changed})</summary>${r.changed.map(([i, t]) => `<a href="#documents/${E(i)}">${E(i)}</a> ${E(t)}`).join('<br>')}</details>` : ''}`;
}
/* Projects grouped by department (of the document or question they came from), with a "similar" hint for likely duplicates. */
const PJ_STOP = new Set('implementation implement establishment establish formalization formalisation formalize formalise standardization standardisation standardize alignment align project projects framework the and of for with to in a an process policy plan programme program rollout deployment finalization finalisation adoption harmonization regularization across all'.split(' '));
const pjKey = t => new Set(String(t || '').toLowerCase().replace(/\(.*?\)/g, ' ').replace(/[^a-z0-9 ]/g, ' ').split(/\s+/).filter(w => w.length > 2 && !PJ_STOP.has(w)));
function projectList() {
  const q = (S.pjq || '').toLowerCase(), qm = Object.fromEntries(S.qs.map(x => [x.id, x]));
  const deptOf = p => (S.dmap[p.doc] || {}).d || (qm[p.qid] || {}).dept || '';
  const L = S.projects.filter(p => (!q || p.title.toLowerCase().includes(q)) && (!S.pjs || p.status === S.pjs));
  const keys = new Map(S.projects.map(p => [p.id, pjKey(p.title)]));
  const sim = p => { const a = keys.get(p.id); return S.projects.filter(o => o.id !== p.id && (() => { const b = keys.get(o.id), i = [...a].filter(w => b.has(w)).length, u = new Set([...a, ...b]).size; return u && i / u >= 0.5; })()); };
  const by = {}; for (const p of L) (by[deptOf(p)] ||= []).push(p);
  const order = (S.meta.depts || []).map(([k]) => k).concat(['']);
  const html = order.filter(k => by[k]).map(k => `<h3 style="margin:14px 0 6px">${E(k ? deptName(k) : 'Other')} <span class="tag">${by[k].length}</span></h3><div class="card list" style="padding:6px 14px">${by[k].map(p => { const s2 = sim(p);
    return `<a class="it" href="#" data-pj="${p.id}"><span style="flex:1">${E(p.title)}${p.doc ? ` <span class="small mut">· ${E(p.doc)}</span>` : ''}${s2.length ? `<br><span class="small" style="color:var(--warn)" title="${E(s2.map(o => o.title).join(' · '))}">similar to ${s2.length} other draft${s2.length > 1 ? 's' : ''}: ${E(s2[0].title.slice(0, 70))}${s2.length > 1 ? '…' : ''}</span>` : ''}</span><span class="tag">${E(p.status)}</span><span class="mut small">${when(p.at)}</span></a>`; }).join('')}</div>`).join('');
  return html || '<div class="card empty">No projects match.</div>';
}
async function openProject(id) {
  let p; try { p = await rpc('gq_project', { p_k: S.k, p_id: id }); } catch (e) { return toast(e.message); }
  const b = p.body || {}, li = a => (a || []).map(x => `<li>${E(typeof x === 'string' ? x : `${x.step} — ${x.owner || ''} (${x.weeks || ''} weeks)`)}</li>`).join('');
  const md = `# ${b.title || p.title}\n\nOwner: ${b.owner || ''} · Duration: ${b.duration_weeks || ''} weeks\n\n## Problem\n${b.problem || ''}\n\n## Objective\n${b.objective || ''}\n\n## Plan\n${(b.steps || []).map(s => `- ${s.step} — ${s.owner || ''} (${s.weeks || ''} weeks)`).join('\n')}\n\n## Deliverables\n${(b.deliverables || []).map(x => '- ' + x).join('\n')}\n\n## Effort and cost\n${b.effort_and_cost || ''}\n\n## KPIs\n${(b.kpis || []).map(x => '- ' + x).join('\n')}\n\n## Risks\n${(b.risks || []).map(x => '- ' + x).join('\n')}\n\n## Decision needed\n${b.decision_needed || ''}\n`;
  const ov = document.createElement('div'); ov.className = 'overlay';
  ov.innerHTML = `<div class="modal"><div class="row"><h1 style="flex:1">${E(b.title || p.title)}</h1><button class="btn ghost sm" id="x">Close</button></div>
    <p class="small mut">${E(b.owner || '')} · ${E(String(b.duration_weeks || ''))} weeks · drafted ${when(p.at)} from ${p.doc ? `<a href="#documents/${E(p.doc)}">${E(p.doc)}</a>` : 'an answer'}</p>
    <p><b>Problem.</b> ${E(b.problem || '')}</p><p><b>Objective.</b> ${E(b.objective || '')}</p><h2>Plan</h2><ol>${li(b.steps)}</ol>
    <h2>Deliverables</h2><ul>${li(b.deliverables)}</ul><h2>Effort and cost</h2><p>${E(b.effort_and_cost || '')}</p><h2>KPIs</h2><ul>${li(b.kpis)}</ul><h2>Risks</h2><ul>${li(b.risks)}</ul><h2>Decision needed</h2><p>${E(b.decision_needed || '')}</p>
    <div class="row" style="margin-top:12px"><select id="pst" style="max-width:240px">${['Draft', 'Proposed to management', 'Approved', 'In progress', 'Done', 'Dropped'].map(s => `<option${s === p.status ? ' selected' : ''}>${s}</option>`).join('')}</select><button class="btn sm" id="pss">Update status</button><span class="sp"></span><button class="btn ghost sm" id="pcp">Copy</button></div></div>`;
  document.body.appendChild(ov);
  const close = () => ov.remove(); $('#x', ov).onclick = close; ov.onclick = e => { if (e.target === ov) close(); };
  $('#pcp', ov).onclick = async () => { try { await navigator.clipboard.writeText(md); toast('Copied'); } catch (e) { toast('Copy is blocked here'); } };
  $('#pss', ov).onclick = async () => { try { const r = await rpc('gq_project_status', { p_k: S.k, p_id: id, p_status: $('#pst', ov).value }); const x = S.projects.find(q => q.id === id); if (x) x.status = r.status; toast('Status updated'); close(); route(true); } catch (e) { toast(e.message); } };
}

/* ---------------- People (admin) ---------------- */
/* ---------------- training (first-class tab) ---------------- */
const COURSES = [{ id: 'induction', icon: '🏢', title: 'One Crux – the induction', who: 'Every employee', what: 'Eight short chapters: who we are, our constitution, who decides what, case flow, field conduct, data, pay and your rights.' },
  { id: 'ba', icon: '🤝', title: 'Business Associates – from invoice to payout', who: 'Business Associates, Operations Heads, Accounts', what: 'Reconciliation, invoice vs bank credit vs TDS vs GST, revenue share, the 60-day rule and the monthly claim. Final assessment, 80% to pass, unlimited retries.' },
  { id: 'field', icon: '🦺', title: 'Field executives – every visit, done right', who: 'Field executives, pickup executives and verifiers – Crux branches and Business Associates', what: 'Nine short chapters built on real doorstep moments: identity and permission, evidence, facts vs opinions, money and favours, safety and data – with role-plays and situations to solve. Final check, 80% to pass, then a signed undertaking.', undertaking: true }];
const CNAME = { induction: 'Induction', ba: 'BA course', field: 'Field executives' };
const LNAME = { en: 'English', hi: 'हिन्दी', mr: 'मराठी', gu: 'ગુજરાતી', bn: 'বাংলা', or: 'ଓଡ଼ିଆ', as: 'অসমীয়া', ta: 'தமிழ்', te: 'తెలుగు', kn: 'ಕನ್ನಡ', ml: 'മലയാളം', pa: 'ਪੰਜਾਬੀ' };
async function vTraining() {
  const base = location.origin + location.pathname.replace(/[^/]*$/, '') + 'training/';
  const hr = can('train_admin');
  $('#main').innerHTML = `<h1>🎓 Training</h1><p class="mut">Interactive, phone-friendly courses built from the controlled documents, in English and 11 Indian languages with natural recorded narration. Completions are recorded; a sign-off pack can require a course to be passed before signing.</p>
    <p class="small mut">Languages: ${Object.values(LNAME).join(' · ')}. Each person picks a language at the start and can switch at any time.</p>
    <div class="grid2">${COURSES.map(c => `<div class="card"><div style="font-size:30px">${c.icon}</div><h2 style="margin:4px 0">${E(c.title)}</h2><p class="small mut">${E(c.who)}</p><p>${E(c.what)}</p>
      <div class="row"><a class="btn sm" href="training/?course=${c.id}&k=${encodeURIComponent(S.k)}" target="_blank" rel="noopener">Open course ↗</a>${hr ? `<button class="btn ghost sm" data-inv="${c.id}">Copy invite</button>` : ''}</div></div>`).join('')}</div>
    ${hr ? '<h2>Completions</h2><div class="card" id="trn"><span class="mut">Loading…</span></div>' : ''}
    <p class="small mut">The field-executive undertaking is a draft (version 1.0, 23 Dec 2026) and is in the Legal Consultant's review as <a href="#documents/FRM-021" class="ref">FRM-021 – Field Executive Undertaking</a> (Review › Legal &amp; Compliance – agreements, letters &amp; forms elsewhere). Please don't invite field staff to sign until it is approved.</p>
    <p class="small mut">The BA course reflects the decisions of 19 Dec 2026 (share on bank credit with GST removed; 60 days from invoice date; claim by the 5th, payment on the 15th; fixed amount through payroll) – ratification and Legal / CA review pending.</p>`;
  if (!hr) return;
  let t; try { t = await rpc('gq_training_admin', { p_k: S.k }); } catch (e) { const el = $('#trn'); if (el) el.innerHTML = `<span class="mut">${E(e.message)}</span>`; return; }
  TRB.t = t; TRB.base = base; trBoard();
  $('#main').querySelectorAll('[data-inv]').forEach(b => b.onclick = async () => { const c = COURSES.find(x => x.id === b.dataset.inv);
    try { await navigator.clipboard.writeText(`Please complete “${c.title}” (about ${c.id === 'field' ? 25 : 15} minutes, works on your phone, in English or your own language)${c.undertaking ? ' and sign the undertaking at the end' : ''}: ${base}?course=${c.id}\nTraining code: ${t.code}`); toast('Invite copied'); } catch (e) { toast('Copy is blocked here'); } });
}
const TRB = { t: null, f: { course: 'induction', status: '', branch: '', manager: '', client: '', q: '' } };
function trStatus(p, c) { const r = p.runs && p.runs[c]; if (r && r.status === 'passed') return 'passed'; if (r) return 'progress'; return p.in_roster ? 'none' : 'none'; }
const TRS = { passed: ['Completed', 'ok'], progress: ['Started, not finished', 'warn'], none: ['Not started', 'bad'] };
function trBoard() {
  const t = TRB.t, f = TRB.f, el = $('#trn'); if (!el) return;
  const P = t.people || [];
  const uniq = k => [...new Set(P.flatMap(p => [].concat(p[k] || [])).filter(Boolean))].sort();
  const rows = P.filter(p => (!f.status || trStatus(p, f.course) === f.status) && (!f.branch || p.branch === f.branch) && (!f.manager || p.manager === f.manager)
    && (!f.client || (p.clients || []).includes(f.client)) && (!f.q || (p.name + ' ' + p.emp_id + ' ' + (p.mobile || '')).toLowerCase().includes(f.q.toLowerCase())));
  const cnt = st => P.filter(p => trStatus(p, f.course) === st).length;
  const sel = (k, list, all) => `<select data-f="${k}" style="max-width:190px">${`<option value="">${all}</option>` + list.map(x => `<option${f[k] === x ? ' selected' : ''}>${E(x)}</option>`).join('')}</select>`;
  const course = COURSES.find(c => c.id === f.course);
  const remind = p => `Hi ${p.name.split(' ')[0]}, please complete the Crux training “${course.title}” (about ${f.course === 'field' ? 25 : 15} minutes, on your phone, in your language): ${TRB.base}?course=${f.course}${p.lang && p.lang !== 'en' ? '&lang=' + p.lang : ''}\nTraining code: ${t.code}`;
  el.innerHTML = `<div class="row" style="flex-wrap:wrap;gap:8px"><select data-f="course" style="max-width:220px">${COURSES.map(c => `<option value="${c.id}"${f.course === c.id ? ' selected' : ''}>${CNAME[c.id] || c.id}</option>`).join('')}</select>
      <button class="btn ${f.status === 'passed' ? '' : 'ghost'} sm" data-st="passed">✓ Completed ${cnt('passed')}</button><button class="btn ${f.status === 'progress' ? '' : 'ghost'} sm" data-st="progress">◐ Started ${cnt('progress')}</button><button class="btn ${f.status === 'none' ? '' : 'ghost'} sm" data-st="none">○ Not started ${cnt('none')}</button></div>
    <div class="row" style="flex-wrap:wrap;gap:8px;margin-top:8px">${sel('branch', uniq('branch'), 'All locations')}${sel('manager', uniq('manager'), 'All managers')}${sel('client', uniq('clients'), 'All clients')}
      <input data-f="q" placeholder="Search name, ID, mobile" value="${E(f.q)}" style="max-width:220px"><span class="sp"></span><button class="btn ghost sm" id="trcsv">Download list (CSV)</button>${rows.some(p => trStatus(p, f.course) !== 'passed' && p.mobile) ? '<button class="btn ghost sm" id="trrem">Copy reminders</button>' : ''}</div>
    <p class="small mut" style="margin:8px 0">${rows.length} of ${P.length} people${t.roster_n ? ` · HR list: ${t.roster_n} active employees, updated ${when(t.roster_at)}` : ' · No HR list uploaded yet, so “Not started” only shows people who registered on other courses. Upload the HRMS export below to see everyone.'}</p>
    <div style="overflow-x:auto"><table class="t" style="min-width:900px"><tr><th>Name</th><th>Emp ID</th><th>Designation</th><th>Location</th><th>Manager</th><th>Clients · scope</th><th>Mobile</th><th>Language</th><th>Status</th><th></th></tr>
      ${rows.slice(0, 400).map(p => { const st = trStatus(p, f.course), r = (p.runs || {})[f.course]; return `<tr><td><b>${E(p.name)}</b>${p.in_roster ? '' : ' <span class="tag" title="Registered but not in the uploaded HR list">not in HR list</span>'}${p.doj ? `<br><span class="small mut">joined ${E(new Date(p.doj).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }))}</span>` : ''}</td>
        <td>${E(p.emp_id)}</td><td>${E(p.designation || '')}</td><td>${E(p.branch || '')}</td><td>${E(p.manager || '')}</td><td class="small">${E((p.clients || []).join(', '))}${(p.scopes || []).length ? `<br><span class="mut">${E(p.scopes.join(', '))}</span>` : ''}</td><td class="small">${E(p.mobile || '')}</td><td class="small">${E(LNAME[p.lang] || '')}${p.employer && p.employer !== 'Crux' ? `<br><span class="mut">${E(p.employer)}</span>` : ''}</td>
        <td><span class="tag ${TRS[st][1]}">${TRS[st][0]}</span>${r && r.status === 'passed' ? `<br><span class="small mut">${r.score}/${r.total} · ${when(r.at)}</span>` : r ? `<br><span class="small mut">${r.attempts ? r.attempts + ' attempt(s) · ' : ''}since ${when(r.started || r.at)}</span>` : ''}${course.undertaking && r && r.status === 'passed' ? (r.u ? `<br><button class="btn link" data-up="${E(String(r.u.id))}">✍ Undertaking U-${E(String(r.u.id))} · print</button>` : '<br><span class="tag warn">Undertaking not signed</span>') : ''}</td>
        <td>${st !== 'passed' && p.mobile ? `<a class="btn link" target="_blank" rel="noopener" href="https://wa.me/91${E(p.mobile)}?text=${encodeURIComponent(remind(p))}">Remind</a>` : ''}</td></tr>`; }).join('') || '<tr><td colspan="10" class="mut">No one matches.</td></tr>'}</table></div>
    ${(t.legacy || []).length ? `<details style="margin-top:10px"><summary class="small">${t.legacy.length} completion(s) recorded before the sign-in step (name only)</summary>${t.legacy.map(r => `<div class="part"><b style="flex:1">${E(r.name)}</b><span class="mut small">${E(r.branch || '')}</span><span class="tag">${CNAME[r.course] || r.course} ${r.score}/${r.total}</span><span class="mut small">${when(r.at)}</span></div>`).join('')}</details>` : ''}
    ${(t.undertakings || []).length ? `<details style="margin-top:14px"><summary><b>Signed undertakings (${t.undertakings.length})</b></summary><div class="card" style="margin-top:8px">${t.undertakings.slice(0, 300).map(x => `<div class="part"><b style="flex:1">${E(x.name || '')}</b><span class="small mut">${E(x.emp_id || '')} · ${E(x.branch || '')} · ${E(x.employer || '')}</span><span class="tag">${E(CNAME[x.course] || x.course || '')}</span><span class="small">${E(LNAME[x.lang] || x.lang || '')}</span><span class="mut small">${when(x.at)}</span><button class="btn link" data-up="${E(String(x.id))}">Print U-${E(String(x.id))}</button></div>`).join('')}</div></details>` : ''}
    <details style="margin-top:14px"><summary><b>Set-up: HR list and form choices</b></summary>
      <div class="card" style="margin-top:8px"><b>Upload the HRMS employee export</b><p class="small mut">Excel or CSV. Columns are recognised by their headings: employee ID / code, name, mobile, date of joining, designation, branch / location, reporting manager, and optionally client and scope (several values separated by commas). With it, employees only type their ID and mobile number – the rest fills in – and you see who has not started. The file stays in CRUX Policy's database; it is not published anywhere.</p>
        <input type="file" id="trfile" accept=".xlsx,.xls,.csv"><label class="small" style="display:block;margin-top:6px"><input type="checkbox" id="trfull" style="width:auto"> This is the full list of current employees (anyone missing is marked as left)</label><div id="trprev"></div></div>
      <div class="card"><b>Choices shown in the form</b> <span class="small mut">– one per line; values from the HR list are added automatically</span>
        <div class="grid2" style="margin-top:8px">${['clients', 'scopes', 'designations', 'branches'].map(k => `<div><label class="f">${{ clients: 'Clients', scopes: 'Scopes of work', designations: 'Designations', branches: 'Locations / branches' }[k]}</label><textarea rows="7" data-l="${k}">${E((t.lists[k] || []).join('\n'))}</textarea></div>`).join('')}</div>
        <div class="row"><span class="sp"></span><button class="btn sm" id="trls">Save choices</button></div></div></details>`;
  el.querySelectorAll('[data-f]').forEach(x => { x.onchange = () => { f[x.dataset.f] = x.value; trBoard(); }; if (x.tagName === 'INPUT') x.oninput = () => { f.q = x.value; clearTimeout(TRB.h); TRB.h = setTimeout(() => { trBoard(); const q = $('[data-f="q"]'); if (q) { q.focus(); q.setSelectionRange(q.value.length, q.value.length); } }, 350); }; });
  el.querySelectorAll('[data-st]').forEach(b => b.onclick = () => { f.status = f.status === b.dataset.st ? '' : b.dataset.st; trBoard(); });
  el.querySelectorAll('[data-up]').forEach(b => b.onclick = () => printUndertakingHR(b.dataset.up));
  $('#trcsv').onclick = () => { const q = v => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const csv = [['Name', 'Employee ID', 'Mobile', 'Date of joining', 'Designation', 'Location', 'Manager', 'Clients', 'Scope', 'In HR list', 'Language', 'Works for', 'Course', 'Status', 'Score', 'Completed / started', 'Undertaking'].map(q).join(',')]
      .concat(rows.map(p => { const r = (p.runs || {})[f.course]; return [p.name, p.emp_id, p.mobile, p.doj, p.designation, p.branch, p.manager, (p.clients || []).join('; '), (p.scopes || []).join('; '), p.in_roster ? 'yes' : 'no', LNAME[p.lang] || '', p.employer || '', course.title, TRS[trStatus(p, f.course)][0], r && r.total ? r.score + '/' + r.total : '', r ? (r.status === 'passed' ? r.at : r.started || r.at) : '', r && r.u ? 'U-' + r.u.id + ' ' + r.u.at : ''].map(q).join(','); })).join('\n');
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['\ufeff' + csv], { type: 'text/csv' })); a.download = `training-${f.course}-${new Date().toISOString().slice(0, 10)}.csv`; a.click(); };
  const rm = $('#trrem'); if (rm) rm.onclick = async () => { const txt = rows.filter(p => trStatus(p, f.course) !== 'passed' && p.mobile).map(p => `${p.name} (${p.mobile}): ${remind(p)}`).join('\n\n'); try { await navigator.clipboard.writeText(txt); toast('Reminders copied'); } catch (e) { toast('Copy is blocked here'); } };
  $('#trls').onclick = async () => { const d = {}; el.querySelectorAll('[data-l]').forEach(x => d[x.dataset.l] = [...new Set(x.value.split('\n').map(v => v.trim()).filter(Boolean))]);
    try { await rpc('gq_training_setup', { p_k: S.k, p_action: 'lists', p_data: d }); toast('Choices saved'); TRB.t.lists = d; } catch (e) { toast(e.message, 5000); } };
  $('#trfile').onchange = () => trUpload($('#trfile').files[0]);
}
async function printUndertakingHR(id) {   // HR copy of a signed undertaking: what the person saw (their language), the English text, signature and audit details
  let u; try { u = await rpc('gq_training_undertaking', { p_k: S.k, p_id: +id }); } catch (e) { return toast(e.message, 5000); }
  if (!u) return toast('Not found');
  const sh = u.text_shown || {}, en = u.text_en || {}, other = (u.lang || 'en') !== 'en';
  const sig = u.sig && /^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(u.sig.png || '') ? u.sig.png : '';
  const consEn = en.consequence ? (String(u.employer || '').startsWith('BA') ? en.consequence.ba : en.consequence.crux) : '';
  const at = new Date(u.at).toLocaleString('en-IN', { dateStyle: 'long', timeStyle: 'short', timeZone: 'Asia/Kolkata' }) + ' IST';
  const w = window.open('', '_blank'); if (!w) return toast('Allow pop-ups to print');
  w.document.write(`<!doctype html><html lang="${E(u.lang || 'en')}"><head><meta charset="utf-8"><title>Undertaking U-${E(String(u.id))}</title><style>
    body{font:14px/1.5 "Noto Sans","Nirmala UI","Segoe UI",system-ui,sans-serif;max-width:760px;margin:24px auto;padding:0 18px;color:#111}h1{font-size:20px;margin:10px 0}
    li{margin:6px 0}small,.en{color:#555}.en{font-size:12px}.box{border:1px solid #ccc;border-radius:8px;padding:10px 14px;margin:12px 0}table{border-collapse:collapse;font-size:12px}td{padding:3px 8px;border-bottom:1px solid #eee;vertical-align:top}
    @media print{button{display:none}}</style></head><body><img src="${E(location.origin + location.pathname.replace(/[^/]*$/, '') + 'training/logo.png')}" alt="CRUX" style="height:38px"><div class="en">Crux Risk Management Private Limited</div>
    <h1>${E(sh.title || en.title || 'Undertaking')}</h1>${other ? `<div class="en">${E(en.title || '')}</div>` : ''}
    <ol>${(sh.points || en.points || []).map((x, i) => `<li>${E(x)}${other && en.points ? `<div class="en">${E(en.points[i] || '')}</div>` : ''}</li>`).join('')}</ol>
    <p>${E(sh.consequence || consEn)}</p>${other ? `<p class="en">${E(consEn)}</p>` : ''}<p>${E(sh.declaration || '')}</p><p>${E(sh.law || en.law || '')}${other ? ' ' + E(sh.prevails || en.prevails || '') : ''}</p>
    ${sig ? `<img src="${sig}" alt="signature" style="height:90px;border-bottom:1px solid #999">` : ''}
    <div class="box"><table><tr><td>Signed by</td><td><b>${E(u.name || '')}</b></td></tr><tr><td>Employee / BA ID</td><td>${E(u.emp_id || '')}</td></tr><tr><td>Works for</td><td>${E(u.employer || '')}</td></tr>
      <tr><td>Location</td><td>${E(u.branch || '')}</td></tr><tr><td>Signed on</td><td>${E(at)}</td></tr><tr><td>Language shown</td><td>${E(LNAME[u.lang] || u.lang || '')}</td></tr>
      <tr><td>Training result</td><td>${u.total ? E(u.score + ' / ' + u.total) : ''}${u.passed_at ? ' · passed ' + E(new Date(u.passed_at).toLocaleDateString('en-IN')) : ''}</td></tr>
      <tr><td>Undertaking version</td><td>${en.doc ? E(en.doc) + ' · ' : ''}${E(u.version || '')}${en.date ? ' (' + E(en.date) + ')' : ''}</td></tr><tr><td>Reference</td><td>U-${E(String(u.id))} · ${E(String(u.hash || ''))}</td></tr>
      <tr><td>Recorded from</td><td>${E(u.ip || '')} · ${E(String(u.ua || '').slice(0, 120))}</td></tr></table></div>
    <button onclick="print()">Print</button></body></html>`);
  w.document.close(); setTimeout(() => { try { w.print(); } catch (e) {} }, 400);
}
const XLSX_URL = 'https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js';
async function trUpload(file) {
  if (!file) return; const pv = $('#trprev'); pv.innerHTML = '<p class="small mut">Reading…</p>';
  try {
    if (!window.XLSX) await new Promise((ok, no) => { const sc = document.createElement('script'); sc.src = XLSX_URL; sc.onload = ok; sc.onerror = () => no(new Error('Could not load the Excel reader')); document.head.appendChild(sc); });
    const wb = XLSX.read(await file.arrayBuffer(), { type: 'array', cellDates: true }); const ws = wb.Sheets[wb.SheetNames[0]];
    const raw = XLSX.utils.sheet_to_json(ws, { defval: '', raw: true });
    if (!raw.length) throw new Error('The first sheet is empty');
    const H = Object.keys(raw[0]), find = re => H.find(h => re.test(h.toLowerCase().replace(/[^a-z]/g, ' ')));
    const M = { emp_id: find(/emp.*(id|code|no)|employee (id|code|no)|staff (id|code)|^code$|^id$/), name: find(/^(employee |emp |full )?name$|name of|employee name/) || find(/name/), mobile: find(/mobile|phone|contact/),
      doj: find(/join|doj/), designation: find(/designation|title|role/), branch: find(/branch|location|city|office/), manager: find(/manager|reporting|supervisor/), clients: find(/client|bank/), scopes: find(/scope|process|work type/) };
    if (!M.emp_id || !M.name) throw new Error('Could not find the employee ID and name columns. Headings found: ' + H.join(', '));
    const day = v => { if (v instanceof Date) return new Date(v.getTime() - v.getTimezoneOffset() * 60000).toISOString().slice(0, 10); if (typeof v === 'number' && v > 20000 && v < 80000) return new Date(Math.round((v - 25569) * 86400000)).toISOString().slice(0, 10);
      const m = String(v).trim().match(/^(\d{1,2})[-/. ](\d{1,2}|[A-Za-z]{3,})[-/. ](\d{2,4})$/); if (m) { const mo = isNaN(m[2]) ? 'janfebmaraprmayjunjulaugsepoctnovdec'.indexOf(m[2].slice(0, 3).toLowerCase()) / 3 + 1 : +m[2]; const y = m[3].length === 2 ? 2000 + +m[3] : +m[3]; return mo > 0 ? `${y}-${String(mo).padStart(2, '0')}-${m[1].padStart(2, '0')}` : ''; }
      return /^\d{4}-\d{2}-\d{2}/.test(String(v)) ? String(v).slice(0, 10) : ''; };
    const list = v => String(v || '').split(/[,;/|]/).map(x => x.trim()).filter(Boolean);
    const rows = raw.map(r => ({ emp_id: String(r[M.emp_id]).trim(), name: String(r[M.name]).trim(), mobile: M.mobile ? String(r[M.mobile]) : '', doj: M.doj ? day(r[M.doj]) : '', designation: M.designation ? String(r[M.designation]).trim() : '',
      branch: M.branch ? String(r[M.branch]).trim() : '', manager: M.manager ? String(r[M.manager]).trim() : '', clients: M.clients ? list(r[M.clients]) : [], scopes: M.scopes ? list(r[M.scopes]) : [] })).filter(r => r.emp_id && r.name);
    const full = $('#trfull').checked;
    pv.innerHTML = `<div class="res ok" style="margin-top:8px"><b>${rows.length} employees read</b> from “${E(wb.SheetNames[0])}”.<br><span class="small">${Object.entries(M).map(([k, h]) => `${k.replace('_', ' ')} ← ${h ? E(h) : '<i>not found</i>'}`).join(' · ')}</span>
      <br><span class="small mut">${rows.filter(r => r.mobile.replace(/\D/g, '').length >= 10).length} with a mobile number, ${rows.filter(r => r.doj).length} with a joining date.${full ? ' Anyone not in this file will be marked as left.' : ''}</span><div class="row" style="margin-top:8px"><span class="sp"></span><button class="btn sm" id="trgo">Upload ${rows.length}</button></div></div>`;
    $('#trgo').onclick = async () => { $('#trgo').disabled = true; let n = 0;
      try { for (let i = 0; i < rows.length; i += 400) { const r = await rpc('gq_training_setup', { p_k: S.k, p_action: 'roster', p_data: { rows: rows.slice(i, i + 400), full: full && rows.length <= 400 } }); n += r.loaded; }
        if (full && rows.length > 400) toast('Uploaded – “mark as left” works for files up to 400 rows; tick it again with a smaller file if needed', 6000); else toast(`${n} employees loaded`);
        vTraining(); } catch (e) { toast(e.message, 6000); $('#trgo').disabled = false; } };
  } catch (e) { pv.innerHTML = `<p class="small" style="color:#a8322d">${E(e.message)}</p>`; }
}
const ROLE_L = { owner: 'Owner', mgmt: 'Management – all departments', hod: 'Department head', none: 'No access' };
async function vAdmin() {
  if (!can('people')) { location.hash = '#questions'; return; }
  $('#main').innerHTML = '<div class="loading">Loading…</div>';
  let ppl = []; try { ppl = await rpc('gq_admin', { p_k: S.k, p_action: 'people', p_data: {} }); } catch (e) { $('#main').innerHTML = `<div class="card empty">${E(e.message)}</div>`; return; }
  const base = location.origin + location.pathname;
  const D = S.meta.depts || [];
  const row = p => `<div class="it pp" data-t="${E(p.token)}" style="flex-wrap:wrap;gap:6px"><span style="flex:1;min-width:200px"><b>${E(p.name)}</b>${p.active ? '' : ' <span class="tag bad">switched off</span>'}<br>
      <span class="small mut">${E(ROLE_L[p.role] || p.role)}${p.depts.length ? ' · HOD: ' + p.depts.map(deptName).map(E).join(', ') : ''}${p.email ? ' · ' + E(p.email) : ''}</span><br>
      <span class="small mut">Last opened ${p.seen ? when(p.seen) : 'never'} · link issued ${when(p.link_at)}${p.note ? ' · ' + E(p.note) : ''}</span></span>
    ${p.role === 'owner' ? '<span class="tag ok">you</span>' : `<button class="btn ghost sm" data-ed="${E(p.token)}">Edit access</button>`}
    <button class="btn ghost sm" data-cp="${E(p.token)}">Copy link</button>${p.role === 'owner' ? '' : `<button class="btn link" data-rot="${E(p.token)}">New link</button>`}</div>`;
  $('#main').innerHTML = `<h1>People</h1><p class="mut">Only you can see this page. Each person's link opens only their departments; management (Arun, Virendra, Manish) sees all departments but not this page. Every change here is recorded.</p>
    <div class="card list" style="padding:6px 14px">${ppl.map(row).join('')}</div><div id="ped"></div>
    <div class="card"><b>Add a person</b><div class="fields"><div><label class="f">Name</label><input id="pn" placeholder="Full name"></div><div><label class="f">Email (for the record)</label><input id="pe" type="email" placeholder="name@cruxindia.co.in"></div>
      <div><label class="f">Access</label><select id="pr"><option value="hod">Department head</option><option value="mgmt">Management – all departments</option></select></div></div>
      <label class="f">Departments</label><div class="opts" id="pdx">${D.map(([k, l]) => `<button class="opt" data-d="${k}">${E(l)}</button>`).join('')}</div>
      <div class="row"><span class="sp"></span><button class="btn" id="padd">Create link</button></div><div id="pout"></div></div>
    <h2>Security log</h2><div class="card" id="audit"><span class="mut">Loading…</span></div>
    <h2>Issue &amp; Risk Logger connection</h2><div class="card" id="irl"><span class="mut">Loading…</span></div>
    <h2>HRMS link (Google Apps Script)</h2><div class="card" id="hrms"><span class="mut">Loading…</span></div>
    <h2>Training</h2><div class="card"><a href="#training">Courses, invite code and completions are in the 🎓 Training tab →</a></div>`;
  const pick = box => { box.querySelectorAll('[data-d]').forEach(b => b.onclick = () => b.classList.toggle('sel')); return () => [...box.querySelectorAll('.opt.sel')].map(b => b.dataset.d); };
  const addSel = pick($('#pdx'));
  $('#padd').onclick = async () => {
    const name = $('#pn').value.trim(); if (!name) return toast('Enter a name'); const depts = addSel(), role = $('#pr').value;
    if (role === 'hod' && !depts.length) return toast('Choose at least one department');
    try { const r = await rpc('gq_admin', { p_k: S.k, p_action: 'add', p_data: { name, role, depts, email: $('#pe').value.trim() } }); const link = base + '?k=' + r.token;
      $('#pout').innerHTML = `<div class="res ok">Link for ${E(name)}: <input value="${E(link)}" readonly onclick="this.select()" style="margin-top:6px"></div>`; try { await navigator.clipboard.writeText(link); toast('Link copied'); } catch (e) {} setTimeout(vAdmin, 8000);
    } catch (e) { toast(e.message, 5000); }
  };
  $('#main').querySelectorAll('[data-cp]').forEach(b => b.onclick = async () => { try { await navigator.clipboard.writeText(base + '?k=' + b.dataset.cp); toast('Link copied'); } catch (e) { toast('Copy is blocked here'); } });
  $('#main').querySelectorAll('[data-rot]').forEach(b => b.onclick = async () => { if (b.dataset.sure !== '1') { b.dataset.sure = '1'; b.textContent = 'Press again – the old link stops working'; return; }
    try { const r = await rpc('gq_admin', { p_k: S.k, p_action: 'rotate', p_data: { token: b.dataset.rot } }); try { await navigator.clipboard.writeText(base + '?k=' + r.token); toast('New link copied – send it to the person'); } catch (e) {} vAdmin(); } catch (e) { toast(e.message, 5000); } });
  $('#main').querySelectorAll('[data-ed]').forEach(b => b.onclick = () => {
    const p = ppl.find(x => x.token === b.dataset.ed);
    $('#ped').innerHTML = `<div class="card"><b>Access for ${E(p.name)}</b><div class="fields"><div><label class="f">Access</label><select id="er">${['hod', 'mgmt', 'none'].map(r => `<option value="${r}"${p.role === r ? ' selected' : ''}>${ROLE_L[r]}</option>`).join('')}</select></div>
        <div><label class="f">Email</label><input id="ee" type="email" value="${E(p.email || '')}"></div></div>
      <label class="f">Departments (as HOD)</label><div class="opts" id="edx">${D.map(([k, l]) => `<button class="opt${p.depts.includes(k) ? ' sel' : ''}" data-d="${k}">${E(l)}</button>`).join('')}</div>
      <label class="small" style="display:block;margin-top:8px"><input type="checkbox" id="eact" style="width:auto"${p.active ? ' checked' : ''}> Link switched on</label>
      <div class="row"><span class="sp"></span><button class="btn ghost" id="ec">Cancel</button><button class="btn" id="es">Save</button></div></div>`;
    const eSel = pick($('#edx')); $('#ped').scrollIntoView({ behavior: 'smooth' }); $('#ec').onclick = () => $('#ped').innerHTML = '';
    $('#es').onclick = async () => { try { await rpc('gq_admin', { p_k: S.k, p_action: 'update', p_data: { token: p.token, role: $('#er').value, depts: eSel(), email: $('#ee').value.trim(), active: $('#eact').checked } }); toast('Saved'); vAdmin(); } catch (e) { toast(e.message, 5000); } };
  });
  rpc('gq_admin', { p_k: S.k, p_action: 'audit', p_data: {} }).then(L => { const el = $('#audit'); if (!el) return;
    const den = L.filter(x => !x.ok);
    el.innerHTML = `<p class="small mut">${den.length} refused attempt(s) in the last ${L.length} events. Refusals are normal when someone clicks an old link; repeated refusals from one person are worth a call.</p>` +
      (L.slice(0, 40).map(x => `<div class="part"><span class="tag ${x.ok ? '' : 'bad'}">${x.ok ? 'change' : 'refused'}</span><b style="flex:1">${E(x.who || '')}</b><span class="small mut">${E(x.action)} ${E(x.target || '')}</span><span class="small mut">${when(x.at)}</span></div>`).join('') || '<div class="mut small">Nothing recorded yet.</div>');
  }).catch(() => {});
  const irl = (act) => rpc('gq_intake_admin', { p_k: S.k, p_action: act }).then(t => { const el = $('#irl'); if (!el) return;
    const script = location.origin + location.pathname.replace(/[^/]*$/, '') + 'irl_sync.txt';
    el.innerHTML = `<p class="mut small">New cases in the Issue &amp; Risk Logger sheet arrive in Requests by themselves (every 15 minutes), marked confidential, with no reporter details.</p>
      <div class="part"><b style="flex:1">Connection</b><span class="tag ${t.active ? 'ok' : ''}">${t.active ? 'key active' : 'not connected'}</span></div>
      <div class="part"><b style="flex:1">Last sync from the sheet</b><span class="mut small">${t.last_sync ? when(t.last_sync) : 'never'}</span></div>
      <div class="part"><b style="flex:1">Cases linked</b><span class="tag">${t.linked}/${t.cases}</span></div>
      ${t.key ? `<div class="res ok"><b>Sync key – copy it now, it is shown only once.</b> <input value="${E(t.key)}" readonly onclick="this.select()" style="margin-top:6px"></div>` : ''}
      <div class="row" style="margin-top:8px"><a class="btn ghost sm" href="${E(script)}" target="_blank" rel="noopener">Sheet script</a><span class="sp"></span>${t.active ? '<button class="btn link" id="irlrv">Disconnect</button>' : ''}<button class="btn ghost sm" id="irlnew">${t.active ? 'New key' : 'Connect'}</button></div>`;
    $('#irlnew').onclick = () => { if (t.active && $('#irlnew').dataset.sure !== '1') { $('#irlnew').dataset.sure = '1'; $('#irlnew').textContent = 'Press again – the old key stops working'; return; } irl('new_key'); };
    const rv = $('#irlrv'); if (rv) rv.onclick = () => { if (rv.dataset.sure !== '1') { rv.dataset.sure = '1'; rv.textContent = 'Press again to disconnect'; return; } irl('revoke'); };
  }).catch(e => { const el = $('#irl'); if (el) el.innerHTML = `<span class="mut">${E(e.message)}</span>`; });
  irl('status');
  const hrms = (act) => rpc('gq_hrms_admin', { p_k: S.k, p_action: act }).then(t => { const el = $('#hrms'); if (!el) return;
    const dir = location.origin + location.pathname.replace(/[^/]*$/, ''), api = `${SUPA}/functions/v1/crux-roles/v1`;
    el.innerHTML = `<p class="mut small">Your HRMS reads the roles, KRAs, KPIs, documents and books from here, and creates each new joiner's sign-off link for their designation. Packs follow the current documents by themselves.</p>
      <div class="part"><b style="flex:1">API address</b><input value="${E(api)}" readonly onclick="this.select()" style="max-width:420px"></div>
      <div class="part"><b style="flex:1">Key</b><span class="tag ${t.active ? 'ok' : ''}">${t.active ? 'active · ends …' + E(t.last4 || '') : 'not connected'}</span></div>
      ${t.created_at ? `<div class="part"><b style="flex:1">Created</b><span class="mut small">${when(t.created_at)}${t.created_by ? ' by ' + E(t.created_by) : ''}${t.last_used ? ' · last used ' + when(t.last_used) : ' · not used yet'}</span></div>` : ''}
      ${t.key ? `<div class="res ok"><b>HRMS key – copy it now, it is shown only once.</b> Put it in the Apps Script project under Project settings → Script properties as <code>CRUX_API_KEY</code>. <input value="${E(t.key)}" readonly onclick="this.select()" style="margin-top:6px"></div>` : ''}
      <div class="row" style="margin-top:8px"><a class="btn ghost sm" href="${E(dir)}roles/hrms_apps_script.txt" target="_blank" rel="noopener">Apps Script code</a><a class="btn ghost sm" href="roles/" target="_blank" rel="noopener">Know your role</a><span class="sp"></span>${t.active ? '<button class="btn link" id="hrmsrv">Disconnect</button>' : ''}<button class="btn ghost sm" id="hrmsnew">${t.active ? 'New key' : 'Connect'}</button></div>`;
    $('#hrmsnew').onclick = () => { if (t.active && $('#hrmsnew').dataset.sure !== '1') { $('#hrmsnew').dataset.sure = '1'; $('#hrmsnew').textContent = 'Press again – the old key stops working'; return; } hrms('new'); };
    const rv = $('#hrmsrv'); if (rv) rv.onclick = () => { if (rv.dataset.sure !== '1') { rv.dataset.sure = '1'; rv.textContent = 'Press again to disconnect'; return; } hrms('revoke'); };
  }).catch(e => { const el = $('#hrms'); if (el) el.innerHTML = `<span class="mut">${E(e.message)}</span>`; });
  hrms('status');
}

/* ---------------- Requests (HR & Administration) ----------------
   Log a request or complaint → AI checks every current process and suggests what is needed → you comment and choose →
   it drafts every material (circular, emails, document changes, new documents, reply) → one click applies it everywhere. */
const canReq = () => S.me && can('requests');
const KINDS = ['Missing policy / process', 'Process change request', 'Issue', 'Risk', 'Feedback', 'Query'];
const RGROUPS = [['all', 'All'], ['issue', 'Issues'], ['risk', 'Risks'], ['feedback', 'Feedback'], ['change', 'Process changes'], ['query', 'Queries']];
const rgroup = k => /complain|issue|incident/i.test(k || '') ? 'issue' : /risk/i.test(k || '') ? 'risk' : /suggest|feedback/i.test(k || '') ? 'feedback' : /query|question/i.test(k || '') ? 'query' : 'change';
const OPT_LABEL = { process_change: 'Change a process', new_process: 'New process / form', circular: 'Circular', email: 'Email notice', project: 'Project for management', no_change: 'No change – reply only' };
const STEPS = ['Received', 'Analysed', 'Decided', 'Materials ready', 'Applied'];
const stepOf = st => ({ 'New': 0, 'Analysing': 0, 'Ready to decide': 1, 'Building': 2, 'Ready to apply': 3, 'Applying': 3, 'Done': 4, 'Closed': 4 })[st] ?? 0;
async function vRequests() {
  if (!canReq()) return vQuestions();
  $('#main').innerHTML = '<div class="loading">Loading…</div>';
  let L = []; try { L = await rpc('gq_requests_list', { p_k: S.k }); } catch (e) { $('#main').innerHTML = `<div class="card empty">${E(e.message)}</div>`; return; }
  const open = L.filter(r => !['Done', 'Closed'].includes(r.status));
  $('#main').innerHTML = `<div class="row"><h1 style="flex:1">Requests</h1><button class="btn" id="rnew">+ New request</button></div>
    <p class="mut">${can('process') ? 'Log a process change, an issue, a risk or feedback. It is checked against every current policy and process, you choose what to do, and everything needed is drafted and applied for you.' : 'Found a policy, process or procedure that is missing, outdated or not followed? Raise it here for your department. Management reviews every request; you can follow its status and add information.'}</p>
    <div id="rform"></div>
    <div class="kpis"><div class="kpi"><b>${open.length}</b><span class="mut small">open</span></div><div class="kpi"><b>${L.filter(r => r.status === 'Done').length}</b><span class="mut small">applied</span></div><div class="kpi"><b>${L.length}</b><span class="mut small">all</span></div></div>
    <div class="chips" id="rtabs" style="margin:10px 0">${RGROUPS.map(([g, lb]) => { const n = g === 'all' ? L.length : L.filter(r => rgroup(r.kind) === g).length; return `<button class="chip${(S.reqTab || 'all') === g ? ' on' : ''}" data-g="${g}"${n || g === 'all' ? '' : ' disabled'}>${lb}<span class="n">${n}</span></button>`; }).join('')}</div>
    <div class="card list" id="rlist" style="padding:6px 14px">${L.filter(r => (S.reqTab || 'all') === 'all' || rgroup(r.kind) === S.reqTab).map(r => `<a class="it" href="#requests/${r.id}"><span class="id">${E(r.ref)}</span><span style="flex:1"><b>${E(r.title)}</b><br><span class="small mut">${E(r.kind)} · ${E(deptName(r.dept))}${r.raised_by ? ' · from ' + E(r.raised_by) : ''}</span></span>${r.src_ref ? `<span class="tag">${E(r.src_ref)}</span>` : ''}${r.restricted ? '<span class="tag bad" title="Visible to administrators only">confidential</span>' : ''}<span class="tag ${r.status === 'Done' ? 'ok' : r.status === 'Closed' ? '' : 'live'}">${E(r.status)}</span><span class="mut small">${when(r.at)}</span></a>`).join('') || '<div class="empty">No requests yet. Press “New request” to log the first one.</div>'}</div>`;
  $('#rnew').onclick = () => reqForm();
  try { const pf = JSON.parse(sessionStorage.getItem('crux_uni_prefill') || 'null'); if (pf) { sessionStorage.removeItem('crux_uni_prefill'); reqForm(); $('#rt').value = pf.title || ''; $('#rx').value = pf.details || ''; $('#rx').focus(); } } catch (e) {}
  $('#rtabs').querySelectorAll('[data-g]').forEach(b => b.onclick = () => { S.reqTab = b.dataset.g; vRequests(); });
}
function reqForm() {
  let kind = KINDS[0], dept = scope().includes(S.dept) ? S.dept : scope()[0];
  $('#rform').innerHTML = `<div class="card"><b>New request</b>
    <label class="f">What is it?</label><div class="opts" id="rk">${KINDS.map(k => `<button class="opt${k === kind ? ' sel' : ''}" data-k="${E(k)}">${E(k)}</button>`).join('')}</div>
    <label class="f">Department</label><div class="opts" id="rd">${myDepts().map(([k, l]) => `<button class="opt${dept === k ? ' sel' : ''}" data-d="${k}">${E(l)}</button>`).join('')}</div>
    <label class="f" for="rt">Short title</label><input id="rt" placeholder="e.g. Travel claims take over a month to reimburse">
    <label class="f" for="rx">What was asked or reported?</label><textarea id="rx" placeholder="Write it as it was received – who is affected, what happens today, what they want."></textarea>
    <label class="f" for="rb">Raised by (optional)</label><input id="rb" placeholder="e.g. Field staff, Pune branch (leave names out of complaints if they must stay confidential)">
    <div class="row" style="margin-top:10px"><span class="sp"></span><button class="btn ghost" id="rc">Cancel</button><button class="btn" id="rs">${can('process') ? 'Save &amp; analyse' : 'Submit request'}</button></div></div>`;
  $('#rk').querySelectorAll('[data-k]').forEach(b => b.onclick = () => { kind = b.dataset.k; $('#rk').querySelectorAll('.opt').forEach(x => x.classList.toggle('sel', x === b)); });
  $('#rd').querySelectorAll('[data-d]').forEach(b => b.onclick = () => { dept = b.dataset.d; $('#rd').querySelectorAll('.opt').forEach(x => x.classList.toggle('sel', x === b)); });
  $('#rt').focus(); $('#rc').onclick = () => $('#rform').innerHTML = '';
  $('#rs').onclick = async () => {
    const title = $('#rt').value.trim(), details = $('#rx').value.trim();
    if (title.length < 3) return toast('Add a short title'); if (details.length < 10) return toast('Describe what was asked or reported');
    $('#rs').disabled = true;
    try { const r = await rpc('gq_request_save', { p_k: S.k, p_data: { kind, dept, title, details, raised_by: $('#rb').value.trim() } }); toast(`Submitted – ${r.ref}. You can follow it here.`, 5000); location.hash = '#requests/' + r.id; if (can('process')) S.reqAuto = r.id; }
    catch (e) { toast(e.message, 5000); $('#rs').disabled = false; }
  };
}
/* ---- v5 helpers: answering open questions, previewing document changes line by line ---- */
const QA_LABEL = { yes: 'Yes, this is what we do', diff: 'We do it differently', partly: 'Partly in place', no: 'Not done yet' };
function qaCard(r, a, lock) {
  const qa = r.qa || {};
  return `<div class="card"><b>Open questions this can settle</b><p class="small mut">Answer them here in one click – only what you choose is recorded (nothing is guessed). Leave a question alone if it is not related.</p>
    ${a.open_questions.map(q => { const v = qa[q.qid] || {}; return `<div class="qa" data-q="${E(q.qid)}"><div><b>${E(q.point || q.qid)}</b></div><div class="small mut">${E(q.how || '')}</div>
      <div class="opts sm">${Object.entries(QA_LABEL).map(([k, l]) => `<button class="opt${v.s === k ? ' sel' : ''}" data-s="${k}"${lock ? ' disabled' : ''}>${E(l)}</button>`).join('')}${v.s ? `<button class="opt clr" data-s=""${lock ? ' disabled' : ''}>Clear</button>` : ''}</div>
      <textarea class="qah" placeholder="${v.s === 'diff' ? 'How is it done today?' : 'Note (optional)'}" style="display:${['diff', 'partly', 'no'].includes(v.s) ? 'block' : 'none'}"${lock ? ' disabled' : ''}>${E(v.how || (v.s === 'diff' ? q.how || '' : ''))}</textarea></div>`; }).join('')}</div>`;
}
function wireQa(r, id) {
  const pts = Object.fromEntries(((r.analysis || {}).open_questions || []).map(q => [q.qid, q]));
  $('#main').querySelectorAll('.qa').forEach(box => {
    const qid = box.dataset.q, ta = box.querySelector('.qah');
    const save = async (s, how) => { r.qa = r.qa || {}; if (s) r.qa[qid] = { s, how, point: (pts[qid] || {}).point || '' }; else delete r.qa[qid];
      try { await rpc('gq_request_save', { p_k: S.k, p_data: { id, qa: { [qid]: s ? r.qa[qid] : { s: '' } } } }); toast(s ? 'Answer kept – recorded when you apply' : 'Cleared'); } catch (e) { toast(e.message, 5000); } };
    box.querySelectorAll('[data-s]').forEach(b => b.onclick = async () => {
      const s = b.dataset.s; box.querySelectorAll('[data-s]').forEach(x => x.classList.toggle('sel', x === b && !!s));
      ta.style.display = ['diff', 'partly', 'no'].includes(s) ? 'block' : 'none';
      if (s === 'diff' && !ta.value) ta.value = (pts[qid] || {}).how || '';
      ta.placeholder = s === 'diff' ? 'How is it done today?' : 'Note (optional)';
      await save(s, ['diff', 'partly', 'no'].includes(s) ? ta.value.trim() : '');
      if (location.hash === '#requests/' + id && ($('#main').querySelector('.chgs') || !s)) vRequest(id);
    });
    if (ta) ta.onblur = () => { const cur = (r.qa || {})[qid]; if (cur && cur.how !== ta.value.trim()) save(cur.s, ta.value.trim()); };
  });
}
// word-level diff of one line: unchanged words plain, removed struck through, added highlighted
function wdiff(a, b) {
  const A = String(a).split(/(\s+)/), B = String(b).split(/(\s+)/);
  if (A.length * B.length > 90000) return `<del>${E(a)}</del> <ins>${E(b)}</ins>`;
  const L = Array.from({ length: A.length + 1 }, () => new Uint16Array(B.length + 1));
  for (let i = A.length - 1; i >= 0; i--) for (let j = B.length - 1; j >= 0; j--) L[i][j] = A[i] === B[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
  let i = 0, j = 0, out = '';
  while (i < A.length && j < B.length) {
    if (A[i] === B[j]) { out += E(A[i]); i++; j++; }
    else if (L[i + 1][j] >= L[i][j + 1]) { out += `<del>${E(A[i])}</del>`; i++; } else { out += `<ins>${E(B[j])}</ins>`; j++; }
  }
  while (i < A.length) out += `<del>${E(A[i++])}</del>`; while (j < B.length) out += `<ins>${E(B[j++])}</ins>`;
  const kept = L[0][0], words = Math.max(A.length, B.length);
  if (kept < words * 0.7) return `<del>${E(a)}</del><br><ins>${E(b)}</ins>`;   // mostly rewritten: before, then after
  return out.replace(/<\/del><del>/g, '').replace(/<\/ins><ins>/g, '');
}
const trimCells = t => String(t ?? '').replace(/(\s*\|\s*)+$/, '');
function diffList(diff, refused) {
  let lastH = '';
  let h = `<div class="dlist">${(diff || []).map(d => { const hh = d.h !== lastH ? `<div class="dh">${E(d.h)}</div>` : ''; lastH = d.h;
    const bf = trimCells(d.before), af = trimCells(d.after);
    return hh + `<div class="dl ${d.before === null ? 'add' : d.after === null ? 'rem' : 'mod'}">${d.before === null ? `<ins>${E(af)}</ins>` : d.after === null ? `<del>${E(bf)}</del>` : wdiff(bf, af)}</div>`; }).join('')}</div>`;
  if ((refused || []).length) h += `<details class="small mut"><summary>${refused.length} suggested edit(s) were blocked by the safety checks</summary><ul>${refused.map(x => `<li>${E(x)}</li>`).join('')}</ul></details>`;
  return h;
}
// a drafted single-document change: show it, then Apply or Discard
function previewBox(box, j, onApply, onDiscard) {
  const map = (j.diff || []).some(x => x.h === 'Process map');
  box.innerHTML = `<div class="chg"><div class="row"><b style="flex:1">Draft – nothing written yet</b><span class="tag">${j.diff.length} line${j.diff.length > 1 ? 's' : ''}</span>${map ? '<span class="tag ok">map updated</span>' : ''}</div>
    <div class="small mut">${E(j.summary || '')}</div>${j.warn ? `<div class="res bad small">${E(j.warn)}</div>` : ''}${diffList(j.diff, j.refused)}
    <div class="row" style="margin-top:8px"><span class="sp"></span><button class="btn ghost" data-pv="no">Discard</button><button class="btn" data-pv="ok">Apply</button></div></div>`;
  box.querySelector('[data-pv="no"]').onclick = () => { box.innerHTML = ''; onDiscard && onDiscard(); };
  box.querySelector('[data-pv="ok"]').onclick = async ev => { ev.target.disabled = true; try { await onApply(); } catch (e) { toast(e.message, 6000); ev.target.disabled = false; } };
}
const chgFailed = o => [...(o.doc_changes || []), ...(o.new_docs || [])].some(x => x.state === 'failed' || x.state === 'pending');
function chgCards(r, o) {
  const items = [...(o.doc_changes || []), ...(o.new_docs || [])];
  if (items.length && !items.some(x => x.state)) return `<h3>Changes that were requested</h3><ul class="small">${(o.doc_changes || []).map(c => `<li><a href="#documents/${E(c.doc)}" class="ref rd" data-doc="${E(c.doc)}">${E(c.doc)}</a> – ${E(c.instruction)}</li>`).join('')}${(o.new_docs || []).map(n => `<li>New document: ${E(n.title)}</li>`).join('')}</ul><p class="small mut">Drafted before line-by-line previews existed – see “Applied” below for what was actually written.</p>`;
  const skip = new Set(r.skip || []), lock = !['Ready to apply'].includes(r.status);
  const chg = (o.doc_changes || []).map(c => {
    const key = 'chg:' + c.doc, on = !skip.has(key) && c.state === 'ok';
    const head = `<div class="row"><label class="inc">${c.state === 'ok' ? `<input type="checkbox" data-skip="${E(key)}"${on ? ' checked' : ''}${lock ? ' disabled' : ''}>` : ''}<a href="#documents/${E(c.doc)}" class="ref rd" data-doc="${E(c.doc)}">${E(c.doc)}</a> <span>${E(c.title || docTitle(c.doc))}</span></label><span class="sp"></span>${c.state === 'ok' ? `<span class="tag">${c.diff.length} line${c.diff.length > 1 ? 's' : ''}</span>` : c.state === 'none' ? '<span class="tag">no change needed</span>' : c.state === 'failed' ? '<span class="tag bad">not drafted</span>' : '<span class="tag">waiting</span>'}</div>`;
    let body = `<div class="small mut">${E(c.summary || c.instruction)}</div>`;
    if (c.warn) body += `<div class="res bad small">${E(c.warn)}</div>`;
    if (c.state === 'failed') body += `<div class="res bad small">${E(c.error || 'Could not draft')}</div>`;
    if (c.state === 'ok') body += diffList(c.diff, c.refused);
    return `<div class="chg${on ? '' : ' off'}">${head}${body}</div>`;
  }).join('');
  const nd = (o.new_docs || []).map((n, i) => {
    const key = 'new:' + n.title, on = !skip.has(key) && n.state === 'ok';
    return `<div class="chg${on ? '' : ' off'}"><div class="row"><label class="inc">${n.state === 'ok' ? `<input type="checkbox" data-skip="${E(key)}"${on ? ' checked' : ''}${lock ? ' disabled' : ''}>` : ''}<b>New: ${E(n.title)}</b></label><span class="sp"></span><span class="tag">${E(n.prefix)} · ${E(n.layer || '')}</span>${n.state === 'failed' ? '<span class="tag bad">not drafted</span>' : ''}</div>
      <div class="small mut">${E(n.purpose || '')} Owner: ${E(n.owner || '')}. The ID is given when it is created.</div>${n.state === 'failed' ? `<div class="res bad small">${E(n.error || '')}</div>` : ''}
      ${n.state === 'ok' ? `<details><summary class="small">Read the draft (${(n.sections || []).length} sections)</summary><div class="doc compact">${(n.sections || []).map(sc => `<h3>${E(sc.h)}</h3>${(sc.blocks || []).map(b => b.p ? `<p>${E(b.p)}</p>` : b.note ? `<div class="note">${E(b.note)}</div>` : b.h2 ? `<h4>${E(b.h2)}</h4>` : b.b ? `<ul>${b.b.map(x => `<li>${E(x)}</li>`).join('')}</ul>` : b.n ? `<ol>${b.n.map(x => `<li>${E(x)}</li>`).join('')}</ol>` : b.t ? `<table class="t"><tr>${(b.t.cols || []).map(x => `<th>${E(x)}</th>`).join('')}</tr>${(b.t.rows || []).map(rw => `<tr>${rw.map(x => `<td>${E(x)}</td>`).join('')}</tr>`).join('')}</table>` : '').join('')}`).join('')}</div></details>` : ''}</div>`;
  }).join('');
  if (!chg && !nd) return '';
  return `<h3>Document changes – exactly what will be written</h3><p class="small mut">Only the lines shown change; everything else stays word for word. <del>Struck through</del> is removed, <ins>highlighted</ins> is added. Untick a document to leave it out.</p><div class="chgs">${chg}${nd}</div>`;
}
function wireChg(r, id) {
  $('#main').querySelectorAll('[data-skip]').forEach(c => c.onchange = async () => {
    const sk = new Set(r.skip || []); c.checked ? sk.delete(c.dataset.skip) : sk.add(c.dataset.skip); r.skip = [...sk];
    c.closest('.chg').classList.toggle('off', !c.checked);
    try { await rpc('gq_request_save', { p_k: S.k, p_data: { id, skip: r.skip } }); } catch (e) { toast(e.message, 5000); }
  });
}
const docLinks = ids => (ids || []).map(id => `<a href="#documents/${E(id)}">${E(id)}</a>`).join(', ');
/* Supporting documents on a request (private storage; downloads are short-lived links) */
function filesCard(r) {
  const F = r.files || [], kb = n => n > 1048576 ? (n / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(n / 1024)) + ' KB';
  return `<div class="card noprint" id="rfiles"><b>Supporting documents</b>${F.length ? F.map(f => `<div class="part"><span style="flex:1">📎 <a href="#" data-fget="${E(f.path)}">${E(f.name)}</a> <span class="small mut">${kb(f.size)} · ${E(f.by || '')} · ${when(f.at)}</span></span></div>`).join('') : '<p class="small mut">No files yet.</p>'}
    ${['Done', 'Closed'].includes(r.status) ? '' : `<div class="row" style="margin-top:8px"><label class="btn ghost sm" style="cursor:pointer">+ Attach a file<input type="file" id="rfin" hidden accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.csv,.txt,image/*"></label><span class="small mut">PDF, Word, Excel, PowerPoint, image or CSV · up to 8 MB</span></div><div id="rfout"></div>`}</div>`;
}
function wireFiles(r) {
  const box = $('#rfiles'); if (!box) return;
  box.querySelectorAll('[data-fget]').forEach(a => a.onclick = async e => { e.preventDefault(); try { const j = await fn({ action: 'file_get', id: r.id, path: a.dataset.fget }); window.open(j.url, '_blank', 'noopener'); } catch (x) { toast(x.message, 5000); } });
  const inp = $('#rfin'); if (!inp) return;
  inp.onchange = async () => { const f = inp.files[0]; if (!f) return; if (f.size > 8 * 1048576) return toast('Files can be up to 8 MB – paste a Drive link instead', 6000);
    $('#rfout').innerHTML = `<div class="res wait"><span class="spin"></span>Uploading ${E(f.name)}…</div>`;
    try { const data = await new Promise((ok, no) => { const fr = new FileReader(); fr.onload = () => ok(String(fr.result).split(',')[1]); fr.onerror = no; fr.readAsDataURL(f); });
      const type = f.type || ({ csv: 'text/csv', txt: 'text/plain', pdf: 'application/pdf' })[f.name.split('.').pop().toLowerCase()] || '';
      const j = await fn({ action: 'file_put', id: r.id, name: f.name, type, data }); r.files = j.files; box.outerHTML = filesCard(r); wireFiles(r); toast('✓ File attached');
    } catch (x) { $('#rfout').innerHTML = `<div class="res bad">${E(x.message)} Nothing else was lost.</div>`; } };
}
const REQ_PLAIN = s => ({ New: 'Submitted – waiting for management review', Analysing: 'Being reviewed', 'Ready to decide': 'Being reviewed', Building: 'Being drafted', 'Ready to apply': 'Draft ready for approval', Applying: 'Being applied', Done: 'Completed', Closed: 'Closed' }[s] || s);
// a request started from comments shows the exact lines they were made on
function commentsCard(r) {
  const L = r.comments || []; if (r.src !== 'comment' || !L.length) return '';
  const href = String(r.src_ref || '').startsWith('I-') ? `#sign/print/${E(r.src_ref)}` : `#documents/${E(r.src_ref)}`;
  return `<div class="card"><b>From comments on <a href="${href}">${E(r.src_ref)}</a></b><ol class="small" style="margin:6px 0 0 18px">${L.map(c => `<li>${c.a && c.a.h ? `<span class="mut">${E(c.a.h)}</span> ` : ''}${c.a && c.a.q ? '“' + E(c.a.q.slice(0, 200)) + '” – ' : ''}<b>${E(c.body)}</b> <span class="mut">(${E(c.by || '')})</span></li>`).join('')}</ol></div>`;
}
function vRequestHod(r) {
  const a = r.analysis || {};
  $('#main').innerHTML = `<div class="row noprint"><a href="#requests" class="btn ghost sm">← All requests</a></div>
    <h1>${E(r.ref)} · ${E(r.title)}</h1><p class="small mut">${E(r.kind)} · ${E(deptName(r.dept))} · raised by ${E(r.by_name || '')} · ${when(r.at)}</p>
    <div class="card"><div class="row"><b style="flex:1">Status</b><span class="tag ${['Done', 'Closed'].includes(r.status) ? 'ok' : 'warn'}">${E(REQ_PLAIN(r.status))}</span></div>
      ${r.error && /waiting for AI/i.test(r.error) ? '<p class="small mut">Saved – waiting in the processing queue. It continues automatically.</p>' : ''}
      ${a.summary ? `<h3>Management's analysis</h3><p>${E(a.summary)}</p>` : ''}${r.comment ? `<h3>Comment</h3><p>${E(r.comment)}</p>` : ''}</div>
    ${commentsCard(r)}<div class="card"><b>What you submitted</b><p style="white-space:pre-wrap">${E(r.details)}</p></div>${filesCard(r)}
    ${['Done', 'Closed'].includes(r.status) ? '' : `<div class="card noprint"><b>Add information</b><p class="small mut">Add a detail, a correction or the answer to a question from management. It is added to the request with your name and the time.</p>
      <textarea id="rai" placeholder="Type the additional information"></textarea><div class="row" style="margin-top:8px"><span class="sp"></span><button class="btn" id="raib">Add to request</button></div></div>`}`;
  wireFiles(r);
  const b = $('#raib'); if (b) b.onclick = async () => { const t = $('#rai').value.trim(); if (t.length < 3) return toast('Type the information first'); b.disabled = true;
    try { await rpc('gq_request_save', { p_k: S.k, p_data: { id: r.id, add_info: t } }); toast('Added to the request'); vRequest(r.id); } catch (e) { toast(e.message, 5000); b.disabled = false; } };
}
async function vRequest(id) {
  if (!canReq()) return vQuestions();
  let r; try { r = await rpc('gq_request', { p_k: S.k, p_id: id }); } catch (e) { $('#main').innerHTML = `<div class="card empty">${E(e.message)}</div>`; return; }
  if (!r) { $('#main').innerHTML = '<div class="card empty">Request not found.</div>'; return; }
  if (!can('process')) return vRequestHod(r);
  const st = stepOf(r.status), a = r.analysis || {}, o = r.outputs || {}, ap = r.applied || {};
  const active = ['Analysing', 'Building', 'Applying'].includes(r.status);
  const stale = active && (!r.job_at || Date.now() - new Date(r.job_at).getTime() > 180000);
  const busy = active && !stale ? (r.progress || { pct: 2, to: 30, label: 'Starting…', eta_s: 10, at: r.updated_at }) : null;
  const sel = new Set(r.selected || []);
  let h = `<div class="row noprint"><a href="#requests" class="btn ghost sm">← All requests</a><span class="sp"></span>${['New', 'Ready to decide', 'Ready to apply', 'Closed'].includes(r.status) && (r.analysis || r.error || r.status !== 'New') ? '<button class="btn ghost sm" id="rre" title="Analyse this request again from its text – choices, answers and drafts are cleared">↻ Re-analyse</button>' : ''}${r.status !== 'Closed' && r.status !== 'Done' ? '<button class="btn link" id="rclose">Close without action</button>' : ''}</div>
    <h1>${E(r.ref)} · ${E(r.title)}</h1><p class="small mut">${E(r.kind)} · ${E(deptName(r.dept))}${r.raised_by ? ' · raised by ' + E(r.raised_by) : ''} · logged by ${E(r.by_name || '')}, ${when(r.at)}</p>
    ${r.src === 'logger' || r.restricted ? `<div class="note row" style="gap:10px;align-items:center"><span style="flex:1">${r.src === 'logger' ? `From the <b>Issue &amp; Risk Logger</b>, case <b>${E(r.src_ref || '')}</b>. The case itself (owner, reminders, reply to the reporter) stays in the register; this request is for the policy and process side only. ` : ''}${r.restricted ? '<b>Confidential</b> – only administrators can see it.' : 'Visible to the HR and Administration offices.'}</span>${can('confidential') ? `<button class="btn ghost sm" id="rconf">${r.restricted ? 'Open to its department head' : 'Make confidential'}</button>` : ''}</div>` : ''}
    <div class="steps">${STEPS.map((x, i) => `<div class="st${i < st ? ' done' : i === st ? ' on' : ''}"><i>${i < st ? '✓' : i + 1}</i><span>${x}</span></div>`).join('')}</div>
    @@PROG@@<details class="card recv"${st === 0 && !busy ? ' open' : ''}><summary><b>Received</b> <span class="mut small">${E(r.details.slice(0, 140))}${r.details.length > 140 ? '…' : ''}</span></summary><p style="white-space:pre-wrap;margin:8px 0 0">${E(r.details)}</p></details>`;
  if (r.error) h += `<div class="res bad">${E(r.error)}</div>`;
  h += commentsCard(r);
  let ph = '';
  if (busy) ph += `<div class="card prog"><div class="row"><b style="flex:1" id="plab">${E(busy.label)}</b><span class="mut small" id="ptime"></span></div><div class="pbar"><i id="pfill" style="width:${busy.pct}%"></i></div>
    <div class="small mut">It keeps running if you close this page. ${r.status === 'Analysing' ? 'Usually 20–40 seconds.' : r.status === 'Building' ? 'About 30 seconds for the materials, then about 20 seconds per document.' : 'About 30–60 seconds per document.'}</div></div>`;
  if (stale) ph += `<div class="res bad">This step stopped before finishing (the AI service was slow or busy). Nothing is lost – Resume carries on from where it stopped.</div><div class="row"><span class="sp"></span><button class="btn" id="rresume">Resume</button></div>`;
  h = h.replace('@@PROG@@', ph);
  if (r.status === 'New' && !busy) h += `<div class="row"><span class="sp"></span><button class="btn" id="ran">Analyse now</button></div>`;
  if (a.summary) {
    h += `<div class="card"><div class="row"><b style="flex:1">Analysis</b>${a.urgency ? `<span class="tag ${a.urgency === 'High' ? 'bad' : ''}">${E(a.urgency)} urgency</span>` : ''}${a.category ? `<span class="tag">${E(a.category)}</span>` : ''}</div>
      <p>${E(a.summary)}</p>
      ${(a.statutory || []).filter(Boolean).length ? `<div class="note"><b>Law and statutory routes:</b> ${E(a.statutory.join('; '))}</div>` : ''}
      ${(a.current_position || []).length ? `<h3>What the documents say today</h3><ul>${a.current_position.map(c => `<li><a href="#documents/${E(c.doc)}">${E(c.doc)}</a> ${E((a.doc_titles || {})[c.doc] || '')} – ${E(c.says)}</li>`).join('')}</ul>` : ''}
      ${(a.gaps || []).length ? `<h3>Gaps found</h3><ul>${a.gaps.map(g => `<li>${E(g)}</li>`).join('')}</ul>` : ''}
      ${(a.related || []).length ? `<h3>Earlier requests on the same subject</h3><ul>${a.related.map(x => `<li><b>${E(x.ref)}</b> – ${E(x.relation || '')}: ${E(x.note || '')}</li>`).join('')}</ul><p class="small mut">Their changes are already in the documents; this request is drafted on top of them and replaces them only where it says something different.</p>` : ''}</div>`;
    if ((a.open_questions || []).length) h += qaCard(r, a, st === 4 || r.status === 'Applying');
    const lock = st >= 3 && r.status !== 'Ready to apply' || r.status === 'Applying' || st === 4;
    h += `<div class="card"><b>What to do – choose one or more</b>${a.recommendation ? `<p class="small mut">Suggested: ${E(a.recommendation)}</p>` : ''}
      <div class="optcards">${(a.options || []).map(x => `<label class="oc${sel.has(x.id) ? ' sel' : ''}"><input type="checkbox" data-o="${E(x.id)}"${sel.has(x.id) ? ' checked' : ''}${lock ? ' disabled' : ''}>
        <div><div class="row"><b style="flex:1">${E(x.title)}</b>${x.recommended ? '<span class="tag ok">suggested</span>' : ''}<span class="tag">${E(OPT_LABEL[x.type] || x.type)}</span><span class="tag">${E(x.effort || '')} effort</span></div>
        <div class="small">${E(x.what)}</div><div class="small mut">${E(x.why || '')}${(x.docs || []).length ? ' · ' + docLinks(x.docs) : ''}</div></div></label>`).join('')}</div>
      <label class="f" for="rcm">Your comments and instructions (they are followed when drafting)</label><textarea id="rcm"${lock ? ' disabled' : ''} placeholder="e.g. Keep mileage proof. Pay every Friday. Issue in the name of the Finance Head.">${E(r.comment || '')}</textarea>
      ${lock ? '' : `<div class="row" style="margin-top:10px"><span class="sp"></span><button class="btn" id="rbuild">${o.summary ? 'Redraft the materials' : 'Create the materials'}</button></div>`}</div>`;
  }
  if (o.summary) {
    const mail = m => `mailto:?subject=${encodeURIComponent(m.subject || '')}&body=${encodeURIComponent(m.body || '')}`;
    h += `<div class="card"><b>Materials</b><p>${E(o.summary)}</p>
      ${(o.circulars || []).map((c, i) => `<div class="circ"><div class="row"><b style="flex:1">Circular – ${E(c.title)}</b><button class="btn ghost sm" data-cprint="${i}">Print / PDF</button><button class="btn ghost sm" data-ccopy="${i}">Copy</button></div>
        <div class="small mut">To: ${E(c.to)} · From: ${E(c.from_role)} · ${E(c.effective || '')}</div><p><b>Subject: ${E(c.subject)}</b></p>${(c.body || []).map(p => `<p>${E(p)}</p>`).join('')}<div class="note">Draft – issue only after approval by the authorised role (GOV-002).</div></div>`).join('')}
      ${(o.emails || []).map((m, i) => `<div class="circ"><div class="row"><b style="flex:1">Email – ${E(m.subject)}</b><a class="btn ghost sm" href="${E(mail(m))}">Open in email</a><button class="btn ghost sm" data-ecopy="${i}">Copy</button></div>
        <div class="small mut">To: ${E(m.to)}${m.cc ? ' · Cc: ' + E(m.cc) : ''}</div><p style="white-space:pre-wrap">${E(m.body)}</p></div>`).join('')}
      ${chgCards(r, o)}
      ${Object.keys(r.qa || {}).length ? `<h3>Answers that will be recorded</h3><ul>${Object.entries(r.qa).map(([q, v]) => `<li>${E(v.point || q)} → <b>${E(QA_LABEL[v.s] || v.s)}</b>${v.how ? ': ' + E(v.how) : ''}</li>`).join('')}</ul>` : ''}
      ${o.project ? `<h3>Project for management</h3><p><b>${E(o.project.title || '')}</b> – ${E(o.project.objective || o.project.problem || '')}</p>` : ''}
      ${o.reply && o.reply.body ? `<div class="circ"><div class="row"><b style="flex:1">Reply to the person who raised it</b><a class="btn ghost sm" href="${E(mail(o.reply))}">Open in email</a><button class="btn ghost sm" id="rrcopy">Copy</button></div><p style="white-space:pre-wrap">${E(o.reply.body)}</p></div>` : ''}
      ${r.status === 'Ready to apply' || r.status === 'Applying' ? `<div class="row" style="margin-top:12px"><span class="small mut" style="flex:1">Apply writes exactly the ticked changes shown above (every earlier version is kept), records your answers${o.project ? ' and adds the project to Changes' : ''}. Nothing is re-written by the AI at this point.</span>${chgFailed(o) ? '<button class="btn ghost" id="rretry">Try the failed items again</button>' : ''}<button class="btn" id="rapply">${r.status === 'Applying' ? 'Continue applying' : 'Apply the ticked changes'}</button></div>` : ''}</div>`;
  }
  if (r.status === 'Done') {
    h += `<div class="card"><b>Applied ✓</b><ul>${(ap.docs || []).map(d => `<li><a href="#documents/${E(d.id)}">${E(d.id)}</a> now v1.${d.v - 1}${d.lines ? ` (${d.lines} line${d.lines > 1 ? 's' : ''})` : ''}: ${E(d.summary)}</li>`).join('')}
      ${(ap.new_docs || []).map(d => `<li>New: <a href="#documents/${E(d.id)}">${E(d.id)}</a> ${E(d.title)}</li>`).join('')}
      ${(ap.answers || []).length ? `<li>${ap.answers.length} open question(s) answered</li>` : ''}${ap.project ? '<li>Project added – <a href="#changes">see Changes</a></li>' : ''}</ul>
      ${(ap.errors || []).length && !ap.correction ? `<div class="res bad">Not done: ${E(ap.errors.join(' · '))}</div>` : ''}
      ${ap.correction ? `<div class="note"><b>Corrected ${E(ap.correction.at || '')}:</b> ${E(ap.correction.text)}${(ap.correction.docs || []).length ? ' ' + ap.correction.docs.map(d => `<a href="#documents/${E(d.id)}" class="ref rd" data-doc="${E(d.id)}">${E(d.id)}</a> v1.${d.v - 1}${d.note ? ' (' + E(d.note) + ')' : ''}`).join(', ') : ''}</div>` : ''}<p class="small mut">The web books show this now; the PDF and Word editions pick it up at the next daily update. Issue the circular and emails once approved.</p></div>`;
  }
  $('#main').innerHTML = h; $('#main').insertAdjacentHTML('beforeend', filesCard(r)); wireFiles(r);
  const save = async () => { const selected = [...$('#main').querySelectorAll('[data-o]:checked')].map(x => x.dataset.o); const comment = ($('#rcm') || {}).value || ''; return rpc('gq_request_save', { p_k: S.k, p_data: { id, selected, comment } }); };
  $('#main').querySelectorAll('[data-o]').forEach(c => c.onchange = () => { c.closest('.oc').classList.toggle('sel', c.checked); save().catch(() => {}); });
  const cm = $('#rcm'); if (cm && !cm.disabled) cm.onblur = () => save().catch(() => {});
  const run = async (action, label, extra) => {
    $('#main').querySelectorAll('button').forEach(b => b.disabled = true);
    toast(label, 4000);
    try { const j = await fn({ action, id, ...(extra || {}) }); if (j.busy) toast('Already running – showing progress'); }
    catch (e) { toast(e.message, 6000); }
    if (action === 'req_apply') { S.docCache = {}; try { const b = await rpc('gq_boot', { p_k: S.k }); S.docs = b.docs || S.docs; S.dmap = Object.fromEntries(S.docs.map(d => [d.id, d])); S.ans = b.answers || S.ans; S.projects = b.projects || S.projects; } catch (e) {} }
    if (location.hash === '#requests/' + id) vRequest(id);
  };
  const b1 = $('#ran'); if (b1) b1.onclick = () => run('req_analyse', 'Analysing…');
  const bre = $('#rre'); if (bre) bre.onclick = () => { if (bre.dataset.sure !== '1') { bre.dataset.sure = '1'; bre.textContent = 'Press again – choices and drafts will be cleared'; return; } run('req_analyse', 'Re-analysing…', { fresh: true }); };
  const br = $('#rresume'); if (br) br.onclick = () => run({ Analysing: 'req_analyse', Building: 'req_build', Applying: 'req_apply' }[r.status], 'Resuming…');
  const b2 = $('#rbuild'); if (b2) b2.onclick = async () => { await save(); if (!$('#main').querySelectorAll('[data-o]:checked').length) return toast('Choose at least one option'); run('req_build', 'Drafting the materials…'); };
  wireQa(r, id); wireChg(r, id);
  const b4 = $('#rretry'); if (b4) b4.onclick = () => run('req_build', 'Drafting the failed items again…', { retry: true });
  const b3 = $('#rapply'); if (b3) b3.onclick = () => { if (b3.dataset.sure !== '1') { b3.dataset.sure = '1'; b3.textContent = 'Press again to apply'; return; } run('req_apply', 'Applying…'); };
  const bc = $('#rclose'); if (bc) bc.onclick = async () => { if (bc.dataset.sure !== '1') { bc.dataset.sure = '1'; bc.textContent = 'Press again to close'; return; } await rpc('gq_request_save', { p_k: S.k, p_data: { id, status: 'Closed' } }); vRequest(id); };
  const copy = async t => { try { await navigator.clipboard.writeText(t); toast('Copied'); } catch (e) { toast('Copy is blocked here'); } };
  const ctext = c => `${c.title}\n\nTo: ${c.to}\nFrom: ${c.from_role}\nDate: ${o.date || ''}\nSubject: ${c.subject}\n\n${(c.body || []).join('\n\n')}\n\nEffective: ${c.effective || 'From the date of issue'}\n\n${c.from_role}\nCrux Risk Management Pvt. Ltd.`;
  $('#main').querySelectorAll('[data-ccopy]').forEach(b => b.onclick = () => copy(ctext(o.circulars[+b.dataset.ccopy])));
  $('#main').querySelectorAll('[data-ecopy]').forEach(b => b.onclick = () => { const m = o.emails[+b.dataset.ecopy]; copy(`To: ${m.to}\n${m.cc ? 'Cc: ' + m.cc + '\n' : ''}Subject: ${m.subject}\n\n${m.body}`); });
  const rc = $('#rrcopy'); if (rc) rc.onclick = () => copy(`Subject: ${o.reply.subject}\n\n${o.reply.body}`);
  $('#main').querySelectorAll('[data-cprint]').forEach(b => b.onclick = () => {
    const c = o.circulars[+b.dataset.cprint], w = window.open('', '_blank'); if (!w) return toast('Allow pop-ups to print');
    w.document.write(`<!doctype html><title>${E(c.title)}</title><style>body{font:15px/1.55 Georgia,serif;max-width:720px;margin:40px auto;color:#14213d}h1{font:700 20px Arial;margin:0}.lh{border-bottom:3px solid #1f3b73;padding-bottom:10px;margin-bottom:22px}.mut{color:#5b6478;font:13px Arial}.dr{border:1px dashed #b26a00;color:#7a4a00;padding:6px 10px;font:12px Arial;margin-bottom:18px}</style>
      <div class="lh"><img src="${location.href.replace(/[#?].*$/, '').replace(/[^/]*$/, '')}logo.png" style="height:46px"><h1 style="margin-top:6px">CRUX Risk Management Private Limited</h1><div class="mut">CIN U74999MH2015PTC271164 · Regd. office: 301, Surya Sadan, Ram Maruti Road, Naupada, Thane (W) 400602 · cruxindia.co.in</div><div class="mut">Office circular · ${E(r.ref)} · ${E(o.date || '')}</div></div><div class="dr">DRAFT – to be issued only after approval by the authorised role under GOV-002</div>
      <p><b>To:</b> ${E(c.to)}<br><b>From:</b> ${E(c.from_role)}<br><b>Subject:</b> ${E(c.subject)}</p>${(c.body || []).map(p => `<p>${E(p)}</p>`).join('')}<p><b>Effective:</b> ${E(c.effective || 'From the date of issue')}</p><p style="margin-top:40px">${E(c.from_role)}<br>Crux Risk Management Pvt. Ltd.</p>`);
    w.document.close(); setTimeout(() => w.print(), 300);
  });
  const rcf = $('#rconf'); if (rcf) rcf.onclick = async () => { rcf.disabled = true; try { await rpc('gq_request_save', { p_k: S.k, p_data: { id, restricted: !r.restricted } }); toast(r.restricted ? 'Now visible to the HR and Administration offices' : 'Now confidential'); vRequest(id); } catch (e) { toast(e.message, 5000); rcf.disabled = false; } };
  S.autoTried = S.autoTried || {};
  const autoLog = r.src === 'logger' && r.status === 'New' && !r.error && !r.analysis && !S.autoTried[id];   // register cases analyse themselves the first time they are opened
  if ((S.reqAuto === id || autoLog) && r.status === 'New') { S.reqAuto = null; S.autoTried[id] = 1; b1 && b1.click(); }
  clearInterval(S.reqTick); clearTimeout(S.reqWatch);
  if (busy) {
    // smooth bar: moves from this step's start towards its end over the usual time, never past 95% of the step
    const t0 = new Date(busy.at || r.updated_at).getTime(), a0 = new Date(r.updated_at).getTime();
    const tick = () => { const el = $('#pfill'); if (!el) return clearInterval(S.reqTick);
      const sec = Math.max(0, (Date.now() - t0) / 1000), span = (busy.to ?? 95) - busy.pct, f = 1 - Math.exp(-sec / Math.max(5, busy.eta_s || 30));
      el.style.width = Math.min(99, busy.pct + span * 0.95 * f).toFixed(1) + '%'; $('#ptime').textContent = Math.round((Date.now() - a0) / 1000 + 0) + ' s'; };
    tick(); S.reqTick = setInterval(tick, 500);
    S.reqWatch = setTimeout(() => { if (location.hash === '#requests/' + id) vRequest(id); }, 3000);
  }
}

window.addEventListener('DOMContentLoaded', boot);

/* ---------------- My submissions: everything a person sent for AI processing, in plain words ---------------- */
const JOB_L = { queued: ['Waiting in queue', 'warn'], processing: ['Processing', 'warn'], retry: ['Processing interrupted – saved safely', 'warn'], done: ['Completed', 'ok'], failed: ['Action required', 'bad'] };
const JOB_K = { answer: 'Answer written into documents', change: 'Document change draft', request: 'Request step' };
const jobRef = j => { if (j.kind !== 'answer') return j.kind === 'request' ? 'request ' + j.ref : j.ref; const q = (S.qs || []).find(x => x.id === j.ref); return q ? (q.text.length > 80 ? q.text.slice(0, 78) + '…' : q.text) : 'an answer'; };
async function jobsWatch(now) {
  clearTimeout(S.jobsT);
  try {
    const L = await rpc('gq_jobs_mine', { p_k: S.k });
    const open = L.filter(j => j.status !== 'done' && j.status !== 'failed').length;
    const prev = S.jobsPrev || {};
    for (const j of L) if (prev[j.id] && prev[j.id] !== 'done' && j.status === 'done') toast(`✓ Completed: ${JOB_K[j.kind] || j.kind} (${jobRef(j)})`, 6000);
    S.jobsPrev = Object.fromEntries(L.map(j => [j.id, j.status])); S.jobs = L;
    if (S.jobsOpen !== open) { S.jobsOpen = open; const t = $('#minetab'); if (t) t.innerHTML = mineInner(open); const mb = $('#menubadge'); if (mb) { mb.hidden = !open; mb.textContent = open || ''; } }
    if (S.view === 'mine') vMine(true);
    if (open || now) S.jobsT = setTimeout(jobsWatch, open ? 20000 : 60000);   // checks the queue only while something is pending – never calls the AI
  } catch (e) { S.jobsT = setTimeout(jobsWatch, 60000); }
}
function vMine(quiet) {
  const L = S.jobs || [];
  if (!quiet) jobsWatch();
  // answers are shown by their question, never by the internal question code
  const qText = id => { const q = (S.qs || []).find(x => x.id === id); return q ? (q.text.length > 90 ? q.text.slice(0, 88) + '…' : q.text) : 'your answer'; };
  const link = j => j.kind === 'answer' ? `<a href="#questions" title="${E(qText(j.ref))}">${E(qText(j.ref))}</a>` : j.kind === 'change' ? `<a href="#documents/${E(j.ref)}">${E(j.ref)}</a>` : `<a href="#requests/${E(j.ref)}">request ${E(j.ref)}</a>`;
  $('#main').innerHTML = `<h1>My submissions</h1><p class="mut">Work you sent for AI processing. Everything here is already <b>saved</b>. If the AI service is busy, items wait in the queue and continue automatically – you never need to submit them again.</p>
    <div class="card list" style="padding:6px 14px">${L.map(j => `<div class="it" style="flex-wrap:wrap;gap:6px"><span style="flex:1;min-width:220px"><b>${E(JOB_K[j.kind] || j.kind)}</b> · ${link(j)}<br><span class="small mut">Saved ${when(j.at)}${j.done_at ? ' · finished ' + when(j.done_at) : ''} · ${E(j.note || '')}</span></span>
      <span class="tag ${JOB_L[j.status][1]}">${JOB_L[j.status][0]}</span>${j.kind === 'change' && j.status === 'done' && j.result && j.result.plan ? `<button class="btn sm" data-open="${j.id}">Review the draft</button>` : ''}</div>`).join('') || '<div class="empty mut">Nothing yet. Answers that update documents and drafted document changes appear here.</div>'}</div><div id="minebox"></div>`;
  $('#main').querySelectorAll('[data-open]').forEach(b => b.onclick = () => { const j = L.find(x => x.id === +b.dataset.open);
    previewBox($('#minebox'), j.result, async () => { const k = await fn({ action: 'change_apply', plan: j.result.plan }); delete S.docCache[j.ref]; toast('Applied – ' + k.summary, 5000); location.hash = '#documents/' + j.ref; }, () => $('#minebox').innerHTML = '');
    $('#minebox').scrollIntoView({ behavior: 'smooth' }); });
}

/* ---------------- Progress: the management dashboard (Shantanu, Arun, Virendra, Manish) ---------------- */
const PST = { done: ['Completed', 'ok'], over: ['Overdue', 'bad'], wait: ['Waiting for processing', 'warn'], prog: ['In progress', 'warn'], none: ['Not started', ''] };
const dayDiff = (a, b) => Math.round((new Date(a + 'T00:00:00') - new Date(b + 'T00:00:00')) / 86400000);
async function vProgress() {
  if (!can('dashboard')) { location.hash = '#questions'; return; }
  $('#main').innerHTML = '<div class="loading">Loading…</div>';
  let P, J; try { [P, J] = await Promise.all([rpc('gq_progress', { p_k: S.k }), rpc('gq_jobs_admin', { p_k: S.k })]); } catch (e) { $('#main').innerHTML = `<div class="card empty">${E(e.message)}</div>`; return; }
  S.prog = P; S.progJ = J; drawProgress();
}
function deptStatus(d, today) {
  const tot = d.q_total + d.d_total, done = d.q_done + d.d_done;
  if (tot && done >= tot) return 'done';
  if (d.deadline && today > d.deadline) return 'over';
  if (d.jobs_wait) return 'wait';
  return done ? 'prog' : 'none';
}
function drawProgress() {
  document.body.classList.add('wide');   // the two tables need the room
  const P = S.prog, J = S.progJ, f = S.pf || (S.pf = { dept: '', person: '', status: '', due: '' }), today = P.today;
  const pct = (a, n) => n ? Math.round(a / n * 100) : 0;
  const bar = p => `<div class="pbar" style="height:8px;margin-top:4px" aria-label="${p}% complete"><i style="width:${p}%"></i></div>`;
  const D = P.depts.map(d => ({ ...d, tot: d.q_total + d.d_total, done: d.q_done + d.d_done, st: deptStatus(d, today) }));
  const tot = D.reduce((x, d) => x + d.tot, 0), done = D.reduce((x, d) => x + d.done, 0);
  const due = d => !f.due || (f.due === 'week' ? dayDiff(d.deadline, today) <= 7 : f.due === 'over' ? d.st === 'over' : true);
  const Df = D.filter(d => (!f.dept || d.key === f.dept) && (!f.status || d.st === f.status) && (!f.person || d.hods.includes(f.person)) && due(d));
  const people = P.people.filter(p => (!f.person || p.name === f.person) && (!f.dept || p.depts.includes(f.dept)));
  const pplRow = p => { const ds = D.filter(d => p.depts.includes(d.key)); const t = ds.reduce((x, d) => x + d.tot, 0), dn = ds.reduce((x, d) => x + d.done, 0), dl = ds.map(d => d.deadline).sort()[0];
    const st = ds.length && ds.every(d => d.st === 'done') ? 'done' : ds.some(d => d.st === 'over') ? 'over' : p.jobs_wait ? 'wait' : (p.q_done + p.d_done) ? 'prog' : 'none';
    const qa = p.q_all ?? p.q_done, da = p.d_all ?? p.d_done;
    return `<tr><td><b>${E(p.name)}</b><br><span class="small mut">${E(p.role === 'mgmt' || p.role === 'owner' ? 'Management' : 'HOD')}</span></td><td class="small" data-l="Departments">${ds.map(d => E(d.label)).join('<br>') || '–'}</td>
      <td style="min-width:120px" data-l="Progress">${pct(dn, t)}%${bar(pct(dn, t))}</td>
      <td data-l="Answered"><b>${qa}</b>${qa !== p.q_done ? `<br><span class="small mut" title="First-round questions of their own department(s) – the part that counts towards completion">${p.q_done} first-round, own dept</span>` : ''}</td>
      <td data-l="Reviewed"><b>${da}</b>${da !== p.d_done ? `<br><span class="small mut" title="Documents of their own department(s)">${p.d_done} own dept</span>` : ''}${p.d_recheck ? `<br><span class="tag warn" title="Changed after this person approved them – open Review to re-check">${p.d_recheck} to re-check</span>` : ''}</td>
      <td data-l="Requests">${p.req}</td><td class="small" data-l="Last opened">${p.seen ? when(p.seen) : '<span class="tag bad">never opened</span>'}</td><td class="small" data-l="Last saved">${p.last_save ? when(p.last_save) : '–'}</td>
      <td class="small" data-l="Deadline">${dl ? E(new Date(dl).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })) : '–'}</td><td data-l="Status"><span class="tag ${PST[st][1]}">${PST[st][0]}</span>${p.jobs_wait ? `<br><span class="small mut">${p.jobs_wait} waiting</span>` : ''}${p.jobs_failed ? `<br><span class="tag bad">${p.jobs_failed} need action</span>` : ''}</td></tr>`; };
  const dRow = d => { const left = dayDiff(d.deadline, today), tat = d.done_at ? dayDiff(d.done_at.slice(0, 10), d.start) : null;
    return `<tr class="drow" data-k="${d.key}" style="cursor:pointer"><td><b>${E(d.label)}</b><br><span class="small mut">${E(d.hods.join(', ') || 'no HOD assigned')}</span></td>
      <td data-l="Questions">${d.q_done}/${d.q_total}</td><td data-l="Reviews">${d.d_done}/${d.d_total}${d.d_recheck ? `<br><span class="tag warn" title="Approved earlier, then changed (e.g. by an answer) – re-check in Review">${d.d_recheck} to re-check</span>` : ''}${d.x_total ? `<br><span class="small mut" title="Documents other departments sent here for review – e.g. the KRAs in the position charters of this department's roles">+ ${d.x_done}/${d.x_total} shared</span>` : ''}</td><td data-l="Requests">${d.req_raised}${d.req_open ? ` <span class="small mut">(${d.req_open} open)</span>` : ''}</td>
      <td style="min-width:130px" data-l="Complete"><b>${pct(d.done, d.tot)}%</b>${bar(pct(d.done, d.tot))}</td>
      <td class="small" data-l="Deadline">${new Date(d.deadline).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })}<br><span>${d.st === 'done' ? `done in ${tat} day(s)${d.done_at.slice(0, 10) > d.deadline ? ' – late' : ''}` : left >= 0 ? `${left} day(s) left` : `<b style="color:var(--bad)">${-left} day(s) overdue</b>`}</span></td>
      <td data-l="Status"><span class="tag ${PST[d.st][1]}">${PST[d.st][0]}</span></td></tr><tr class="dx" id="dx-${d.key}" hidden><td colspan="7"></td></tr>`; };
  const sel = (k, opts, all) => `<select data-pf="${k}" style="max-width:200px"><option value="">${all}</option>${opts.map(([v, l]) => `<option value="${E(v)}"${f[k] === v ? ' selected' : ''}>${E(l)}</option>`).join('')}</select>`;
  const c = J.counts || {};
  $('#main').innerHTML = `<div class="row"><h1 style="flex:1">Progress</h1><button class="btn ghost sm" id="pcsv">Download report (CSV)</button><button class="btn ghost sm" id="pref">↻ Refresh</button></div>
    <p class="mut">Policy &amp; process review exercise, started ${new Date(P.depts[0].start).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}. Required work per department = its questions (first round) + a review of each of its documents. Requests are counted but are optional.</p>
    <div class="kpis">${[[D.length, 'departments'], [P.people.filter(p => p.depts.length).length, 'HODs assigned'], [pct(done, tot) + '%', 'overall complete'], [done, 'tasks completed'], [tot - done, 'tasks pending'],
      [D.filter(d => d.st === 'prog' || d.st === 'wait').length, 'departments in progress'], [D.filter(d => d.st === 'over').length, 'departments overdue'], [(c.queued || 0) + (c.retry || 0) + (c.processing || 0), 'waiting for processing'],
      [D.reduce((x, d) => x + d.req_raised, 0), 'requests raised'], [D.reduce((x, d) => x + d.d_done, 0), 'documents reviewed'], [D.reduce((x, d) => x + d.q_done, 0), 'first-round questions answered']]
      .map(([v, l]) => `<div class="kpi"><b>${v}</b><span class="mut small">${l}</span></div>`).join('')}</div>
    <div class="card"><div class="row"><b style="flex:1">Overall</b><b>${pct(done, tot)}%</b></div>${bar(pct(done, tot))}<p class="small mut" style="margin:6px 0 0">${done} of ${tot} required items done.</p></div>
    <div class="row" style="flex-wrap:wrap;gap:8px;margin:10px 0">${sel('dept', D.map(d => [d.key, d.label]), 'All departments')}${sel('person', P.people.filter(p => p.depts.length).map(p => [p.name, p.name]), 'Everyone')}
      ${sel('status', Object.entries(PST).map(([k, v]) => [k, v[0]]), 'Any status')}${sel('due', [['week', 'Due within 7 days'], ['over', 'Overdue only']], 'Any deadline')}</div>
    <h2>Departments</h2><p class="small mut">Tap a department for its pending items and who did what.</p>
    <div class="card" style="overflow-x:auto;padding:0"><table class="t rsp" style="min-width:860px"><tr><th>Department · HODs</th><th>Questions</th><th>Reviews</th><th>Requests</th><th>Complete</th><th>Deadline · TAT</th><th>Status</th></tr>${Df.map(dRow).join('') || '<tr><td colspan="7" class="mut">Nothing matches.</td></tr>'}</table></div>
    <h2>Individuals</h2><p class="small mut">Progress = completion of the departments the person heads (shared departments count for each HOD). Answered and Reviewed = everything that person did, in any department and either round; the grey line underneath is the part that counts towards their own departments.</p>
    <div class="card" style="overflow-x:auto;padding:0"><table class="t rsp" style="min-width:900px"><tr><th>Name</th><th>Departments</th><th>Progress</th><th>Answered</th><th>Reviewed</th><th>Requests</th><th>Last opened</th><th>Last saved</th><th>Deadline</th><th>Status</th></tr>${people.filter(p => p.depts.length).map(pplRow).join('')}</table></div>
    <h2>AI processing</h2><div class="card">${J.paused ? '<div class="res bad">AI processing is paused for now (capacity). All submissions are saved and resume automatically.</div>' : ''}
      <div class="kpis">${[['queued', 'waiting'], ['processing', 'processing'], ['retry', 'awaiting retry'], ['failed', 'need intervention'], ['done', 'completed']].map(([k, l]) => `<div class="kpi"><b>${c[k] || 0}</b><span class="mut small">${l}</span></div>`).join('')}</div>
      <p class="small mut">Last successful processing: ${J.last_ok ? when(J.last_ok) : '–'}${c.oldest_waiting ? ' · oldest waiting since ' + when(c.oldest_waiting) : ''}${J.pause && J.pause.reason && (!J.pause.until || new Date(J.pause.until) > new Date()) ? ` · <b>technical:</b> ${E(J.pause.reason)} ${J.pause.until ? 'until ' + when(J.pause.until) : ''} – ${E(J.pause.last_err || '')}` : ''}</p>
      ${(J.open || []).map(j => `<div class="part"><span class="tag ${JOB_L[j.status][1]}">${JOB_L[j.status][0]}</span><b style="flex:1">${E(JOB_K[j.kind] || j.kind)} · ${E(jobRef(j))}</b><span class="small mut">${E(j.by || '')} · ${when(j.at)} · ${j.attempts} attempt(s)${j.tech ? ' · ' + E(j.tech) : ''}</span>${j.status === 'failed' && can('people') ? `<button class="btn ghost sm" data-jr="${j.id}">Restart</button>` : ''}</div>`).join('')}</div>`;
  $('#main').querySelectorAll('[data-pf]').forEach(x => x.onchange = () => { f[x.dataset.pf] = x.value; drawProgress(); });
  $('#pref').onclick = vProgress;
  $('#main').querySelectorAll('[data-jr]').forEach(b => b.onclick = async () => { try { await rpc('gq_job_retry', { p_k: S.k, p_id: +b.dataset.jr }); toast('Restarted'); vProgress(); } catch (e) { toast(e.message, 5000); } });
  $('#main').querySelectorAll('.drow').forEach(r => r.onclick = () => deptDetail(r.dataset.k));
  $('#pcsv').onclick = () => { const q = v => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const rows = [['Department', 'HODs', 'Questions answered', 'Questions total', 'Reviews done', 'Documents total', 'Changed since approval (re-check)', 'Requests raised', 'Requests open', 'Complete %', 'Start', 'Deadline', 'Status', 'Completed on'].map(q).join(',')]
      .concat(D.map(d => [d.label, d.hods.join('; '), d.q_done, d.q_total, d.d_done, d.d_total, d.d_recheck || 0, d.req_raised, d.req_open, pct(d.done, d.tot), d.start, d.deadline, PST[d.st][0], d.done_at ? d.done_at.slice(0, 10) : ''].map(q).join(',')))
      .concat(['', ['Person', 'Departments', 'Answered (all)', 'Answered (first round, own depts)', 'Documents reviewed (all)', 'Documents reviewed (own depts)', 'To re-check', 'Requests', 'Last opened', 'Last saved'].map(q).join(',')])
      .concat(P.people.filter(p => p.depts.length).map(p => [p.name, p.depts.map(deptName).join('; '), p.q_all ?? p.q_done, p.q_done, p.d_all ?? p.d_done, p.d_done, p.d_recheck || 0, p.req, p.seen || '', p.last_save || ''].map(q).join(',')));
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['\ufeff' + rows.join('\n')], { type: 'text/csv' })); a.download = `crux-policy-progress-${today}.csv`; a.click(); };
}
async function deptDetail(k) {
  const row = $('#dx-' + k); if (!row) return; if (!row.hidden) { row.hidden = true; return; } row.hidden = false;
  const cell = row.firstElementChild; cell.innerHTML = '<span class="mut">Loading…</span>';
  if (!S.rvAll) try { S.rvAll = await rpc('gq_review_status', { p_k: S.k }); } catch (e) { S.rvAll = {}; }
  const qs = S.qs.filter(q => q.dept === k && q.tier === 1), open = qs.filter(q => !S.ans[q.id]), docs = S.docs.filter(d => d.d === k), todo = docs.filter(d => { const r = S.rvAll[d.id]; return !r || (r.d ? !r.d[k] : !r.verdict); });   // per department (26-Dec-2026)
  const by = {}; qs.forEach(q => { const a = S.ans[q.id]; if (a) by[a.by] = (by[a.by] || 0) + 1; });
  cell.innerHTML = `<div class="grid2"><div><b>Questions not yet answered (${open.length})</b><ul class="small">${open.slice(0, 12).map(q => `<li>${E(q.text.slice(0, 110))}</li>`).join('')}${open.length > 12 ? `<li class="mut">…and ${open.length - 12} more</li>` : ''}</ul></div>
    <div><b>Documents not yet reviewed (${todo.length})</b><ul class="small">${todo.slice(0, 12).map(d => `<li><a href="#review/${E(d.id)}">${E(d.id)}</a> ${E(d.t)}</li>`).join('')}${todo.length > 12 ? `<li class="mut">…and ${todo.length - 12} more</li>` : ''}</ul></div></div>
    <p class="small mut">Answers by: ${Object.entries(by).map(([n, c]) => `${E(n)} ${c}`).join(' · ') || 'none yet'}</p>`;
}
