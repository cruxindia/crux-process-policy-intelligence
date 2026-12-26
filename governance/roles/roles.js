/* Know your role – CRUX. Every designation's purpose, key result areas (KRAs), KPIs, processes, documents and joining pack,
   with the department and designation books to download. Data is fetched from CRUX Policy (Supabase) with the access code
   (the same code as Training) or a personal link; nothing company-internal is stored in this public repository. 24-Dec-2026. */
'use strict';
const SUPA = 'https://pahzxpileudulljgaciw.supabase.co', PUB = 'sb_publishable_L2ykSIC91lAxg1Verk-8yQ_rP9-p80F', FN = SUPA + '/functions/v1/crux-roles';
const R = { code: '', k: '', fromApp: false, ix: null, rows: {}, docs: {}, pv: {}, fmt: {}, quiz: null, reader: null };
const $ = (s, el = document) => el.querySelector(s), $$ = (s, el = document) => [...el.querySelectorAll(s)];
const E = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const app = () => $('#app');
const store = { get(k, d) { try { return JSON.parse(localStorage.getItem('crux_roles_' + k)) ?? d; } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem('crux_roles_' + k, JSON.stringify(v)); } catch (e) {} },
  del(k) { try { localStorage.removeItem('crux_roles_' + k); } catch (e) {} } };
