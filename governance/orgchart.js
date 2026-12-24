/* CRUX Policy – Org chart for review (24-Dec-2026).
   The model comes from gq_org_get: built by the pipeline (gem/org/build_org.py) from the controlled documents (charters, CON-002, process maps,
   RACI tables), Shantanu's dated statements, the company profile and – as a labelled reference – the Oct-2026 organisation chart.
   Every reporting line shows its evidence; proposals are dashed and say why. HODs comment or ask for changes on any chair.
   Structure (24-Dec-2026, on Shantanu's correction): a position is a DESIGNATION in a DEPARTMENT (× territory). A person holds a designation and can head
   several departments; duties follow the department, never a person's designation. Views: Structure (departments with their designations),
   Departments × designations, People, Reporting lines, Places, Analyse, Oct-2026 vs now, Loose ends.
   Uses the globals of app.js (S, $, E, rpc, toast, when). Nothing company-internal is stored in this public file. */
window.ORGCHART = (() => {
  'use strict';
  const O = { m: null, sel: null, tab: 'structure', pf: 'all', ptab: 'overview', lens: 'line', col: null, zoom: 1, loaded: 0, gf: 'open', rv: 'comment' };
  const PAL = ['#1f3b73', '#2f62c9', '#13827a', '#7a4fb5', '#b7791f', '#c8102e', '#1d7a4a', '#0e7490', '#9d174d', '#4d7c0f', '#7c2d12', '#334155', '#6d28d9', '#0f766e', '#92400e', '#5b6478', '#a8322d'];
  const C = id => O.m.chairs[id];
  const T = id => (S.dmap[id] || {}).t || id;
  const dcol = d => { const i = (O.m.departments || []).findIndex(x => x.id === d); return d === 'CH-001' ? '#14213d' : i < 0 ? '#5b6478' : PAL[i % PAL.length]; };
  const dname = d => ((O.m.departments || []).find(x => x.id === d) || {}).name || (d === 'CH-001' ? 'Board & Corporate Secretariat' : d || '–');
  const open = f => String(f.status || '').startsWith('Open');
  const LET = { 'A/R': ['A/R', 'AR', 'Accountable and does the work'], R: ['R', 'R', 'Responsible – does the work'], S: ['Step', 'S', 'Steps in the process map'], A: ['A', 'A', 'Approves / accountable'], C: ['C', 'C', 'Consulted'], I: ['I', 'I', 'Informed'] };
  const LINE = { chairs: 'Chairs', line: 'Reports to', functional: 'Functional line', supervision: 'Supervised by', dotted: 'Dotted line', proposed: 'Proposed line' };
  const REL = { same: 'same', renamed: 'renamed', changed: 'changed', split: 'split', superseded: 'superseded', missing: 'missing' };
  const LENS = [['line', 'Reporting lines'], ['load', 'Process load (A/R)'], ['kra', 'KRA review'], ['review', 'Review comments'], ['gaps', 'Loose ends'], ['people', 'People known']];

  async function load(force) {
    if (O.m && !force && Date.now() - O.loaded < 300000) return;
    const m = await rpc('gq_org_get', { p_k: S.k });
    if (!m || !m.chairs) throw new Error('The org chart is not loaded yet.');
    O.m = m; O.loaded = Date.now();
    O.rvBy = {}; (m.reviews || []).forEach(r => (O.rvBy[r.node] = O.rvBy[r.node] || []).push(r));
    O.fBy = {}; (m.findings || []).forEach(f => (f.chairs || []).forEach(c => (O.fBy[c] = O.fBy[c] || []).push(f)));
    O.parent = {}; Object.values(m.chairs).forEach(c => (c.children || []).forEach(k => O.parent[k] = c.id));
    if (!O.col) { O.col = new Set(Object.values(m.chairs).filter(c => c.depth >= 3 && (c.children || []).length).map(c => c.id)); }
  }
  // KRA review state of a chair: every department that must review has approved the current version
  function kra(id) {
    const c = C(id), k = (O.m.kra || {})[c.charter || ''];
    if (!c.kras || !c.kras.length || !k) return null;
    const need = [...new Set(k.need || [])], st = need.map(d => { const r = (k.by || {})[d]; return r && r.current && /^approved/.test(r.verdict) ? 'ok' : r && r.verdict === 'changes' ? 'ch' : 'todo'; });
    return { need, st, done: st.filter(x => x === 'ok').length, ch: st.includes('ch') };
  }
  const pnames = c => (c.incumbents || []).map(i => i.name);
  const dept = id => (O.m.departments || []).find(d => d.id === id);
  const lvl = n => (O.m.designations || []).find(l => l.level === n);
  const isSel = id => !!id && (!!O.m.chairs[id] || !!dept(id) || /^L:\d+$/.test(id));
  const dg = c => `${E(c.designation || '')}${(c.departments || []).length ? ' · ' + (c.departments || []).map(d => E(dname(d))).join(' + ') : ''}`;
  const loadOf = c => (c.raci || {}).AR + (c.raci || {}).R || 0;
  const desc = id => (C(id).children || []).reduce((n, k) => n + 1 + desc(k), 0);

  /* ---------- shell ---------- */
  async function view(tab, sel) {
    document.body.classList.add('wide');
    $('#main').innerHTML = '<div class="loading">Loading the org chart…</div>';
    try { await load(); } catch (e) { $('#main').innerHTML = `<div class="card empty">${E(e.message)}</div>`; return; }
    if (tab) O.tab = tab;
    if (tab === 'depts') O.tab = 'structure';
    if (sel && isSel(sel)) O.sel = sel;
    const st = O.m.stats || {}, nOpen = (O.m.findings || []).filter(open).length;
    $('#main').innerHTML = `<div class="orgc"><h1>Org chart</h1>
      <p class="sub">Every position is a <b>designation</b> in a <b>department</b> (plus a territory for field roles); one person can head more than one department. ${(O.m.departments || []).length} departments · ${(O.m.designations || []).filter(l => l.chairs.length).length} designation levels · ${st.chairs} positions (${st.with_charter} with a position charter) · ${(O.m.people || []).length} people named. Built from the controlled documents on ${E(when(O.m.built))}. Tap a department, designation, position or person to drill down, then comment or ask for a change.</p>
      <div class="tabsx">${[['structure', 'Structure'], ['matrix', 'Departments × designations'], ['people', 'People'], ['chart', 'Reporting lines'], ['places', 'Places'], ['analyse', 'Analyse'], ['compare', 'Oct-2026 vs now'], ['gaps', `Loose ends (${nOpen})`]].map(([k, l]) => `<button data-tab="${k}" class="${k === O.tab ? 'on' : ''}">${E(l)}</button>`).join('')}</div>
      <div id="ocv"></div></div>`;
    $('#main').querySelectorAll('[data-tab]').forEach(b => b.onclick = () => { O.tab = b.dataset.tab; history.replaceState(null, '', '#org/' + O.tab + (O.sel ? '/' + O.sel : '')); view(); });
    ({ structure: vStructure, matrix: vMatrix, people: vPeople, chart: vChart, depts: vStructure, places: vPlaces, analyse: vAnalyse, compare: vCompare, gaps: vGaps }[O.tab] || vStructure)();
  }
  const withPanel = left => `<div class="body${O.sel ? '' : ' np'}"><div>${left}</div><aside class="panel${O.sel ? ' open' : ''}" id="ocp"></aside></div>`;

  /* ---------- chart ---------- */
  function vChart() {
    $('#ocv').innerHTML = `<div class="bar"><input id="ocq" placeholder="Find a chair, a person or a document ID" autocomplete="off">
        <select id="ocl" title="Colour the chart by">${LENS.map(([k, l]) => `<option value="${k}"${k === O.lens ? ' selected' : ''}>${E(l)}</option>`).join('')}</select>
        <button class="b" data-z="-" title="Zoom out">−</button><button class="b" data-z="+" title="Zoom in">+</button><button class="b" id="ocx">Expand all</button><button class="b" id="ocy">Collapse</button></div>
      <div class="oclg"><span><i></i>stated line</span><span><i class="p"></i>proposed line (for review)</span><span><i class="e"></i>external partners</span><span style="background:#fffaf0;padding:0 4px;border-radius:4px">no position charter yet</span><span>Badges: KRAs · A/R process load · ! loose ends · 💬 comments</span><span>Tap a chair to drill down · + / – opens a branch</span></div>`
      + withPanel(`<div class="canvas" id="occ"><div class="zoom tree" id="oct" style="transform:scale(${O.zoom})"></div></div>`);
    drawTree(); panel();
    $('#ocl').onchange = e => { O.lens = e.target.value; drawTree(); };
    $('#ocv').querySelectorAll('[data-z]').forEach(b => b.onclick = () => { O.zoom = Math.max(.4, Math.min(1.6, O.zoom + (b.dataset.z === '+' ? .1 : -.1))); $('#oct').style.transform = `scale(${O.zoom})`; });
    $('#ocx').onclick = () => { O.col.clear(); drawTree(); };
    $('#ocy').onclick = () => { O.col = new Set(Object.values(O.m.chairs).filter(c => c.depth >= 2 && (c.children || []).length).map(c => c.id)); drawTree(); };
    $('#ocq').oninput = e => search(e.target.value);
    setTimeout(() => focusCard(O.sel || O.m.root, !O.sel), 50);
  }
  function heat(c) {
    let a = 0, col = '31,59,115';
    if (O.lens === 'load') { a = Math.min(.55, loadOf(c) / 120); }
    else if (O.lens === 'kra') { const k = kra(c.id); if (k) { col = k.done === k.need.length ? '29,122,74' : k.ch ? '200,16,46' : '201,162,39'; a = .22; } }
    else if (O.lens === 'review') { const r = O.rvBy[c.id] || []; if (r.length) { col = r.some(x => x.verdict === 'change') ? '200,16,46' : '47,98,201'; a = Math.min(.45, .15 + r.length * .08); } }
    else if (O.lens === 'gaps') { const n = (O.fBy[c.id] || []).filter(open).length; if (n) { col = '200,16,46'; a = Math.min(.5, .12 + n * .1); } }
    else if (O.lens === 'people') { col = c.filled === 'filled' ? '29,122,74' : c.filled === 'named' ? '201,162,39' : c.kind === 'external' ? '91,100,120' : '200,16,46'; a = .18; }
    return a ? `<span class="heat" style="background:rgba(${col},${a})"></span>` : '';
  }
  function card(c) {
    const p = pnames(c), nk = (c.children || []).length, g = (O.fBy[c.id] || []).filter(open).length, rv = (O.rvBy[c.id] || []).length, k = kra(c.id);
    const cls = (c.line === 'proposed' ? ' prop' : '') + (c.kind === 'external' ? ' ext' : '') + (!c.charter && c.kind === 'chair' ? ' nochar' : '') + (O.sel === c.id ? ' sel' : '');
    const bd = [c.kras && c.kras.length ? `<span class="${k && k.done === k.need.length ? 'ok' : 'w'}" title="Key result areas – ${k ? k.done + ' of ' + k.need.length + ' department reviews done' : ''}">KRA ${c.kras.length}</span>` : '',
      loadOf(c) ? `<span title="Processes this chair runs (A/R or R)">A/R ${loadOf(c)}</span>` : '', g ? `<span class="g" title="Open loose ends">! ${g}</span>` : '', rv ? `<span title="Review comments">💬 ${rv}</span>` : ''].join('');
    return `<div class="card${cls}" style="--dc:${dcol(c.dept)}" data-c="${E(c.id)}" title="${E(c.title + (p.length ? ' – ' + p.join(', ') : ''))}">${heat(c)}<span class="id">${E(c.charter || (c.kind === 'external' ? 'external' : c.kind === 'body' ? 'Board' : 'no charter'))}</span>
      <span class="t">${E(c.title)}</span><span class="dg">${dg(c)}</span><span class="p">${p.length ? E(p[0]) + (p.length > 1 ? ` +${p.length - 1}` : '') : c.kind === 'external' ? 'Partner firms' : '<i>not named</i>'}</span><div class="bd">${bd}</div>
      ${nk ? `<button class="tg" data-t="${E(c.id)}" title="${O.col.has(c.id) ? 'Show' : 'Hide'} the ${desc(c.id)} chairs below">${O.col.has(c.id) ? '+' : '–'}</button>` : ''}</div>`;
  }
  function li(id) {
    const c = C(id), kids = c.children || [];
    return `<li class="${c.line === 'proposed' ? 'prop' : ''}${O.col.has(id) ? ' col' : ''}">${card(c)}${kids.length ? `<ul>${kids.map(li).join('')}</ul>` : ''}</li>`;
  }
  function drawTree() {
    const t = $('#oct'); if (!t) return;
    t.innerHTML = `<ul>${li(O.m.root)}</ul>`;
    t.querySelectorAll('[data-t]').forEach(b => b.onclick = e => { e.stopPropagation(); const id = b.dataset.t; O.col.has(id) ? O.col.delete(id) : O.col.add(id); drawTree(); });
    t.querySelectorAll('[data-c]').forEach(el => el.onclick = () => select(el.dataset.c));
  }
  function search(v) {
    v = v.trim().toLowerCase();
    $('#oct').querySelectorAll('.card.hit').forEach(x => x.classList.remove('hit'));
    if (v.length < 2) return;
    const hits = Object.values(O.m.chairs).filter(c => [c.id, c.title, ...(c.aliases || []), ...pnames(c), c.charter || ''].join(' ').toLowerCase().includes(v)
      || (c.processes || []).some(p => p[0].toLowerCase() === v));
    hits.forEach(c => { let p = O.parent[c.id]; while (p) { O.col.delete(p); p = O.parent[p]; } });
    drawTree();
    hits.forEach(c => { const el = $(`#oct [data-c="${CSS.escape(c.id)}"]`); if (el) el.classList.add('hit'); });
    if (hits[0]) { focusCard(hits[0].id); }
    toast(hits.length ? `${hits.length} match${hits.length === 1 ? '' : 'es'}` : 'No chair matches');
  }
  function focusCard(id, instant) { const el = $(`#oct [data-c="${CSS.escape(id)}"]`), cv = $('#occ'); if (el && cv) { const r = el.getBoundingClientRect(), q = cv.getBoundingClientRect(); cv.scrollBy({ left: r.left - q.left - q.width / 2 + r.width / 2, top: r.top - q.top - 80, behavior: instant ? 'auto' : 'smooth' }); } }
  function select(id) {
    O.sel = id; if (!['overview', 'work', 'kra', 'docs', 'oct', 'gaps', 'review'].includes(O.ptab)) O.ptab = 'overview';
    history.replaceState(null, '', '#org/' + O.tab + '/' + id);
    document.querySelectorAll('.orgc .card.sel').forEach(x => x.classList.remove('sel'));
    document.querySelectorAll('.orgc .chip.on, .orgc .dcard.on').forEach(x => x.classList.remove('on'));
    const el = document.querySelector(`.orgc .card[data-c="${CSS.escape(id)}"]`); if (el) el.classList.add('sel');
    document.querySelectorAll(`.orgc .chip[data-sel="${CSS.escape(id)}"]`).forEach(x => x.classList.add('on'));
    panel();
  }

  /* ---------- drill-down panel ---------- */
  function panel() {
    const P = $('#ocp'); if (!P) return;
    const B = P.closest('.body'); if (B) B.classList.toggle('np', !isSel(O.sel));
    if (O.sel && dept(O.sel)) return pDept(P, dept(O.sel), B);
    if (O.sel && /^L:\d+$/.test(O.sel)) return pLevel(P, +O.sel.slice(2), B);
    if (!O.sel || !O.m.chairs[O.sel]) { P.classList.remove('open'); P.innerHTML = '<div class="empty">Tap a chair to see its reporting line and evidence, the people in it, the processes it runs, its KRAs and documents, what the Oct-2026 chart said, its loose ends and the review comments.</div>'; return; }
    const c = C(O.sel), g = O.fBy[c.id] || [], rv = O.rvBy[c.id] || [], oct = c.oct || [];
    P.classList.add('open');
    const PT = [['overview', 'Overview'], ['work', 'Work', (c.processes || []).length], ['kra', 'KRAs', (c.kras || []).length], ['docs', 'Documents', Object.values(c.docs || {}).reduce((n, v) => n + v.length, 0)],
      ['oct', 'Oct-2026', oct.length], ['gaps', 'Loose ends', g.filter(open).length], ['review', 'Review', rv.length]];
    P.innerHTML = `<div class="ph"><button class="x" id="ocpx">Close</button><span class="tag" style="background:${dcol(c.dept)};color:#fff">${E(dname(c.dept))}</span>${c.charter ? `<a class="tag" href="#documents/${E(c.charter)}">${E(c.charter)}</a>` : `<span class="tag ${c.kind === 'chair' ? 'w' : 'm'}">${c.kind === 'external' ? 'external partners' : c.kind === 'body' ? 'governing body' : 'no position charter yet'}</span>`}
        <h2>${E(c.title)}</h2><div class="ptabs">${PT.map(([k, l, n]) => `<button data-p="${k}" class="${k === O.ptab ? 'on' : ''}">${E(l)}${n ? `<span class="n">${n}</span>` : ''}</button>`).join('')}</div></div><div class="pb" id="ocpb"></div>`;
    P.querySelectorAll('[data-p]').forEach(b => b.onclick = () => { O.ptab = b.dataset.p; panel(); });
    $('#ocpx').onclick = () => { O.sel = null; P.classList.remove('open'); if (B) B.classList.add('np'); document.querySelectorAll('.orgc .card.sel').forEach(x => x.classList.remove('sel')); history.replaceState(null, '', '#org/' + O.tab); };
    ({ overview: pOverview, work: pWork, kra: pKra, docs: pDocs, oct: pOct, gaps: pGaps, review: pReview }[O.ptab] || pOverview)(c, $('#ocpb'));
  }
  const chairLink = id => O.m.chairs[id] ? `<a href="javascript:void 0" data-sel="${E(id)}">${E(C(id).title)}</a>` : dept(id) ? `<a href="javascript:void 0" data-sel="${E(id)}">${E(dept(id).name)}</a>` : E(id);
  const headOf = h => { const [d, u] = String(h).split(':'), D = dept(d); return D ? (u ? `${E(((D.units || []).find(x => x.id === h) || {}).name || u)} (${chairLink(d)})` : chairLink(d)) : E(h); };
  const bindSel = el => el.querySelectorAll('[data-sel]').forEach(a => a.onclick = e => { if (e) e.stopPropagation(); if (O.tab === 'chart' && O.m.chairs[a.dataset.sel]) { let p = O.parent[a.dataset.sel]; while (p) { O.col.delete(p); p = O.parent[p]; } drawTree(); focusCard(a.dataset.sel); } select(a.dataset.sel); });
  const srcTag = i => i.src === 'stated' ? `<span class="tag ok">stated ${E(i.as_of || '')}</span>` : i.src === 'company profile' ? '<span class="tag ok">company profile</span>' : `<span class="tag w">Oct-2026 chart – confirm</span>`;
  function pOverview(c, el) {
    const k = kra(c.id), kk = (O.m.kra || {})[c.charter || ''] || {};
    el.innerHTML = `<dl class="kv"><dt>Designation</dt><dd><a href="javascript:void 0" data-sel="L:${c.level}">${E(c.designation || '–')}</a> <span class="mut small">· level ${c.level < 99 ? c.level + ' – ' + E(c.level_name || '') : 'external'}</span>${c.alt_designation ? ` <span class="tag m">or ${E(c.alt_designation)}</span>` : ''}</dd>
        <dt>Department</dt><dd>${(c.departments || []).map(chairLink).join(' + ') || '–'}${c.unit ? ` <span class="mut small">· unit ${E(c.unit)}</span>` : ''}</dd>
        ${(c.heads || []).length ? `<dt>Heads</dt><dd>${c.heads.map(headOf).join(' · ')}</dd>` : ''}
        ${(c.postings || []).length ? `<dt>Postings</dt><dd>${c.postings.map(x => `${E(x.place)}: ${x.name ? E(x.name) + ' ' + srcTag(x) : '<span class="tag r">vacant</span>'}`).join('<br>')}</dd>` : ''}
        <dt>Reports to</dt><dd>${c.parent ? chairLink(c.parent) + (c.line === 'proposed' ? ' <span class="tag w">proposed</span>' : '') : 'Top of the company'}</dd>
        <dt>Direct reports</dt><dd>${(c.children || []).map(chairLink).join(' · ') || 'None'}</dd>
        <dt>People</dt><dd>${(c.incumbents || []).map(i => `${E(i.name)}${i.posting ? ' <span class="mut small">– ' + E(i.posting) + '</span>' : ''}${i.title ? ' <span class="mut small">(' + E(i.title) + ')</span>' : ''} ${srcTag(i)}${i.status === 'acting' || i.status === 'interim' ? ` <span class="tag m">${E(i.status)}</span>` : ''}`).join('<br>') || (c.kind === 'external' ? 'Partner firms under a Business Associate Agreement' : '<span class="tag r">not named in any source</span>')}</dd>
        <dt>Reviewed by</dt><dd>${E(deptName(c.review_dept))}${k ? ` · KRAs: ${k.need.map((d, i) => `<span class="tag ${k.st[i] === 'ok' ? 'ok' : k.st[i] === 'ch' ? 'r' : 'w'}">${E(deptName(d))} ${k.st[i] === 'ok' ? '✓' : k.st[i] === 'ch' ? 'changes' : 'to review'}</span>`).join('')}` : ''}</dd>
        ${c.book ? `<dt>Role book</dt><dd><a href="#books/${E(c.book)}">Read the role book</a></dd>` : ''}
        ${c.training ? `<dt>Joining</dt><dd>${(c.sign_docs || []).length} documents to sign · training: ${E(c.training)}</dd>` : ''}</dl>
      <div class="grp">Why the line is drawn here</div>${(c.reports || []).map(r => `<div class="ev ${E(r.src)}"><b>${E(LINE[r.type] || r.type)} → ${E((C(r.to) || {}).title || r.to)}</b> · ${r.src === 'doc' ? `<a href="#documents/${E(r.ref)}">${E(r.ref)}</a>` : E(r.ref)}<br>“${E(r.quote)}”</div>`).join('') || '<p class="mut small">No document or statement places this chair yet.</p>'}
      <div class="grp">Purpose</div><p style="font-size:13px">${E(c.purpose || '–')}</p>
      ${(c.notes || []).map(n => `<div class="note">${E(n)}</div>`).join('')}`;
    bindSel(el);
  }
  function pWork(c, el) {
    const P = c.processes || [], G = [['Runs', p => ['A/R', 'R', 'S'].includes(p[1])], ['Approves / accountable', p => p[1] === 'A'], ['Consulted', p => p[1] === 'C'], ['Informed', p => p[1] === 'I']];
    el.innerHTML = P.length ? `<p class="small mut">From the process maps and RACI tables of the controlled documents.</p>` + G.map(([l, f]) => { const L = P.filter(f); return L.length ? `<div class="grp">${E(l)} (${L.length})</div>` + L.map(p => `<div class="li"><span class="rl ${LET[p[1]] ? LET[p[1]][1] : ''}" title="${E(LET[p[1]] ? LET[p[1]][2] : '')}">${E(LET[p[1]] ? LET[p[1]][0] : p[1])}</span><span class="d"><a href="#documents/${E(p[0])}">${E(p[0])}</a></span><span>${E(T(p[0]))} <span class="mut small">· ${p[2]} step${p[2] === 1 ? '' : 's'}</span></span></div>`).join('') : ''; }).join('')
      : '<p class="mut">No process map or RACI table names this chair yet (see Loose ends).</p>';
  }
  function pKra(c, el) {
    if (!c.kras || !c.kras.length) { el.innerHTML = '<p class="mut">No key result areas yet – they are written into the position charter once it exists and its scope is confirmed.</p>' + (c.kpis && c.kpis.length ? '<div class="grp">KPIs</div><ol>' + c.kpis.map(p => `<li>${E(p.text)}</li>`).join('') + '</ol>' : ''); return; }
    el.innerHTML = c.kras.map(k => `<div class="li"><span class="rl AR">${k.n}</span><span><b>${E(k.title)}</b><br><span class="small">${E(k.desc)}</span><br>${k.kpis.map(n => { const p = c.kpis.find(x => x.n === n); return `<span class="tag" title="${E(p ? p.text : '')}">KPI ${n}</span>`; }).join('')}</span></div>`).join('')
      + '<div class="grp">KPIs</div>' + c.kpis.map(p => `<div class="li"><span class="rl">${p.n}</span><span class="small">${E(p.text)}</span></div>`).join('')
      + `<div class="note">Written into ${E(c.charter)} on 24-Dec-2026 and sent to ${E(deptName(c.review_dept))} for review. Measured by monthly check-ins and the annual appraisal (HR-008).</div>`;
  }
  function pDocs(c, el) {
    const L = { role: 'Charters', processes: 'Processes it runs', approvals: 'Approvals', department: 'Department policies and procedures', forms: 'Forms and checklists', related: 'Related documents' };
    const rows = Object.entries(L).filter(([k]) => (c.docs || {})[k] && c.docs[k].length);
    el.innerHTML = rows.length ? rows.map(([k, l]) => `<div class="grp">${E(l)} (${c.docs[k].length})</div>` + c.docs[k].slice(0, 60).map(i => `<div class="li"><span class="d"><a href="#documents/${E(i)}">${E(i)}</a></span><span>${E(T(i))}</span></div>`).join('') + (c.docs[k].length > 60 ? `<p class="small mut">+${c.docs[k].length - 60} more – see the role book.</p>` : '')).join('')
      : `<p class="mut">${c.charter ? 'No documents listed.' : 'Documents follow once the position charter exists.'}</p>` + ((c.processes || []).length ? `<p class="small">This chair is named in ${(c.processes || []).length} documents – see Work.</p>` : '');
  }
  function pOct(c, el) {
    const oc = c.oct || [];
    if (!oc.length) { el.innerHTML = `<p class="mut">This chair was not in the Oct-2026 chart${c.charter ? ' – it is new since then' : ''}.</p>`; return; }
    el.innerHTML = '<div class="note">The Oct-2026 chart is a design reference. Grades, levels and spend limits below are not in any controlled document yet; GOV-002 (Delegation of Authority) is the controlled source for approvals.</div>' + oc.map(o => {
      const tr = (O.m.tracks || {})[o.track] || null;
      const dr = (o.decision_rights || []).map(([k, v]) => `<div class="ev ${k === 'escalate' ? 'proposal' : ''}">${E(v)}</div>`).join('');
      return `<div class="oct"><h4>${E(o.title)} <span class="rel ${E(REL[o.relation] || '')}">${E(o.relation)}</span></h4><div class="small">${E(o.person || '')}${o.vacant ? ' · <span class="tag r">vacant / count unknown</span>' : ''} · reported to ${E(o.reports_to || '–')} · ${E(o.grade || '')} · ${E(o.track || '')} track</div>
        <p class="small" style="margin:6px 0"><b>Now:</b> ${E(o.note)}</p>
        ${o.purpose ? `<p class="small mut">${E(o.purpose)}</p>` : ''}
        ${(o.accountabilities || []).length ? `<div class="grp">Accountabilities</div><ul class="small">${o.accountabilities.map(a => `<li>${E(a)}</li>`).join('')}</ul>` : ''}
        ${(o.tasks || []).length ? `<div class="grp">Tasks</div><ul class="small">${o.tasks.map(t => `<li>${E(t.task)}${t.sub && t.sub.length ? `<ul>${t.sub.map(s => `<li>${E(s)}</li>`).join('')}</ul>` : ''}</li>`).join('')}</ul>` : ''}
        ${(o.kpis || []).length ? `<div class="grp">KPIs</div><ul class="small">${o.kpis.map(a => `<li>${E(a)}</li>`).join('')}</ul>` : ''}
        ${dr ? `<div class="grp">Decision rights (Oct-2026 proposal)</div>${dr}` : ''}
        ${(o.risks || []).length ? `<div class="grp">Risk and mitigation</div>${o.risks.map(r => `<div class="ev proposal"><b>${E(r.risk)}</b><br>${E(r.mitigation)}</div>`).join('')}` : ''}
        ${(o.notes || []).map(n => `<div class="note">${E(n)}</div>`).join('')}
        ${tr ? `<details><summary class="small"><b>Levels L1–L5 – ${E(tr.name)} track</b> (${E(tr.meta)})</summary><table class="t"><thead><tr><th>Level</th><th>Must demonstrate</th><th>Qualification</th><th>Experience</th><th>Certification</th><th>Test</th></tr></thead><tbody>${tr.levels.map(l => `<tr><td><b>${E(l.level)}</b></td><td>${E(l.demonstrate)}</td><td>${E(l.qualification)}</td><td>${E(l.experience)}</td><td>${E(l.certification)}</td><td>${E(l.test)}</td></tr>`).join('')}</tbody></table>
          <div class="small"><b>Knowledge test:</b> ${E((tr.knowledge || []).join('; '))}</div><div class="small"><b>Psychometric:</b> ${E((tr.psychometric || []).join('; '))}</div></details>` : ''}</div>`; }).join('');
  }
  function findHtml(f) {
    return `<div class="find ${E(f.sev)}${open(f) ? '' : ' done'}"><h4>${E(f.title)} <span class="tag ${open(f) ? (f.sev === 'High' ? 'r' : 'w') : 'ok'}">${E(f.status)}</span></h4>
      <div class="small">${E(f.evidence)}</div><div class="small" style="margin-top:4px"><b>Fix:</b> ${E(f.fix)}</div>
      <div class="small mut" style="margin-top:4px">${f.chairs && f.chairs.length ? 'Chairs: ' + f.chairs.map(chairLink).join(', ') + ' · ' : ''}Owner: ${E((C(f.owner) || {}).title || f.owner)}${f.docs && f.docs.length ? ' · Documents: ' + f.docs.slice(0, 12).map(d => `<a href="#documents/${E(d)}">${E(d)}</a>`).join(', ') + (f.docs.length > 12 ? ' …' : '') : ''} · ${E(f.id)}</div>
      <div style="margin-top:6px"><a href="javascript:void 0" data-rvf="${E(f.id)}" class="small">Comment on this</a>${(O.rvBy[f.id] || []).length ? ` · 💬 ${(O.rvBy[f.id] || []).length}` : ''}</div></div>`;
  }
  function pGaps(c, el) {
    const L = O.fBy[c.id] || [];
    el.innerHTML = L.length ? L.map(findHtml).join('') : '<p class="mut">No loose ends for this chair.</p>';
    bindSel(el); bindRvf(el);
  }
  function bindRvf(el) { el.querySelectorAll('[data-rvf]').forEach(a => a.onclick = () => rvBox(a.dataset.rvf, a.closest('.find'))); }
  function rvForm(node) {
    return `<div class="rv"><div class="vb">${[['ok', '✓ Looks right'], ['comment', '💬 Comment'], ['change', '✎ Needs a change']].map(([k, l]) => `<button data-v="${k}" class="${O.rv === k ? 'on' : ''}">${l}</button>`).join('')}</div>
      <textarea id="ocrt" placeholder="What should change, or what is right? e.g. the reporting line, the people, the KRAs, a missing chair"></textarea><div class="row" style="margin-top:6px"><span class="sp"></span><button class="btn sm" id="ocrs">Save</button></div></div>`;
  }
  function bindRv(el, node, after) {
    el.querySelectorAll('[data-v]').forEach(b => b.onclick = () => { O.rv = b.dataset.v; el.querySelectorAll('[data-v]').forEach(x => x.classList.toggle('on', x === b)); });
    $('#ocrs', el).onclick = async () => {
      const t = $('#ocrt', el).value.trim();
      if (O.rv !== 'ok' && t.length < 3) return toast('Please add a comment');
      $('#ocrs', el).disabled = true;
      try { await rpc('gq_org_review_save', { p_k: S.k, p_node: node, p_verdict: O.rv, p_comment: t }); toast('Saved – thank you'); await load(true); after(); }
      catch (e) { toast(e.message, 5000); $('#ocrs', el).disabled = false; }
    };
  }
  function rvList(node) {
    return (O.rvBy[node] || []).map(r => `<div class="rvi"><span class="tag ${r.verdict === 'ok' ? 'ok' : r.verdict === 'change' ? 'r' : ''}">${r.verdict === 'ok' ? 'looks right' : r.verdict === 'change' ? 'needs a change' : 'comment'}</span> <b>${E(r.by)}</b> <span class="mut small">${E(when(r.at))}</span>${r.comment ? `<div style="margin-top:4px">${E(r.comment)}</div>` : ''}</div>`).join('') || '<p class="small mut">No comments yet.</p>';
  }
  function pReview(c, el) {
    el.innerHTML = `<p class="small mut">Is this chair right – its title, reporting line, the people in it, its KRAs and processes? Your comment goes to the Governance Office with the chart version it refers to.</p>${rvForm(c.id)}<div class="grp">Comments</div>${rvList(c.id)}`;
    bindRv(el, c.id, () => { if (O.tab === 'chart') drawTree(); panel(); });
  }
  function rvBox(node, host) {
    let b = host.querySelector('.rvbox'); if (b) { b.remove(); return; }
    b = document.createElement('div'); b.className = 'rvbox'; b.innerHTML = rvForm(node) + rvList(node); host.appendChild(b);
    bindRv(b, node, () => view());
  }


  /* ---------- structure: departments with the designations inside them ---------- */
  const who = id => { const c = C(id); if (!c) return ''; const p = pnames(c), i0 = (c.incumbents || [])[0] || {}; return p.length ? E(p[0]) + (i0.status === 'to-confirm' ? ' <span class="mut small">(Oct-2026 – to confirm)</span>' : '') + (p.length > 1 ? ` +${p.length - 1}` : '') : c.kind === 'external' ? 'partner firms' : '<i>no holder</i>'; };
  const chip = id => `<span class="chip${(O.fBy[id] || []).some(open) ? ' gx' : ''}${O.sel === id ? ' on' : ''}" data-sel="${E(id)}" title="${E(C(id).title)} – ${E(C(id).designation)}">${E(C(id).title)}<span class="n">${who(id)}</span></span>`;
  function headLine(d) {
    const h = d.head && C(d.head);
    const main = h ? `${chairLink(d.head)} – ${d.head_person ? E(d.head_person) : '<span class="tag r">no holder</span>'}` : '<span class="mut">units below</span>';
    const act = d.acting ? `<div class="act">Run by ${chairLink(d.acting.chair)}${d.acting.person ? ' – ' + E(d.acting.person) : ''} <span class="tag ${d.acting.src === 'stated' ? 'ok' : 'm'}">${d.acting.src === 'stated' ? 'stated ' + E(d.acting.as_of || '') : 'by charter'}</span></div>` : '';
    return `<div class="hd"><span class="k">Head</span> ${main}${act}</div>`;
  }
  function deptCard(d) {
    const ppl = new Set(d.chairs.flatMap(i => pnames(C(i)))).size, gx = d.chairs.reduce((n, i) => n + (O.fBy[i] || []).filter(open).length, 0);
    return `<div class="dcard${O.sel === d.id ? ' on' : ''}" style="--dc:${dcol(d.id)}"><div class="dh" data-sel="${E(d.id)}"><b>${E(d.name)}</b><span class="mut small">${E(d.id)} · ${d.chairs.length} position${d.chairs.length === 1 ? '' : 's'} · ${ppl} people${gx ? ` · <span style="color:#c8102e">${gx} open</span>` : ''}</span></div>
      ${headLine(d)}
      ${(d.units || []).map(u => `<div class="unit"><span class="k">Unit</span> <b>${E(u.name)}</b> – ${chairLink(u.head)}${u.head_person ? ' – ' + E(u.head_person) : ''}</div>`).join('')}
      <div class="ladder">${(d.ladder || []).map(l => `<div class="lv"><span class="ln" data-sel="L:${l.level}" title="Designation level ${l.level}">${E(l.name)}</span><span class="ps">${l.chairs.map(chip).join('')}</span></div>`).join('')}</div></div>`;
  }
  function vStructure() {
    const D = O.m.departments || [], top = ['BOARD', 'PC-001', 'PC-002'].filter(i => C(i));
    const offices = Object.values(O.m.chairs).filter(c => c.level >= 3 && c.level <= 7 && (c.heads || []).length).sort((a, b) => a.level - b.level || a.title.localeCompare(b.title));
    $('#ocv').innerHTML = withPanel(`<div class="lead">${top.map(i => `<div class="lc" data-sel="${E(i)}" style="--dc:${dcol(C(i).dept)}"><b>${E(C(i).title)}</b><span>${who(i)}</span></div>`).join('<span class="ar">→</span>')}</div>
      <div class="leadrow"><span class="k">Department heads</span>${offices.map(c => `<span class="chip" data-sel="${E(c.id)}">${E(c.title)}<span class="n">${who(c.id)} · heads ${(c.heads || []).length}</span></span>`).join('')}</div>
      <div class="note">${E(O.m.ladder_rule || '')}</div>
      <div class="dgrid">${D.map(deptCard).join('')}</div>`);
    bindSel($('#ocv')); panel();
  }
  /* ---------- departments × designations ---------- */
  function vMatrix() {
    const D = O.m.departments || [], L = (O.m.designations || []).filter(l => l.chairs.length);
    $('#ocv').innerHTML = withPanel(`<p class="small mut">Rows are designation levels, columns are departments. A position in two departments shows in both columns. Tap a heading or a position.</p>
      <div class="mxw"><table class="mx"><thead><tr><th class="c0">Designation level</th>${D.map(d => `<th data-sel="${E(d.id)}" style="--dc:${dcol(d.id)}">${E(d.name)}</th>`).join('')}</tr></thead>
      <tbody>${L.map(l => `<tr><th class="c0" data-sel="L:${l.level}"><b>${E(l.name)}</b><span class="mut small">L${l.level}</span></th>${D.map(d => { const cs = l.chairs.filter(i => (C(i).departments || [C(i).dept]).includes(d.id)); return `<td>${cs.map(chip).join('')}</td>`; }).join('')}</tr>`).join('')}</tbody></table></div>`);
    bindSel($('#ocv')); panel();
  }
  /* ---------- people ---------- */
  function vPeople() {
    const all = O.m.people || [], f = O.pf, L = all.filter(p => f === 'all' || (f === 'ok' ? p.confirmed : !p.confirmed));
    $('#ocv').innerHTML = withPanel(`<div class="bar">${[['all', `All (${all.length})`], ['ok', `Stated by Shantanu / company profile (${all.filter(p => p.confirmed).length})`], ['tc', `From the Oct-2026 chart – to confirm (${all.filter(p => !p.confirmed).length})`]].map(([k, l]) => `<button class="b${k === f ? ' on' : ''}" data-pf="${k}" style="${k === f ? 'background:#1f3b73;color:#fff' : ''}">${E(l)}</button>`).join('')}</div>
      <div class="note">A person's designation stays with the person when they move departments (e.g. AVP: Operations → Business Excellence → + HR). Names from the Oct-2026 chart are shown for HR to confirm – tap the position and use Review → “Looks right”.</div>
      <table class="t pp"><thead><tr><th>Person</th><th>Designation</th><th>Department(s)</th><th>Heads / runs</th><th>Position · posting</th><th>Reports to</th><th>Source</th></tr></thead><tbody>
      ${L.map(p => { const c0 = C(p.positions[0]); return `<tr data-sel="${E(p.positions[0])}"><td><b>${E(p.name)}</b></td><td>${E(p.designation)}</td>
        <td>${[...new Set(p.positions.flatMap(i => (C(i).departments || []).map(d => { const u = C(i).unit && ((dept(d) || {}).units || []).find(x => x.id === d + ':' + C(i).unit); return u ? u.name : dname(d); })))].map(E).join(', ')}</td>
        <td>${[...p.heads.map(headOf), ...p.runs.map(d => 'runs ' + chairLink(d))].join('<br>') || '–'}</td>
        <td>${p.positions.map(i => E(C(i).title)).join('<br>')}${p.postings.length ? '<br><span class="mut small">' + p.postings.map(E).join('<br>') + '</span>' : ''}</td>
        <td>${E((p.reports_to || []).join(', ') || '–')}</td><td>${p.confirmed ? '<span class="tag ok">stated</span>' : '<span class="tag w">Oct-2026 – confirm</span>'}</td></tr>`; }).join('')}</tbody></table>`);
    $('#ocv').querySelectorAll('[data-pf]').forEach(b => b.onclick = () => { O.pf = b.dataset.pf; vPeople(); });
    $('#ocv').querySelectorAll('tr[data-sel]').forEach(r => r.onclick = e => { if (e.target.closest('a')) return; select(r.dataset.sel); });
    bindSel($('#ocv')); panel();
  }
  /* ---------- department and designation panels ---------- */
  function pShell(P, B, tag, title, tabs, cur) {
    P.classList.add('open');
    P.innerHTML = `<div class="ph"><button class="x" id="ocpx">Close</button>${tag}<h2>${title}</h2><div class="ptabs">${tabs.map(([k, l, n]) => `<button data-q="${k}" class="${k === cur ? 'on' : ''}">${E(l)}${n ? `<span class="n">${n}</span>` : ''}</button>`).join('')}</div></div><div class="pb" id="ocpb"></div>`;
    $('#ocpx').onclick = () => { O.sel = null; P.classList.remove('open'); if (B) B.classList.add('np'); document.querySelectorAll('.orgc .on[data-sel],.orgc .card.sel').forEach(x => x.classList.remove('on', 'sel')); history.replaceState(null, '', '#org/' + O.tab); };
    return $('#ocpb');
  }
  function pDept(P, d, B) {
    const F = (O.m.findings || []).filter(f => (f.chairs || []).some(i => d.chairs.includes(i)) || (f.docs || []).includes(d.id)), rv = O.rvBy[d.id] || [];
    O.dtab = ['ov', 'docs', 'gaps', 'review'].includes(O.dtab) ? O.dtab : 'ov';
    const el = pShell(P, B, `<span class="tag" style="background:${dcol(d.id)};color:#fff">Department</span><a class="tag" href="#documents/${E(d.id)}">${E(d.id)}</a>`, E(d.name),
      [['ov', 'Overview'], ['docs', 'Documents'], ['gaps', 'Loose ends', F.filter(open).length], ['review', 'Review', rv.length]], O.dtab);
    P.querySelectorAll('[data-q]').forEach(b => b.onclick = () => { O.dtab = b.dataset.q; panel(); });
    if (O.dtab === 'ov') {
      el.innerHTML = `${headLine(d)}${d.lead ? `<div class="hd"><span class="k">Leads day to day</span> ${chairLink(d.lead)} – ${who(d.lead)}</div>` : ''}
        ${(d.units || []).map(u => `<div class="unit"><span class="k">Unit</span> <b>${E(u.name)}</b> – ${chairLink(u.head)}${u.head_person ? ' – ' + E(u.head_person) : ''}<br><span class="small">${u.chairs.map(chairLink).join(' · ')}</span></div>`).join('')}
        ${d.note ? `<div class="note">${E(d.note)}</div>` : ''}${d.acting ? `<div class="note">${E(d.acting.note)}</div>` : ''}
        <div class="grp">Designations in this department</div>
        ${(d.ladder || []).map(l => `<div class="li"><span class="rl" title="level">${l.level < 99 ? 'L' + l.level : 'ext'}</span><span><b>${E(l.name)}</b><br>${l.chairs.map(i => `${chairLink(i)} <span class="mut small">${who(i)}</span>`).join('<br>')}</span></div>`).join('')}
        <div class="grp">Reviewed by</div><p class="small">${E(deptName(d.review_dept))}</p>`;
    } else if (O.dtab === 'docs') {
      const n = d.docs || {};
      el.innerHTML = `<p class="small">${Object.entries(n).filter(([, v]) => v).map(([k, v]) => `${v} ${E(k)}`).join(' · ') || 'No documents listed.'}</p>
        <p><a href="#documents/${E(d.id)}">Open the department charter</a> · <a href="#books/dept_${E(d.id)}">Read the department book</a></p>`;
    } else if (O.dtab === 'gaps') {
      el.innerHTML = F.length ? F.map(findHtml).join('') : '<p class="mut">No loose ends for this department.</p>'; bindRvf(el);
    } else {
      el.innerHTML = `<p class="small mut">Is this department right – its head, units and the designations in it?</p>${rvForm(d.id)}<div class="grp">Comments</div>${rvList(d.id)}`;
      bindRv(el, d.id, () => panel());
    }
    bindSel(el);
  }
  function pLevel(P, n, B) {
    const l = lvl(n) || { name: 'Level ' + n, chairs: [], designations: [], oct_grades: [] };
    const el = pShell(P, B, `<span class="tag">Designation level ${n}</span>`, E(l.name), [['ov', 'Positions', l.chairs.length]], 'ov');
    el.innerHTML = `<p class="small">Designations at this level: ${(l.designations || []).map(E).join(', ')}.${(l.oct_grades || []).length ? ` Oct-2026 seat grades used: ${l.oct_grades.map(E).join(', ')} (reference only).` : ''}</p>
      ${l.chairs.map(i => `<div class="li"><span class="d" style="min-width:90px">${E(dname(C(i).dept))}</span><span>${chairLink(i)}<br><span class="mut small">${who(i)}</span></span></div>`).join('') || '<p class="mut">No position at this level.</p>'}`;
    bindSel(el);
  }

  /* ---------- departments (older view) ---------- */
  function vDepts() {
    const D = [{ id: 'CH-001', name: 'Board & Corporate Secretariat', title: 'Board of Directors, Chairman, Company Secretary', head: 'PC-001', chairs: Object.keys(O.m.chairs).filter(i => C(i).dept === 'CH-001') }, ...O.m.departments.filter(d => d.id !== 'CH-001')];
    $('#ocv').innerHTML = withPanel(`<div class="grid">${D.map(d => { const ch = d.chairs || [], kr = ch.map(kra).filter(Boolean), g = ch.reduce((n, i) => n + (O.fBy[i] || []).filter(open).length, 0);
      return `<div class="box" style="--dc:${dcol(d.id)}"><h3>${E(d.name)}</h3><div class="m">${E(d.title || '')}</div>
        <div class="m" style="margin-top:4px">Head: ${d.head && O.m.chairs[d.head] ? chairLink(d.head) + (pnames(C(d.head))[0] ? ' – ' + E(pnames(C(d.head))[0]) : '') : '–'}${d.review_dept ? ' · reviewed by ' + E(deptName(d.review_dept)) : ''}</div>
        <div style="margin-top:6px">${ch.map(i => `<span class="chip" data-sel="${E(i)}">${E(C(i).title)}<span class="n">${E(pnames(C(i))[0] || '')}</span></span>`).join('') || '<span class="small mut">No chair has a position charter here.</span>'}</div>
        <div class="m" style="margin-top:6px">${d.docs ? `${(d.docs.department || 0) + (d.docs.charter || 0)} policies & charters · ${d.docs.forms || 0} forms · ` : ''}${kr.length ? `KRA reviews ${kr.reduce((n, k) => n + k.done, 0)}/${kr.reduce((n, k) => n + k.need.length, 0)} · ` : ''}${g ? `<span style="color:#c8102e">${g} loose end${g === 1 ? '' : 's'}</span>` : 'no loose ends'}</div></div>`; }).join('')}</div>`);
    bindSel($('#ocv')); panel();
  }

  /* ---------- places ---------- */
  function vPlaces() {
    const R = O.m.regions || [];
    $('#ocv').innerHTML = withPanel(`<div class="note">Regions and places come from the Oct-2026 chart and Shantanu's Dec-2026 statements – every line says its source. The branch register is still needed to complete this view.</div>
      <div class="grid">${R.map(r => `<div class="box" style="--dc:${r.vacant ? '#c8102e' : '#1f3b73'}"><h3>${E(r.name)}</h3><div class="m">${E(r.states)}</div>
        <div class="m" style="margin-top:4px">Regional head: ${r.head ? E(r.head) + ` <span class="tag ${/stated/.test(r.head_src || '') ? 'ok' : 'w'}">${E(r.head_src || '')}${/Oct/.test(r.head_src || '') ? ' – confirm' : ''}</span>` : `<span class="tag r">vacant (${E(r.head_src || 'no source')})</span>`} · chair ${chairLink(r.chair)}</div>
        ${(r.places || []).map(p => `<div class="li"><span class="tag ${p.model === 'Business Associate' ? 'm' : /COCO|Crux Branch/.test(p.model) ? 'ok' : ''}">${p.model === 'Business Associate' ? 'Business Associate' : /COCO|Crux Branch/.test(p.model) ? 'Crux Branch' : 'Unit'}</span><span><b>${E(p.place)}</b> – ${E(p.model)}${p.head ? `<br><span class="small">${E(p.head)}</span>` : ''}<br><span class="small mut">${E(p.src)}</span></span></div>`).join('')}</div>`).join('')}</div>`);
    bindSel($('#ocv')); panel();
  }

  /* ---------- analyse ---------- */
  function bars(title, rows, max, cls) {
    max = max || Math.max(1, ...rows.map(r => r[1]));
    return `<div class="bars"><h3>${E(title)}</h3>${rows.map(([l, n, id, tip]) => `<div class="brow" ${id ? `data-sel="${E(id)}"` : ''} title="${E(tip || '')}"><span>${E(l)}</span><span class="bk"><i class="${cls || ''}" style="width:${100 * n / max}%"></i></span><b>${n}</b></div>`).join('') || '<p class="small mut">None.</p>'}</div>`;
  }
  function vAnalyse() {
    const CC = Object.values(O.m.chairs), st = O.m.stats, F = O.m.findings || [], kr = CC.map(c => kra(c.id)).filter(Boolean);
    const byType = {}; F.filter(open).forEach(f => byType[f.cls] = (byType[f.cls] || 0) + 1);
    const TN = { O1: 'Chair without a position charter', O2: 'Reporting line not stated', O3: 'Documents disagree', O4: 'No process names the chair', O5: 'Old title in documents', O8: 'Department without a charter', O9: 'Lane not matching a chair', O10: 'RACI column without a role', O11: 'Oct-2026 chair with no place', O12: 'Salary day against the statute', O13: 'Law quoted wrongly' };
    const dk = {}; CC.forEach(c => { const k = kra(c.id); if (!k) return; k.need.forEach((d, i) => { dk[d] = dk[d] || [0, 0]; dk[d][1]++; if (k.st[i] === 'ok') dk[d][0]++; }); });
    $('#ocv').innerHTML = withPanel(`<div class="tiles">${[[st.chairs, 'chairs in the chart'], [st.with_charter, 'with a position charter'], [st.stated_lines, 'reporting lines stated'], [st.proposed_lines, 'lines proposed for review'],
        [st.filled + st.named, 'chairs with a named person'], [st.unknown, 'chairs with nobody named'], [st.depth, 'levels below the Board'], [F.filter(open).length, 'open loose ends'],
        [`${kr.reduce((n, k) => n + k.done, 0)}/${kr.reduce((n, k) => n + k.need.length, 0)}`, 'KRA reviews done'], [(O.m.reviews || []).length, 'org review comments']].map(([n, l]) => `<div class="tile"><b>${E(n)}</b><span>${E(l)}</span></div>`).join('')}</div>
      <div class="two">${bars('Span of control – direct reports', CC.filter(c => (c.children || []).length).sort((a, b) => b.children.length - a.children.length).slice(0, 10).map(c => [c.title, c.children.length, c.id]))}
        ${bars('Process load – processes run (A/R + R)', CC.filter(loadOf).sort((a, b) => loadOf(b) - loadOf(a)).slice(0, 12).map(c => [c.title, loadOf(c), c.id, `A/R ${c.raci.AR} · R ${c.raci.R} · A ${c.raci.A} · C ${c.raci.C} · I ${c.raci.I}`]))}
        ${bars('Chairs per department', [{ id: 'CH-001', name: 'Board & Corporate Secretariat' }, ...O.m.departments.filter(d => d.id !== 'CH-001')].map(d => [d.name, CC.filter(c => c.dept === d.id).length]).filter(r => r[1]).sort((a, b) => b[1] - a[1]))}
        ${bars('Open loose ends by type', Object.entries(byType).sort((a, b) => b[1] - a[1]).map(([k, n]) => [TN[k] || k, n]), 0, 'r')}
        ${bars('KRA reviews done by department', Object.entries(dk).map(([d, [a, b]]) => [`${deptName(d)} (${a}/${b})`, a]), Math.max(1, ...Object.values(dk).map(x => x[1])), 'ok')}
        ${bars('Chairs with nobody named', CC.filter(c => c.filled === 'unknown').map(c => [c.title, (c.raci && loadOf(c)) || 0, c.id, 'Bar = processes it runs']).sort((a, b) => b[1] - a[1]).slice(0, 12))}</div>`);
    bindSel($('#ocv')); panel();
  }

  /* ---------- Oct-2026 vs now ---------- */
  function vCompare() {
    const X = O.m.compare, s = X.summary, t2id = {}; X.rows.forEach(r => t2id[r.oct_title] = r);
    const nowOf = title => { const r = t2id[title]; return r && r.to.length ? r.to.map(chairLink).join(' / ') : '<span class="tag r">no chair</span>'; };
    $('#ocv').innerHTML = withPanel(`<div class="tiles">${[[s.oct_chairs, 'chairs in Oct-2026'], [s.tool_charters, 'position charters now'], [s.tool_departments, 'department charters now'], [s.mapped, 'Oct chairs found in the tool'], [s.missing, 'Oct chairs with no charter'], [s.new, 'chairs new since Oct']].map(([n, l]) => `<div class="tile"><b>${n}</b><span>${E(l)}</span></div>`).join('')}</div>
      <div class="bars"><h3>Every Oct-2026 chair and where it is now</h3><table class="t"><thead><tr><th>Oct-2026 chair</th><th>Now</th><th>What changed</th></tr></thead><tbody>${X.rows.map(r => `<tr><td><b>${E(r.oct_title)}</b><br><span class="small mut">${E(r.oct_person || '')}${r.oct_reports ? ' · reported to ' + E(r.oct_reports) : ''}</span></td>
        <td>${r.to.length ? r.to.map(chairLink).join('<br>') : '<span class="tag r">none</span>'}<br><span class="rel ${E(REL[r.relation] || '')}">${E(r.relation)}</span></td><td class="small">${E(r.note)}</td></tr>`).join('')}</tbody></table></div>
      <div class="two" style="margin-top:10px"><div class="bars"><h3>New since Oct-2026 – chairs</h3>${X.new.map(n => `<span class="chip" data-sel="${E(n.id)}">${E(n.title)}<span class="n">${E(n.dept || '')}</span></span>`).join('')}</div>
        <div class="bars"><h3>New since Oct-2026 – departments</h3>${X.new_depts.map(d => `<span class="chip">${E(d.name)}<span class="n">${E(d.id)}</span></span>`).join('')}</div></div>
      <div class="bars" style="margin-top:10px"><h3>What the Oct-2026 chart had that the documents do not (yet)</h3><table class="t"><thead><tr><th>Item</th><th>Oct-2026</th><th>In the tool</th><th>Done now</th></tr></thead><tbody>${X.content.map(r => `<tr><td><b>${E(r.item)}</b></td><td class="small">${E(r.oct)}</td><td class="small">${E(r.tool)}</td><td class="small">${E(r.action)}</td></tr>`).join('')}</tbody></table></div>
      <details class="bars" style="margin-top:10px"><summary><b>The Oct-2026 responsibility matrix (${O.m.oct_processes.length} processes) with today's chair</b></summary><table class="t"><thead><tr><th>Ref</th><th>Process</th><th>Accountable (Oct)</th><th>That chair now</th></tr></thead><tbody>${O.m.oct_processes.map(p => `<tr><td>${E(p.ref)}</td><td>${E(p.name)}<br><span class="small mut">${E(p.area)}</span></td><td class="small">${E(p.A)}</td><td class="small">${nowOf(p.A)}</td></tr>`).join('')}</tbody></table></details>
      <div class="bars" id="ocglob" style="margin-top:10px"><h3>Comment on the whole chart</h3>${rvForm('GLOBAL')}<div class="grp">Comments</div>${rvList('GLOBAL')}</div>`);
    bindSel($('#ocv')); bindRv($('#ocglob'), 'GLOBAL', () => view()); panel();
  }

  /* ---------- loose ends ---------- */
  function vGaps() {
    const F = O.m.findings || [], f = O.gf;
    const L = F.filter(x => f === 'all' || (f === 'open' ? open(x) : !open(x))).sort((a, b) => ({ High: 0, Medium: 1, Low: 2 }[a.sev] - { High: 0, Medium: 1, Low: 2 }[b.sev]));
    $('#ocv').innerHTML = withPanel(`<div class="note">The rule: the universe has no loose ends and the org chart agrees with every document. Each item below is one place where they do not agree yet, with its evidence, the fix and who decides. The same items appear in the Process Universe under "Organisation".</div>
      <div class="bar">${[['open', `Open (${F.filter(open).length})`], ['done', `Resolved (${F.filter(x => !open(x)).length})`], ['all', 'All']].map(([k, l]) => `<button class="b${k === f ? ' on' : ''}" data-gf="${k}" style="${k === f ? 'background:#1f3b73;color:#fff' : ''}">${E(l)}</button>`).join('')}</div>
      ${L.map(findHtml).join('')}
      ${(O.m.situational || []).length ? `<div class="bars" style="margin-top:12px"><h3>Situational roles in the process maps (defined – not loose ends)</h3><table class="t"><thead><tr><th>Name in the maps</th><th>Uses</th><th>Who acts</th></tr></thead><tbody>${O.m.situational.map(s => `<tr><td>${E(s.name)}</td><td>${s.uses}</td><td class="small">${E(s.meaning)}</td></tr>`).join('')}</tbody></table></div>` : ''}`);
    $('#ocv').querySelectorAll('[data-gf]').forEach(b => b.onclick = () => { O.gf = b.dataset.gf; vGaps(); });
    bindSel($('#ocv')); bindRvf($('#ocv')); panel();
  }

  return { view, reload: () => load(true) };
})();