function toast(m) { const t = $('#toast'); t.textContent = m; t.classList.add('show'); clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove('show'), 2800); }
async function rpc(fn, body) {
  const r = await fetch(`${SUPA}/rest/v1/rpc/${fn}`, { method: 'POST', headers: { apikey: PUB, 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const j = await r.json().catch(() => null); if (!r.ok) throw new Error((j && j.message) || 'Error ' + r.status); return j;
}
const auth = () => ({ p_code: R.code || null, p_k: R.k || null });
const when = t => { if (!t) return ''; const d = new Date(t); return isNaN(d) ? String(t) : d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }); };
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const pick = a => a[Math.floor(Math.random() * a.length)];
const title = id => (R.ix.titles || {})[id] || id;
const mb = b => b ? (b / 1048576).toFixed(1) + ' MB' : '';
const ROLE = { 'A/R': ['A/R', 'AR', 'Accountable and does the work'], R: ['R', 'R', 'Responsible – does the work'], S: ['Step', 'S', 'Has steps in the process map'],
  A: ['A', 'A', 'Approves / accountable'], C: ['C', 'C', 'Consulted'], I: ['I', 'I', 'Informed'] };
const ICON = [[/board/i, '🏛️'], [/executive/i, '🧭'], [/operations/i, '🛰️'], [/business development/i, '📈'], [/client/i, '🤝'], [/collection/i, '💳'], [/finance/i, '💰'],
  [/human/i, '👥'], [/admin/i, '🏢'], [/legal/i, '⚖️'], [/excellence/i, '🎯'], [/quality/i, '🔍'], [/technology/i, '💻'], [/communication/i, '📣'], [/associate/i, '🤝'], [/audit/i, '🧾']];
const icon = n => (ICON.find(([r]) => r.test(n)) || [0, '📁'])[1];

/* ---------------- start ---------------- */
async function boot() {
  const q = new URL(location.href);
  const kq = q.searchParams.get('k') || q.searchParams.get('s');
  let kApp = ''; try { kApp = localStorage.getItem('crux_k') || ''; } catch (e) {}
  R.k = kq || kApp; R.fromApp = !kq && !!kApp;
  R.code = q.searchParams.get('code') || store.get('code', '');
  if (q.searchParams.get('k')) try { localStorage.setItem('crux_k', R.k); } catch (e) {}
  if (['k', 's', 'code'].some(p => q.searchParams.has(p))) history.replaceState(null, '', q.pathname + location.hash);
  if (R.k || R.code) {
    try { await loadIndex(); return route(); }
    catch (e) { if (R.fromApp && R.code) { R.k = ''; try { await loadIndex(); return route(); } catch (e2) {} } R.k = ''; store.del('code'); R.code = ''; return gate(); }
  }
  gate();
}
async function loadIndex() {
  R.ix = await rpc('gq_roles_get', { ...auth(), p_id: 'index' });
  if (!R.ix || !R.ix.designations) throw new Error('The role library is not ready yet.');
  if (R.code) store.set('code', R.code);
}
function gate(msg) {
  app().innerHTML = `<div class="center"><div class="gate"><img src="logo.png" alt="CRUX"><h1>Know your role</h1>
    <p>Your role, key result areas, KPIs, processes and documents.</p>
    <input id="code" placeholder="ACCESS CODE" autocomplete="off" autocapitalize="characters" spellcheck="false">
    <div class="err">${E(msg || '')}</div><button class="btn wide" id="go">Open</button>
    <p class="small" style="margin-top:14px">Use the same access code as the Crux training. HR or your manager can give it to you.</p></div></div>`;
  const go = async () => {
    R.code = $('#code').value.trim().toUpperCase(); if (!R.code) return;
    $('#go').disabled = true; $('#go').textContent = 'Opening…';
    try { await loadIndex(); route(); } catch (e) { R.code = ''; gate(/access code|not allowed/i.test(e.message) ? 'That code did not work. Check it and try again.' : e.message); }
  };
  $('#go').onclick = go; $('#code').onkeydown = e => { if (e.key === 'Enter') go(); }; $('#code').focus();
}
function signOut() { store.del('code'); R.code = ''; R.ix = null; R.rows = {}; R.docs = {}; location.hash = ''; gate(); }

/* ---------------- routing ---------------- */
window.addEventListener('hashchange', () => { if (R.ix) route(); });
window.addEventListener('popstate', () => { if (R.reader) closeReader(true); });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && R.reader) history.back(); });
function route() {
  if (R.reader) closeReader(true);
  const h = location.hash.replace(/^#\/?/, '').split('/');
  if (h[0] === 'r' && h[1]) return viewRole(h[1].toUpperCase(), h[2] || 'overview');
  if (h[0] === 'd' && h[1]) return viewDept(h[1].toUpperCase(), h[2] || 'roles');
  if (h[0] === 'c' && R.ix.hod) return viewCombine((h[1] || '').toUpperCase().split('+').filter(Boolean));
  home();
}
async function getRow(id) {
  if (!R.rows[id]) R.rows[id] = await rpc('gq_roles_get', { ...auth(), p_id: id });
  return R.rows[id];
}
function shell(crumbs, hero, body) {
  app().innerHTML = `<div class="top"><div class="in"><div class="bar"><a href="#/"><img src="logo.png" alt="CRUX"></a><a class="t" href="#/" style="color:#fff;opacity:1">Know your role</a><span class="sp"></span>
      <a href="#/">All roles</a>${R.ix.hod ? '<a href="../">CRUX Policy</a>' : ''}${R.code && !R.k ? '<button class="lnk" id="out">Sign out</button>' : ''}</div>
      ${crumbs ? `<div class="crumbs">${crumbs}</div>` : ''}<div class="hero">${hero}</div></div></div>
    <main>${body}</main>
    <footer>CRUX Risk Management Pvt. Ltd. · Confidential – Internal · Role library of ${E(R.ix.built || '')}${R.ix.updated ? ', loaded ' + E(when(R.ix.updated)) : ''}. Documents open in their current version from CRUX Policy.</footer>`;
  const o = $('#out'); if (o) o.onclick = signOut;
  window.scrollTo(0, 0);
}
const loading = () => { const m = $('main'); if (m) m.innerHTML = '<div class="spinner"></div>'; else app().innerHTML = '<div class="center"><div class="spinner"></div></div>'; };
const fail = e => { const m = $('main') || app(); m.innerHTML = `<div class="card"><h2>Could not open this</h2><p class="mut">${E(e.message || e)}</p><a class="btn" href="#/">Back to all roles</a></div>`; };

/* ---------------- home ---------------- */
function home() {
  const X = R.ix, D = X.designations, nKra = D.reduce((s, d) => s + (d.kras || 0), 0);
  shell('', `<h1>Know your role</h1><p>Find your designation to see why the role exists, its key result areas and KPIs, the processes you run and the documents you need – and download your role book.</p>
    <div class="search"><input id="q" placeholder="Search a designation, department or document (e.g. Branch Manager, HR-005)" autocomplete="off"></div><div id="res"></div>
    <div class="stats"><div><b>${D.length}</b>designations</div><div><b>${X.departments.length}</b>departments</div><div><b>${nKra}</b>key result areas</div><div><b>${Object.keys(X.titles || {}).length}</b>documents</div></div>`,
    `<div class="card"><h2>Departments</h2><p class="mut small">Open your department to see its roles, policies and forms.</p><div class="grid">${X.departments.map(g => `<a class="tile" href="#/d/${E(g.id)}">
        <span class="ic">${icon(g.name)}</span><b>${E(g.name)}</b><small>${g.designations.length} role${g.designations.length === 1 ? '' : 's'} · ${(g.counts.department || 0) + (g.counts.charter || 0)} policies & charters · ${g.counts.forms || 0} forms</small></a>`).join('')}</div></div>
     <div class="card"><div class="row"><h2 style="margin:0">All designations</h2><span class="sp"></span><span class="small mut">${D.length} roles</span></div>
       <div class="list" style="margin-top:6px">${D.slice().sort((a, b) => a.title.localeCompare(b.title)).map(d => `<a href="#/r/${E(d.id)}"><span class="id">${E(d.id)}</span><span class="tt"><b>${E(d.title)}</b>
         <small>${E(d.department_name || 'Department to be confirmed')} · ${d.kras ? `${d.kras} KRAs · ${d.kpis} KPIs` : 'KRAs to be confirmed'} · ${d.processes} process${d.processes === 1 ? '' : 'es'}</small></span></a>`).join('')}</div></div>
     ${X.hod ? `<div class="card hodnote"><div class="row"><h2 style="margin:0">Combine roles</h2><span class="sp"></span><a class="btn" href="#/c/">Combine roles</a></div>
       <p class="small" style="margin:6px 0 0">For one person who holds more than one designation: one sheet with the purposes, reporting lines, KRAs and KPIs, processes, approvals and documents of the roles chosen, and the steps where that person would check their own work.</p></div>` : ''}
     ${X.hod ? gapsCard(X.gaps || [], X.roles_without_charter || []) : ''}`);
  const q = $('#q'), res = $('#res');
  q.oninput = () => searchBox(q.value, res);
  q.onkeydown = e => { if (e.key === 'Enter') { const a = $('a', res); if (a) a.click(); } };
}
function searchBox(v, res) {
  v = v.trim().toLowerCase(); if (v.length < 2) { res.innerHTML = ''; return; }
  const X = R.ix, out = [];
  X.designations.forEach(d => { const hay = [d.id, d.title, ...(d.aliases || []), d.department_name || ''].join(' ').toLowerCase(); if (hay.includes(v)) out.push(`<a href="#/r/${E(d.id)}"><span class="id">${E(d.id)}</span><span>${E(d.title)} <span class="small mut">· ${E(d.department_name || '')}</span></span></a>`); });
  X.departments.forEach(g => { if ((g.name + ' ' + g.title + ' ' + g.id).toLowerCase().includes(v)) out.push(`<a href="#/d/${E(g.id)}"><span class="id">${E(g.id)}</span><span>${icon(g.name)} ${E(g.name)} <span class="small mut">· department</span></span></a>`); });
  Object.entries(X.titles || {}).forEach(([i, t]) => { if (out.length < 40 && (i + ' ' + t).toLowerCase().includes(v)) out.push(`<a href="javascript:void 0" data-doc="${E(i)}"><span class="id">${E(i)}</span><span>${E(t)}</span></a>`); });
  res.innerHTML = out.length ? `<div class="res">${out.slice(0, 14).join('')}</div>` : '<div class="res"><a>No match – try another word.</a></div>';
  $$('[data-doc]', res).forEach(a => a.onclick = () => openDoc(a.dataset.doc));
}
function gapsCard(gaps, rwc) {
  const by = {}; gaps.forEach(g => (by[g.gap] = by[g.gap] || []).push(g));
  return `<div class="card hodnote"><h2>Role data check <span class="tag warn">HODs only</span></h2>
    <p class="small">What still needs a decision before every role is complete. Employees do not see this box.</p>
    ${Object.entries(by).map(([k, L]) => `<h3>${E(k)} <span class="tag">${L.length}</span></h3><p class="small">${L.map(g => `<a href="#/${g.id.startsWith('PC') ? 'r' : 'd'}/${E(g.id)}">${E(g.title || g.id)}</a>`).join(' · ')}</p>
      ${L[0].why ? `<p class="small mut">${E(L[0].why)}</p>` : ''}`).join('')}
    ${rwc.length ? `<h3>Roles named in process maps without a position charter</h3><p class="small">${rwc.slice(0, 12).map(r => `${E(r.name)} (${r.uses})`).join(' · ')}</p>` : ''}</div>`;
}

/* ---------------- department ---------------- */
async function viewDept(id, tab) {
  if (!R.ix.departments.some(g => g.id === id)) return home();
  loading();
  let g; try { g = await getRow(id); } catch (e) { return fail(e); }
  if (!g) return fail('Not found');
  const book = g.book && R.ix.books[g.book];
  const T = [['roles', 'Roles', g.roles.length], ['policies', 'Policies & procedures', g.docs.charter.length + g.docs.department.length], ['forms', 'Forms & checklists', g.docs.forms.length], ['cross', 'Processes with other departments', g.docs.cross.length]];
  shell(`<a href="#/">All roles</a> › ${E(g.name)}`, `<h1>${icon(g.name)} ${E(g.name)}</h1><p>${E(g.title)}</p>
      <div class="row" style="margin-top:12px">${book ? `<button class="btn red" id="dl">⬇ Department book (PDF${book.pages ? ' · ' + book.pages + ' pages' : ''} · ${mb(book.bytes)})</button>` : ''}
      <button class="btn light" data-doc="${E(g.id)}">Open the department charter</button></div>`,
    `<div class="tabs">${T.map(([k, l, n]) => `<button data-t="${k}" class="${k === tab ? 'on' : ''}">${E(l)} <span class="mut">${n}</span></button>`).join('')}</div><div id="tb"></div>`);
  if (book) $('#dl').onclick = e => download(g.book, e.currentTarget);
  bindDocs(app());
  $$('.tabs button').forEach(b => b.onclick = () => { history.replaceState(null, '', `#/d/${id}/${b.dataset.t}`); $$('.tabs button').forEach(x => x.classList.toggle('on', x === b)); deptTab(g, b.dataset.t); });
  deptTab(g, T.some(t => t[0] === tab) ? tab : 'roles');
}
function deptTab(g, t) {
  const tb = $('#tb');
  if (t === 'roles') tb.innerHTML = `<div class="card">${g.purpose ? `<h2>Why this department exists</h2><p>${E(g.purpose)}</p>` : ''}<h2 style="margin-top:14px">Roles</h2><div class="grid">${g.roles.map(r => {
      const d = R.ix.designations.find(x => x.id === r.id) || {};
      return `<a class="tile" href="#/r/${E(r.id)}"><small class="id" style="color:var(--red);font-weight:700">${E(r.id)}</small><b>${E(r.title)}</b><small>${d.kras ? `${d.kras} KRAs · ${d.kpis} KPIs` : 'KRAs to be confirmed'} · ${d.processes || 0} processes</small></a>`; }).join('') || '<p class="mut">No position charter for this department yet.</p>'}</div></div>`;
  else if (t === 'policies') tb.innerHTML = `<div class="card">${docList(g.docs.charter, 'Charters')}${docList(g.docs.department, 'Policies, standards and procedures')}</div>`;
  else if (t === 'forms') tb.innerHTML = `<div class="card">${docList(g.docs.forms, 'Forms, checklists and registers')}</div>`;
  else tb.innerHTML = `<div class="card"><p class="small mut">Processes owned by other departments in which this department takes part.</p>${docList(g.docs.cross, 'Processes')}</div>`;
  bindDocs(tb);
}

/* ---------------- designation ---------------- */
async function viewRole(id, tab) {
  if (!R.ix.designations.some(d => d.id === id)) return home();
  loading();
  let d; try { d = await getRow(id); } catch (e) { return fail(e); }
  if (!d) return fail('Not found');
  const book = d.book && R.ix.books[d.book], dept = R.ix.departments.find(g => g.id === d.department);
  const runs = d.processes.filter(p => ['A/R', 'R', 'S'].includes(p.role)).length, nDocs = new Set([...d.docs.role, ...d.docs.processes, ...d.docs.department, ...d.docs.forms]).size;
  const T = [['overview', 'Overview'], ['kras', 'KRAs & KPIs'], ['processes', 'Processes'], ['documents', 'Documents'], ['joining', 'Joining'], ['quiz', 'Check yourself']];
  shell(`<a href="#/">All roles</a>${dept ? ` › <a href="#/d/${E(dept.id)}">${E(dept.name)}</a>` : ''} › ${E(d.title)}`,
    `<h1>${E(d.title)}</h1><p>${d.aliases && d.aliases.length > 1 ? 'Also called: ' + E(d.aliases.join(' · ')) : E(d.department_name || '')}</p>
     <div class="facts"><div><b>${d.kras.length || '–'}</b>key result areas</div><div><b>${d.kpis.length || '–'}</b>KPIs</div><div><b>${runs}</b>processes you run</div><div><b>${d.docs.approvals ? d.docs.approvals.length : 0}</b>approvals</div><div><b>${nDocs}</b>documents</div></div>
     <div class="row" style="margin-top:12px">${book ? `<button class="btn red" id="dl">⬇ My role book (PDF${book.pages ? ' · ' + book.pages + ' pages' : ''} · ${mb(book.bytes)})</button>` : ''}
       <button class="btn light" data-doc="${E(d.id)}">Open my position charter</button></div>`,
    `${R.ix.hod ? roleCheck(d) : ''}<div class="tabs">${T.map(([k, l]) => `<button data-t="${k}" class="${k === tab ? 'on' : ''}">${E(l)}</button>`).join('')}</div><div id="tb"></div>`);
  if (book) $('#dl').onclick = e => download(d.book, e.currentTarget);
  bindDocs(app());
  $$('.tabs button').forEach(b => b.onclick = () => { history.replaceState(null, '', `#/r/${id}/${b.dataset.t}`); $$('.tabs button').forEach(x => x.classList.toggle('on', x === b)); roleTab(d, b.dataset.t); });
  roleTab(d, T.some(t => t[0] === tab) ? tab : 'overview');
}
function roleCheck(d) {
  const c = d.checks || {}, mine = (R.ix.gaps || []).filter(g => g.id === d.id);
  const ok = (v, l) => `<span class="tag ${v ? 'ok' : 'warn'}">${v ? '✓' : '!'} ${E(l)}</span>`;
  return `<div class="hodnote noprint"><b>Role data check</b> <span class="tag warn">HODs only</span><div class="chips" style="margin:8px 0 4px">${ok(c.charter, 'Position charter')}${ok(c.purpose, 'Purpose')}
    ${ok(c.kras, (c.kras || 0) + ' KRAs')}${ok(c.kpis, (c.kpis || 0) + ' KPIs')}${ok(c.reports_to, 'Reporting line')}${ok(c.department, 'Department')}${ok((c.processes || 0) + (c.approvals || 0), (c.processes || 0) + ' processes mapped')}</div>
    ${mine.length ? `<div class="small">${mine.map(g => `• ${E(g.gap)}${g.why ? ' – ' + E(g.why) : ''}`).join('<br>')}</div>` : '<div class="small">Nothing missing.</div>'}</div>`;
}
function roleTab(d, t) {
  const tb = $('#tb');
  if (t === 'overview') {
    const dept = R.ix.departments.find(g => g.id === d.department);
    tb.innerHTML = `<div class="card"><h2>Why this role exists</h2><p>${E(d.purpose || 'See the position charter.')}</p>
      <dl class="kv"><dt>Department</dt><dd>${dept ? `<a href="#/d/${E(dept.id)}">${E(dept.name)}</a>` : 'To be confirmed'}</dd>
        <dt>Reports to</dt><dd>${E(d.reports_to || 'As set in the organisation structure (CON-002)')}</dd>
        <dt>Position charter</dt><dd><a href="javascript:void 0" data-doc="${E(d.id)}">CRUX_${E(d.id)}</a> · ${E(d.status || 'Version 1.0')}</dd>
        <dt>Measured by</dt><dd>Monthly check-ins and the annual appraisal (HR-008)</dd></dl></div>
      ${d.responsibilities.length ? `<div class="card"><h2>What you are responsible for</h2>${d.responsibilities.map(r => `<h3>${E(r.chair)}</h3><p>${E(r.text)}</p>`).join('')}</div>` : ''}
      ${d.requirements.length ? `<div class="card"><h2>What the role requires</h2><ul class="clean">${d.requirements.map(x => `<li>${E(x)}</li>`).join('')}</ul></div>` : ''}`;
  } else if (t === 'kras') {
    if (!d.kras.length) { tb.innerHTML = `<div class="card"><h2>Key result areas</h2><p class="mut">The key result areas for this role will be set when its position charter is confirmed.</p>${kpiList(d)}</div>`; return; }
    const kOf = n => d.kras.find(k => k.kpis.includes(n));
    tb.innerHTML = `<div class="card"><p class="mut small" style="margin-top:0">Tap a key result area to see the KPIs that measure it, or tap a KPI to see its key result area.</p>
      <div class="kra" id="kmap"><div class="col"><h3>Key result areas (what you deliver)</h3>${d.kras.map(k => `<div class="kr" data-k="${k.n}"><span class="num">${k.n}</span><b>${E(k.title)}</b><p>${E(k.desc)}</p>
          <div class="links">${k.kpis.map(n => `<span class="tag">KPI ${n}</span>`).join('')}</div></div>`).join('')}</div>
        <div class="col"><h3>KPIs (how it is measured)</h3>${d.kpis.map(p => `<div class="kp" data-p="${p.n}"><span class="num">${p.n}</span><span>${E(p.text)}${kOf(p.n) ? `<br><span class="small mut">→ KRA ${kOf(p.n).n} ${E(kOf(p.n).title)}</span>` : ''}</span></div>`).join('')}</div></div>
      <div class="measure">Measured by: monthly check-ins and the annual appraisal under HR-008 (Performance Management, KRA/KPI &amp; PIP Procedure). Your manager sets your KRA and KPI targets within 30 days of joining or at the start of the financial year.</div></div>`;
    const map = $('#kmap'), clear = () => { map.classList.remove('focus'); $$('.hit', map).forEach(x => x.classList.remove('hit')); };
    const focus = (kras, kpis) => { clear(); map.classList.add('focus'); kras.forEach(n => $(`.kr[data-k="${n}"]`, map).classList.add('hit')); kpis.forEach(n => { const e = $(`.kp[data-p="${n}"]`, map); if (e) e.classList.add('hit'); }); };
    $$('.kr', map).forEach(e => e.onclick = () => { if (e.classList.contains('hit') && map.classList.contains('focus') && $$('.kr.hit', map).length === 1) return clear(); const k = d.kras.find(x => x.n === +e.dataset.k); focus([k.n], k.kpis); });
    $$('.kp', map).forEach(e => e.onclick = () => { const n = +e.dataset.p, k = kOf(n); if (e.classList.contains('hit') && $$('.kp.hit', map).length === 1) return clear(); focus(k ? [k.n] : [], [n]); });
  } else if (t === 'processes') {
    const G = [['run', 'Processes you run', p => ['A/R', 'R', 'S'].includes(p.role)], ['approve', 'You approve', p => p.role === 'A'], ['c', 'You are consulted', p => p.role === 'C'], ['i', 'You are informed', p => p.role === 'I']];
    const P = d.processes, n = Object.fromEntries(G.map(([k, , f]) => [k, P.filter(f).length]));
    let on = G.find(g => n[g[0]])?.[0] || 'run';
    const draw = () => {
      const g = G.find(x => x[0] === on), L = P.filter(g[2]);
      $('#pl').innerHTML = L.length ? L.map(p => `<button class="it" data-doc="${E(p.doc)}"><span class="role ${ROLE[p.role] ? ROLE[p.role][1] : ''}" title="${E(ROLE[p.role] ? ROLE[p.role][2] : p.role)}">${E(ROLE[p.role] ? ROLE[p.role][0] : p.role)}</span>
          <span class="id">${E(p.doc)}</span><span class="tt"><b>${E(p.title)}</b>${(p.activities || []).length ? `<small>${p.activities.slice(0, 3).map(a => `${E(a[0])} (${E(a[1])})`).join(' · ')}${p.activities.length > 3 ? ` · +${p.activities.length - 3} more` : ''}</small>` : ''}</span></button>`).join('')
        : '<p class="mut">None.</p>';
      $$('.chip', tb).forEach(c => c.classList.toggle('on', c.dataset.g === on)); bindDocs($('#pl'));
    };
    tb.innerHTML = `<div class="card"><p class="small mut" style="margin-top:0">From the process maps and RACI tables of the controlled documents. R = responsible, A = accountable / approves, C = consulted, I = informed, Step = has steps in the process map.</p>
      <div class="chips">${G.map(([k, l]) => `<button class="chip" data-g="${k}">${E(l)}<span class="n">${n[k]}</span></button>`).join('')}</div><div class="list" id="pl"></div>
      ${!P.length ? '<p class="mut">No process map names this role yet. Your department\'s procedures still apply – see Documents.</p>' : ''}</div>`;
    $$('.chip', tb).forEach(c => c.onclick = () => { on = c.dataset.g; draw(); }); draw();
  } else if (t === 'documents') {
    const C = R.ix.common || {}, every = [...(C.joining_docs || []), ...(C.everyone_processes || []).map(x => x.doc)];
    const groups = [['Your role', d.docs.role], ['Processes you run', d.docs.processes], ['Approvals you give', d.docs.approvals || []], ['Your department\'s policies and procedures', d.docs.department],
      ['Forms and checklists', d.docs.forms], ['Related documents', d.docs.related], ['For everyone at Crux', every]];
    tb.innerHTML = `<div class="card"><div class="search" style="margin:0 0 6px"><input id="df" placeholder="Filter these documents" style="box-shadow:none;border:1px solid var(--line)"></div><div id="dg"></div></div>`;
    const draw = f => { f = (f || '').toLowerCase(); const seen = new Set();
      $('#dg').innerHTML = groups.map(([l, ids]) => { const L = [...new Set(ids)].filter(i => !seen.has(i) && (title(i) + ' ' + i).toLowerCase().includes(f)); L.forEach(i => seen.add(i)); return L.length ? docList(L, l) : ''; }).join('') || '<p class="mut">No match.</p>';
      bindDocs($('#dg')); };
    $('#df').oninput = e => draw(e.target.value); draw('');
  } else if (t === 'joining') {
    const J = d.joining || {}, ins = R.ix.instruments || {};
    tb.innerHTML = `<div class="card"><h2>When you join</h2><p>HR sends you a personal link. You read these documents, confirm each one, and sign the letters at the end. ${J.training ? `First you complete the training course <b>${E((R.ix.courses || {})[J.training] || J.training)}</b>; the sign-off opens once you pass it.` : ''}</p>
      ${docList(J.sign_docs || [], 'Documents you read and confirm')}
      <div class="grp">Letters you sign <span class="n">${(J.instruments || []).length}</span></div><div class="list">${(J.instruments || []).map(i => `<a><span class="id">${E(i)}</span><span class="tt"><b>${E(ins[i] || i)}</b><small>Filled in with your own details by HR</small></span></a>`).join('')}</div>
      ${(J.courses || []).length ? `<div class="grp">Training</div><ul class="clean">${J.courses.map(c => `<li>${E((R.ix.courses || {})[c] || c)}</li>`).join('')}</ul><p class="small"><a href="../training/${J.training === 'field' ? '?course=field' : ''}">Open the training</a> (same access code).</p>` : ''}</div>`;
    bindDocs(tb);
  } else if (t === 'quiz') quizStart(d);
}
function kpiList(d) { return d.kpis.length ? `<h3>KPIs</h3><ol>${d.kpis.map(p => `<li>${E(p.text)}</li>`).join('')}</ol>` : ''; }
function docList(ids, label) {
  const L = [...new Set(ids || [])];
  if (!L.length) return '';
  return `<div class="grp">${E(label)} <span class="n">${L.length}</span></div><div class="list">${L.map(i => `<button class="it" data-doc="${E(i)}"><span class="id">${E(i)}</span><span class="tt"><b>${E(title(i))}</b></span></button>`).join('')}</div>`;
}
function bindDocs(el) { $$('[data-doc]', el).forEach(a => { if (!a._b) { a._b = 1; a.addEventListener('click', e => { e.preventDefault(); openDoc(a.dataset.doc); }); } }); }

/* ---------------- combine roles (26-Dec-2026) ----------------
   One person may hold more than one designation (for example AVP – Human Resources and AVP – Business Excellence). The base stays one
   charter per designation in each department; this sheet brings the chosen charters together – purposes, reporting lines, KRAs and KPIs,
   processes, approvals and documents – and flags what the combination puts in one person's hands: doing and approving the same step,
   reporting to oneself, reviewing for two departments. It is generated from the controlled charters; it is not itself a controlled document. */
const nrm = s => String(s || '').toLowerCase().replace(/[^a-z0-9& ]+/g, ' ').replace(/\s+/g, ' ').trim();
function combinePick(sel) {
  const D = R.ix.designations.slice().sort((a, b) => a.title.localeCompare(b.title));
  shell(`<a href="#/">All roles</a> › Combine roles`, `<h1>Combine roles</h1><p>For one person who holds more than one designation. Pick two or more roles: the sheet brings their charters together and flags what the combination puts in one person's hands.</p>`,
    `<div class="card"><div class="search"><input id="cq" placeholder="Filter designations or departments" autocomplete="off"></div>
      <div class="list" id="cl" style="margin-top:6px">${D.map(d => `<label class="it" style="cursor:pointer"><input type="checkbox" value="${E(d.id)}"${sel.includes(d.id) ? ' checked' : ''} style="margin-right:8px"><span class="id">${E(d.id)}</span><span class="tt"><b>${E(d.title)}</b> <small class="mut">· ${E(d.department_name || 'Department to be confirmed')}</small></span></label>`).join('')}</div>
      <div class="row" style="margin-top:10px"><button class="btn red" id="cgo" disabled>Combine</button><span class="small mut" id="cn"></span></div></div>`);
  const upd = () => { const v = $$('#cl input:checked').map(x => x.value); $('#cgo').disabled = v.length < 2; $('#cn').textContent = v.length ? `${v.length} selected` : 'Pick at least two roles'; };
  $$('#cl input').forEach(x => x.onchange = upd); upd();
  $('#cq').oninput = e => { const q = e.target.value.toLowerCase(); $$('#cl label').forEach(l => { l.hidden = !!q && !l.textContent.toLowerCase().includes(q); }); };
  $('#cgo').onclick = () => { location.hash = '#/c/' + $$('#cl input:checked').map(x => x.value).join('+'); };
}
async function viewCombine(ids) {
  ids = [...new Set(ids)].filter(i => R.ix.designations.some(d => d.id === i));
  if (ids.length < 2) return combinePick(ids);
  loading();
  let rows; try { rows = await Promise.all(ids.map(getRow)); } catch (e) { return fail(e); }
  if (rows.some(r => !r)) return fail('Not found');
  const T = rows.map(r => r.title), dname = id => (R.ix.departments.find(g => g.id === id) || {}).name || id;
  const deps = [...new Set(rows.flatMap(r => (r.departments && r.departments.length) ? r.departments : [r.department]).filter(Boolean))];
  const flags = [];
  rows.forEach(a => rows.forEach(b => { if (a !== b && a.reports_to && nrm(b.title) && nrm(a.reports_to).includes(nrm(b.title))) flags.push(`${a.title} reports to ${b.title}: for this part of the work the line manager has to be someone else (the next level up).`); }));
  const byDoc = {}; rows.forEach((r, k) => (r.processes || []).forEach(p => { const x = byDoc[p.doc] = byDoc[p.doc] || { title: p.title, per: {} }; x.per[k] = p; }));
  const sod = [];
  Object.entries(byDoc).forEach(([doc, x]) => {
    const ks = Object.keys(x.per); if (ks.length < 2) return;
    const acts = {}; ks.forEach(k => (x.per[k].activities || []).forEach(([a, l]) => { (acts[a] = acts[a] || {})[k] = l; }));
    Object.entries(acts).forEach(([a, m]) => {
      const L = Object.entries(m), doer = L.filter(([, l]) => l === 'R' || l === 'A/R'), appr = L.filter(([, l]) => l === 'A' || l === 'A/R');
      const pair = doer.find(([k1]) => appr.some(([k2]) => k2 !== k1));
      if (pair) sod.push({ doc, title: x.title, act: a, doer: T[pair[0]], appr: appr.filter(([k2]) => k2 !== pair[0]).map(([k2]) => T[k2]).join(', ') });
    });
  });
  if (deps.length > 1) flags.push(`The combination spans ${deps.length} departments (${deps.map(dname).join(', ')}). In CRUX Policy this person reviews for each department separately; a document reviewed for two departments by the same person is marked “same person – two departments”.`);
  if (sod.length) flags.push(`${sod.length} step${sod.length === 1 ? '' : 's'} where one of these roles does the work and another approves it – the same person would check their own work. Name an independent approver for each (listed below).`);
  const shared = Object.entries(byDoc).filter(([, x]) => Object.keys(x.per).length > 1).length;
  const union = k => [...new Set(rows.flatMap(r => (r.docs && r.docs[k]) || []))];
  const L = l => l ? `<span class="tag">${E((ROLE[l] || [l])[0])}</span>` : '<span class="mut">–</span>';
  shell(`<a href="#/">All roles</a> › <a href="#/c/${ids.join('+')}">Combine roles</a> › ${E(T.join(' + '))}`,
    `<h1>${E(T.join(' + '))}</h1><p>Combined sheet for one person holding ${rows.length} designations${deps.length ? ' · ' + E(deps.map(dname).join(' · ')) : ''}. Built from the position charters; HR issues the appointment and the charters stay the controlled documents.</p>
     <div class="facts"><div><b>${rows.reduce((s, r) => s + (r.kras || []).length, 0)}</b>key result areas</div><div><b>${Object.keys(byDoc).length}</b>processes</div><div><b>${shared}</b>shared processes</div><div><b>${sod.length}</b>steps to give another approver</div></div>
     <div class="row noprint" style="margin-top:12px"><button class="btn light" id="cpr">Print or save as PDF</button><a class="btn light" href="#/c/${ids.join('+')}" id="cch">Change the roles</a></div>`,
    `<div class="card ${flags.length ? 'hodnote' : ''}"><h2>What the combination puts in one person's hands</h2>${flags.length ? `<ul class="clean">${flags.map(f => `<li>${E(f)}</li>`).join('')}</ul>` : '<p>Nothing found that needs a separate approver or line manager.</p>'}</div>
     <div class="card"><h2>Why each role exists</h2>${rows.map(r => `<h3>${E(r.title)} <span class="small mut">${E(r.id)} · ${E(r.department_name || '')}</span></h3><p>${E(r.purpose || 'See the position charter.')}</p>
       <p class="small">Reports to: ${E(r.reports_to || 'as set in the organisation structure (CON-002)')} · <a href="javascript:void 0" data-doc="${E(r.id)}">Open the position charter</a></p>`).join('')}</div>
     <div class="card"><h2>Key result areas and KPIs</h2>${rows.map((r, k) => `<h3>${E(r.title)}</h3>${(r.kras || []).length ? `<ol>${r.kras.map(x => `<li><b>${E(x.title)}</b> – ${E(x.desc)}${(x.kpis || []).length ? `<br><span class="small mut">Measured by: ${x.kpis.map(n => { const p = (r.kpis || []).find(y => y.n === n); return p ? E(p.text) : 'KPI ' + n; }).join('; ')}</span>` : ''}</li>`).join('')}</ol>` : '<p class="mut">KRAs to be confirmed in the position charter.</p>'}`).join('')}
       <p class="small mut">Targets for each KRA are set by the line manager of that role under HR-008; where one role reports to another of these roles, the next level up sets them.</p></div>
     ${sod.length ? `<div class="card"><h2>Steps that need an independent approver</h2><div style="overflow:auto"><table><thead><tr><th>Document</th><th>Step</th><th>Does the work</th><th>Approves</th></tr></thead><tbody>${sod.map(s => `<tr><td><a href="javascript:void 0" data-doc="${E(s.doc)}">${E(s.doc)}</a> <span class="small mut">${E(s.title || '')}</span></td><td>${E(s.act)}</td><td>${E(s.doer)}</td><td>${E(s.appr)}</td></tr>`).join('')}</tbody></table></div></div>` : ''}
     <div class="card"><h2>Processes</h2><p class="small mut">Each role's part in each process (A = approves, R = does the work, A/R = both, C = consulted, I = informed, Step = has steps in the map).</p>
       <div style="overflow:auto"><table><thead><tr><th>Document</th>${T.map(t => `<th>${E(t)}</th>`).join('')}</tr></thead><tbody>${Object.entries(byDoc).sort((a, b) => a[0].localeCompare(b[0])).map(([doc, x]) => `<tr><td><a href="javascript:void 0" data-doc="${E(doc)}">${E(doc)}</a> <span class="small mut">${E(x.title || title(doc))}</span></td>${rows.map((r, k) => `<td>${L(x.per[k] && x.per[k].role)}</td>`).join('')}</tr>`).join('')}</tbody></table></div></div>
     <div class="card">${docList(union('approvals'), 'Approvals these roles give')}${docList([...union('role'), ...union('department')], 'Charters and department documents')}${docList(union('forms'), 'Forms and checklists')}</div>`);
  bindDocs(app());
  $('#cpr').onclick = () => window.print();
}

/* ---------------- quiz ---------------- */
function quizStart(d) {
  const Q = [], T = R.ix.titles || {}, uniq = a => [...new Set(a)];
  const kras = d.kras || [], kpis = (d.kpis || []).filter(p => kras.some(k => k.kpis.includes(p.n)));
  shuffle(kpis).slice(0, 2).forEach(p => { const k = kras.find(x => x.kpis.includes(p.n)), o = uniq([k.title, ...shuffle(kras.filter(x => x !== k)).slice(0, 3).map(x => x.title)]);
    if (o.length > 1) Q.push({ q: 'Which key result area does this KPI measure?', sub: p.text, o: shuffle(o), a: k.title, why: `KPI ${p.n} measures KRA ${k.n} – ${k.title}.` }); });
  const mine = d.processes.filter(p => ['A/R', 'R', 'S'].includes(p.role)), inMine = new Set(d.processes.map(p => p.doc));
  const others = shuffle(Object.keys(T).filter(i => !inMine.has(i) && /^(OPS|HR|FIN|IT|PROC|BD|CS|BE|LRC|PM)-/.test(i)));
  if (mine.length) { const p = pick(mine); Q.push({ q: 'Which of these processes do you work in?', o: shuffle(uniq([p.title, ...others.slice(0, 3).map(i => T[i])])), a: p.title, why: `You work in ${p.doc} – ${p.title} (${ROLE[p.role] ? ROLE[p.role][2].toLowerCase() : p.role}).` }); }
  const ap = d.processes.filter(p => p.role === 'A');
  if (ap.length) { const p = pick(ap); Q.push({ q: 'Which of these do you approve or answer for?', o: shuffle(uniq([p.title, ...others.slice(3, 6).map(i => T[i])])), a: p.title, why: `You are accountable in ${p.doc} – ${p.title}.` }); }
  const sd = ((d.joining || {}).sign_docs || []).filter(i => T[i] && !/^(PC|CH)-/.test(i));
  if (sd.length) { const s = pick(sd), o = shuffle(Object.keys(T).filter(i => !(d.joining.sign_docs || []).includes(i) && /^(HR|IT|GOV|OPS|FIN)-/.test(i))).slice(0, 3);
    Q.push({ q: 'Which of these documents does every new joiner read and confirm?', o: shuffle(uniq([T[s], ...o.map(i => T[i])])), a: T[s], why: `${s} – ${T[s]} is part of the joining pack.` }); }
  if (d.department_name) Q.push({ q: 'Which department is this role part of?', o: shuffle(uniq([d.department_name, ...shuffle(R.ix.departments.map(g => g.name).filter(n => n !== d.department_name)).slice(0, 3)])), a: d.department_name, why: `${d.title} sits in ${d.department_name}.` });
  R.quiz = { d, Q: shuffle(Q).slice(0, 5), i: 0, score: 0, done: false };
  quizDraw();
}
function quizDraw() {
  const z = R.quiz, tb = $('#tb');
  if (!z.Q.length) { tb.innerHTML = '<div class="card"><p class="mut">Not enough role data yet for a check.</p></div>'; return; }
  if (z.i >= z.Q.length) {
    const p = Math.round(100 * z.score / z.Q.length);
    tb.innerHTML = `<div class="card" style="text-align:center"><div style="font-size:46px">${p >= 80 ? '🏆' : p >= 60 ? '👍' : '📘'}</div><h2>${z.score} of ${z.Q.length} right</h2>
      <p class="mut">${p >= 80 ? 'You know your role well.' : 'Have another look at the KRAs, processes and documents, then try again.'}</p><button class="btn" id="again">Try again with new questions</button></div>`;
    $('#again').onclick = () => quizStart(z.d); return;
  }
  const q = z.Q[z.i];
  tb.innerHTML = `<div class="card"><div class="row small mut"><span>Question ${z.i + 1} of ${z.Q.length}</span><span class="sp"></span><span id="qs">Score ${z.score}</span></div>
    <div class="qbar"><i style="width:${100 * z.i / z.Q.length}%"></i></div><div class="q">${E(q.q)}</div>${q.sub ? `<p class="measure" style="margin-top:-4px">“${E(q.sub)}”</p>` : ''}
    <div class="opts">${q.o.map((o, n) => `<button data-n="${n}">${E(o)}</button>`).join('')}</div><div class="why" id="why"></div></div>`;
  $$('.opts button', tb).forEach(b => b.onclick = () => {
    if (z.done) return; z.done = true; const right = q.o[+b.dataset.n] === q.a; if (right) z.score++; $('#qs').textContent = 'Score ' + z.score;
    $$('.opts button', tb).forEach(x => { if (q.o[+x.dataset.n] === q.a) x.classList.add('ok'); else if (x === b) x.classList.add('bad'); });
    $('#why').innerHTML = `${right ? '✅ Right.' : '❌ Not quite.'} ${E(q.why)}<div style="margin-top:10px"><button class="btn sm" id="nx">${z.i + 1 < z.Q.length ? 'Next question' : 'See my score'}</button></div>`;
    $('#nx').onclick = () => { z.i++; z.done = false; quizDraw(); };
  });
}

/* ---------------- books ---------------- */
async function download(key, btn) {
  const t = btn.innerHTML; btn.disabled = true; btn.textContent = 'Preparing your book…';
  try {
    const r = await fetch(FN + '/book', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ b: key, code: R.code || null, k: R.k || null }) });
    const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.error || 'Could not prepare the book');
    const a = document.createElement('a'); a.href = j.url; a.rel = 'noopener'; document.body.appendChild(a); a.click(); a.remove();
    toast('Downloading ' + j.file);
  } catch (e) { toast(e.message); } finally { btn.disabled = false; btn.innerHTML = t; }
}

/* ---------------- document reader (same layout as CRUX Policy) ---------------- */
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
function inl(s) {
  return E(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/⟦p:([^|⟧]*)\|([^⟧]*)⟧/g, (m, n, d) => { n = n.replace(/&lt;&lt;|&gt;&gt;/g, ''); const v = fmt((R.fmt[n] || {}).fmt, R.pv[n]); return v ? E(v) : d.replace(/&lt;&lt;|&gt;&gt;/g, ''); });
}
function blocks(bl, sn, svg) {
  let h = '', k = 0;
  for (const b of bl || []) {
    if (!b || typeof b !== 'object') continue;
    if ('h2' in b) { k++; h += `<h3>${sn}.${k} ${inl(b.h2)}</h3>`; }
    else if ('p' in b) h += `<p>${inl(b.p)}</p>`;
    else if ('note' in b) h += `<div class="note">${inl(b.note)}</div>`;
    else if ('b' in b) h += '<ul>' + (b.b || []).map(x => `<li>${inl(x)}</li>`).join('') + '</ul>';
    else if ('n' in b) h += '<ol>' + (b.n || []).map(x => `<li>${inl(x)}</li>`).join('') + '</ol>';
    else if ('fig' in b) h += svg ? `<figure>${svg}<figcaption>${inl(b.caption || '')}</figcaption></figure>` : '';
    else if ('t' in b && b.t) {
      const t = b.t, cl = x => t.raci ? ({ R: 'r', A: 'a', C: 'c', I: 'i' }[String(x).trim().slice(0, 1).toUpperCase()] || '') : '';
      h += `<table><thead><tr>${(t.cols || []).map(c => `<th>${inl(c)}</th>`).join('')}</tr></thead><tbody>${(t.rows || []).map(r => '<tr>' + r.map((c, i) => `<td${i && cl(c) ? ` class="${cl(c)}"` : ''}>${inl(c)}</td>`).join('') + '</tr>').join('')}</tbody></table>`;
    }
  }
  return h;
}
function docHtml(id, d) {
  const m = (d.spec || {}).meta || {}; let n = 0;
  const secs = ((d.spec || {}).sections || []).map(s => { const sn = s.annex ? 'A' : String(++n); return `<h2>${s.annex ? '' : sn + '. '}${inl(s.h)}</h2>` + blocks(s.blocks, sn, d.svg); }).join('');
  return `<div class="doc"><h1>${E(d.title)}</h1><table class="ctl"><tbody>${[['Document ID', 'CRUX_' + id], ['Version', '1.0'], ['Owner', m.owner || d.owner || ''], ['Approving authority', m.approver || ''],
    ['Effective', m.effective || 'From the date of adoption']].map(([a, b]) => `<tr><th>${E(a)}</th><td>${inl(b)}</td></tr>`).join('')}</tbody></table>${secs}
    <p class="small mut" style="margin-top:20px">Current version from CRUX Policy${d.updated ? ', updated ' + E(when(d.updated)) : ''}. Confidential – Internal.</p></div>`;
}
async function openDoc(id) {
  if (!R.reader) { history.pushState({ reader: 1 }, ''); }
  R.reader = id; document.body.classList.add('reading');
  let ov = $('.ov'); if (!ov) { ov = document.createElement('div'); ov.className = 'ov'; document.body.appendChild(ov); ov.onclick = e => { if (e.target === ov) history.back(); }; }
  ov.innerHTML = `<div class="drawer" role="dialog" aria-label="Document"><div class="dh"><span class="id">CRUX_${E(id)}</span><span class="sp"></span><button class="btn light sm" id="pr">🖨 Print</button><button class="btn sm" id="cl">✕ Close</button></div><div class="db"><div class="spinner"></div></div></div>`;
  $('#cl').onclick = () => history.back(); $('#pr').onclick = () => window.print();
  try {
    if (!R.docs[id]) { const r = await rpc('gq_roles_docs', { ...auth(), p_ids: [id] }); Object.assign(R.docs, r.docs || {}); R.pv = r.pv || {}; R.fmt = r.fmt || {}; }
    const d = R.docs[id]; if (R.reader !== id) return;
    $('.db', ov).innerHTML = d ? docHtml(id, d) : '<p class="mut">This document is not available.</p>';
  } catch (e) { $('.db', ov).innerHTML = `<p class="mut">${E(e.message)}</p>`; }
}
function closeReader() { const ov = $('.ov'); if (ov) ov.remove(); R.reader = null; document.body.classList.remove('reading'); }

boot();
