/* CRUX Policy – Review Assist, Law & Circulars library and click-to-jump references.
   Loaded after app.js and uses its helpers (S, $, E, rpc, fn, toast, when, getDoc, docHTML, blocks, deptName, docTitle, canDept). */
'use strict';

/* ---------------- references inside the text ---------------- */
const DOC_RX = /((?:Schedule|Section|section|Clause|clause|Annexure|Appendix|Part|Para(?:graph)?|para(?:graph)?|Table|table|step|Step)\s+[A-Z0-9][A-Za-z0-9.()]*\s+(?:of|in)\s+(?:the\s+)?)?\b((?:BD|BE|CH|CHK|CON|CS|FIN|FRM|GOV|HND|HR|IT|LRC|OPS|PC|PF|PM|PROC|REG|TRN)-\d{2,3})\b/g;
const LAWS_RX = [
  ['LAW-001', 'Companies Act(?:,? 2013)?'], ['LAW-003', 'Income[- ]tax Act(?:,? (?:2025|1961))?'], ['LAW-004', '(?:CGST|IGST|SGST) Act'],
  ['LAW-006', 'MSMED Act|Micro, Small and Medium Enterprises Development Act(?:,? 2006)?'], ['LAW-007', 'Code on Wages(?:,? 2019)?'],
  ['LAW-008', 'Industrial Relations Code(?:,? 2020)?'], ['LAW-009', 'Code on Social Security(?:,? 2020)?|Social Security Code(?:,? 2020)?'],
  ['LAW-010', 'Occupational Safety, Health and Working Conditions Code(?:,? 2020)?|OSH Code(?:,? 2020)?'],
  ['LAW-011', 'POSH Act(?:,? 2013)?|Sexual Harassment of Women at Workplace \\(Prevention, Prohibition and Redressal\\) Act(?:,? 2013)?'],
  ['LAW-012', 'DPDP Act(?:,? 2023)?|DPDP Rules(?:,? 2025)?|Digital Personal Data Protection Act(?:,? 2023)?'],
  ['LAW-013', 'Information Technology Act(?:,? 2000)?|IT Act(?:,? 2000)?|CERT-In Directions?'],
  ['LAW-014', 'Maharashtra Shops and Establishments \\(Regulation of Employment and Conditions of Service\\) Act(?:,? 2017)?|Shops and Establishments Acts?'],
  ['LAW-015', 'RBI (?:Outsourcing|outsourcing) Directions(?:,? 2025)?|Managing Risks in Outsourcing[^.;,)]{0,40}'],
  ['LAW-017', 'PMLA|Prevention of Money Laundering Act(?:,? 2002)?'], ['LAW-018', 'Aadhaar Act(?:,? 2016)?'], ['LAW-019', 'Competition Act(?:,? 2002)?'],
  ['LAW-020', 'Prevention of Corruption Act(?:,? 1988)?'], ['LAW-021', 'Consumer Protection Act(?:,? 2019)?'],
  ['LAW-022', '(?:Indian )?Contract Act(?:,? 1872)?|Arbitration and Conciliation Act(?:,? 1996)?'], ['LAW-023', 'Bharatiya Sakshya Adhiniyam(?:,? 2023)?'],
  ['LAW-025', 'Rights of Persons with Disabilities Act(?:,? 2016)?|RPwD Act(?:,? 2016)?'], ['LAW-026', 'Apprentices Act(?:,? 1961)?'],
  ['LAW-029', 'FEMA|Foreign Exchange Management Act(?:,? 1999)?'], ['LAW-031', 'Trade Marks Act(?:,? 1999)?'], ['LAW-032', 'Bharatiya Nyaya Sanhita(?:,? 2023)?'],
  ['LAW-033', 'Negotiable Instruments Act(?:,? 1881)?'],
];
const CLX = '(Section|Sec\\.|s\\.|ss\\.|Rule|Regulation|Reg\\.|Clause|Chapter|Schedule)\\s*\\(?([0-9]+[A-Z]?(?:\\([0-9a-z]+\\))*)';
const LAW_RX = new RegExp('(?:' + CLX + '\\s+(?:of|under)\\s+(?:the\\s+)?)?(' + LAWS_RX.map(x => x[1]).join('|') + ')(?:,?\\s*\\(?' + CLX + ')?', 'g');
const LAW_ONE = LAWS_RX.map(([id, rx]) => [id, new RegExp('^(?:' + rx + ')$', 'i')]);
const clNorm = (k, n) => ({ section: 's', 'sec.': 's', 's.': 's', 'ss.': 's', rule: 'r', regulation: 'reg', 'reg.': 'reg', clause: 'cl', chapter: 'ch', schedule: 'sch' })[k.toLowerCase()] + '.' + n;
// linkify an already-escaped text fragment (no tags inside)
function linkRefs(h, selfId) {
  h = h.replace(LAW_RX, (m, k1, n1, name, k2, n2) => {
    const law = (LAW_ONE.find(([, rx]) => rx.test(name)) || [])[0]; if (!law) return m;
    const cl = k1 ? clNorm(k1, n1) : k2 ? clNorm(k2, n2) : '';
    return `<a class="ref rl" data-law="${law}" data-cl="${cl}" title="Open the law${cl ? ' at ' + cl : ''}">${m}</a>`;
  });
  return h.replace(DOC_RX, (m, pre, id) => {
    if (id === selfId || !S.dmap[id]) return m;
    const find = pre ? pre.replace(/\s+(of|in)\s+(the\s+)?$/i, '').trim() : '';
    return `<a class="ref rd" data-doc="${id}" data-find="${E(find)}" title="${E(docTitle(id))}">${m}</a>`;
  });
}

/* ---------------- side panel ---------------- */
const P = { stack: [] };
function panel() {
  let p = $('#sidepanel');
  if (!p) {
    document.body.insertAdjacentHTML('beforeend', `<aside id="sidepanel" aria-label="Reference"><div class="sp-h"><button class="btn link" id="spback" title="Back">←</button><b id="sptitle"></b><span class="sp"></span><a class="btn link" id="spopen" title="Open full page">Open ↗</a><button class="btn link" id="spx" title="Close (Esc)">✕</button></div><div id="spbody"></div></aside><div id="spshade"></div>`);
    p = $('#sidepanel');
    $('#spx').onclick = closePanel; $('#spshade').onclick = closePanel;
    $('#spback').onclick = () => { P.stack.pop(); const t = P.stack.pop(); if (t) openRef(t); else closePanel(); };
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && document.body.classList.contains('sp-on')) closePanel(); });
  }
  return p;
}
function closePanel() { document.body.classList.remove('sp-on'); P.stack = []; }
function flash(el) { if (!el) return; el.scrollIntoView({ behavior: 'smooth', block: 'start' }); el.classList.remove('flash'); void el.offsetWidth; el.classList.add('flash'); }
function findIn(box, sec, find) {
  if (sec != null && sec !== '') { const h = box.querySelector(`[data-s="${sec}"]`); if (h) return h; }
  if (find) {
    const f = find.toLowerCase().replace(/\s+/g, ' ');
    const cands = [...box.querySelectorAll('h2,h3,th,td:first-child,li,p')];
    return cands.find(el => /^H/.test(el.tagName) && el.textContent.toLowerCase().includes(f)) || cands.find(el => el.textContent.toLowerCase().includes(f));
  }
  return null;
}
async function openRef(t) {
  panel(); document.body.classList.add('sp-on'); P.stack.push(t);
  $('#spback').style.visibility = P.stack.length > 1 ? 'visible' : 'hidden';
  const body = $('#spbody'); body.innerHTML = '<div class="loading">Loading…</div>';
  try {
    if (t.doc) {
      const d = await getDoc(t.doc);
      $('#sptitle').textContent = d.id + ' · ' + d.title; $('#spopen').href = '#documents/' + d.id;
      body.innerHTML = docHTML(d, true);
      wireRefs(body, d.id);
      setTimeout(() => flash(findIn(body, t.sec, t.find)), 60);
    } else if (t.law) {
      await loadLaws(); const L = S.lawmap[t.law]; if (!L) throw new Error('Law not in the library: ' + t.law);
      $('#sptitle').textContent = L.short; $('#spopen').href = '#laws/' + L.id;
      body.innerHTML = lawHTML(L, true); wireRefs(body);
      setTimeout(() => flash(t.cl ? body.querySelector(`[data-cl="${CSS.escape(t.cl)}"]`) || body.querySelector(`[data-clp="${CSS.escape(t.cl.split('(')[0])}"]`) : null), 60);
    }
  } catch (e) { body.innerHTML = `<div class="card empty">${E(e.message)}</div>`; }
}
function wireRefs(box, selfId) {
  box.querySelectorAll('a.ref').forEach(a => a.onclick = ev => {
    ev.preventDefault();
    if (a.dataset.doc) openRef({ doc: a.dataset.doc, find: a.dataset.find || '', sec: a.dataset.sec });
    else if (a.dataset.law) openRef({ law: a.dataset.law, cl: a.dataset.cl || '' });
  });
}
document.addEventListener('click', ev => {   // references anywhere on the main page
  const a = ev.target.closest && ev.target.closest('#main a.ref');
  if (!a) return; ev.preventDefault();
  if (a.dataset.doc) openRef({ doc: a.dataset.doc, find: a.dataset.find || '', sec: a.dataset.sec });
  else if (a.dataset.law) openRef({ law: a.dataset.law, cl: a.dataset.cl || '' });
});

/* ---------------- Law & Circulars library ---------------- */
async function loadLaws() {
  if (S.laws) return S.laws;
  const r = await rpc('gq_laws_all', { p_k: S.k });
  S.laws = r.laws || []; S.lawChanges = r.changes || []; S.lawmap = Object.fromEntries(S.laws.map(l => [l.id, l])); return S.laws;
}
const USE = { correct: ['ok', 'Cited correctly'], partly: ['live', 'Partly right – check'], incorrect: ['bad', 'Wrong provision – fix'], unsure: ['', 'Not sure – check'] };
function lawHTML(L, compact) {
  const d = L.data || {}, cl = d.clauses || [];
  const urls = (d.urls || []).map((u, i) => `<a href="${E(u)}" target="_blank" rel="noopener">${i ? 'Source ' + (i + 1) : 'Official source'} ↗</a>`).join(' · ');
  return `<article class="doc law"><div class="ctl">${E(L.id)} · ${E(L.kind || '')}${L.u ? ' · library updated ' + when(L.u) : ''}</div><h1>${E(L.title)}</h1>
    ${urls ? `<p class="small">${urls}</p>` : ''}
    ${d.caution ? `<div class="note"><b>Current position:</b> ${E(d.caution)}</div>` : ''}
    ${(d.changes || []).length ? `<h2>Recent changes</h2>${d.changes.map(c => `<div class="chg"><b>${E(c.change)}</b><div class="small">${E(c.status)}</div><div class="small mut">${E(c.source)}${c.reval ? ' · Re-check: ' + E(c.reval) : ''}</div></div>`).join('')}` : ''}
    <h2>When it applies to Crux</h2><p>${E(d.trigger || '–')}</p><h2>What it controls</h2><p>${E(d.control || '–')}</p>
    <div class="kv2"><div><b>Who owns it</b>${E(d.owner || '–')}</div><div><b>Works with</b>${E(d.collab || '–')}</div><div><b>Evidence to keep</b>${E(d.evidence || '–')}</div></div>
    <h2>Provisions our documents rely on</h2>${cl.length ? cl.map(c => { const u = USE[c.use] || ['', 'Not checked yet']; const base = c.ref.split('(')[0];
      return `<div class="clause" data-cl="${E(c.ref)}" data-clp="${E(base)}"><div class="row"><b class="cref">${E(c.ref.replace(/^s\./, 'Section ').replace(/^r\./, 'Rule ').replace(/^reg\./, 'Regulation ').replace(/^sch\./, 'Schedule ').replace(/^ch\./, 'Chapter ').replace(/^cl\./, 'Clause '))}</b><span class="sp"></span><span class="tag ${u[0]}">${u[1]}</span></div>
      ${c.says ? `<p>${E(c.says)} <span class="tag" title="Checked by AI against the law; to be confirmed by the Legal Consultant">AI note</span></p>` : '<p class="mut small">Not checked yet.</p>'}
      ${c.note && c.use !== 'correct' ? `<div class="note">${E(c.note)}${c.better ? ' <b>Better:</b> ' + E(c.better) : ''}</div>` : ''}
      <div class="small">Cited in: ${c.uses.map(x => `<a class="ref rd" data-doc="${E(x.doc)}" data-sec="${x.sec}" title="${E(x.ctx)}">${E(x.doc)} · ${E(x.h)}</a>`).join(' · ')}</div></div>`; }).join('') : '<p class="mut">No document cites a specific provision of this law yet.</p>'}
    <h2>Documents that rely on it (${(d.docs || []).length})</h2><div class="refchips">${(d.docs || []).map(x => S.dmap[x] ? `<a class="ref rd chipref" data-doc="${E(x)}">${E(x)} <span>${E(docTitle(x))}</span></a>` : '').join('')}</div></article>`;
}
async function vLaws() {
  $('#main').innerHTML = '<div class="loading">Loading the law library…</div>';
  try { await loadLaws(); } catch (e) { $('#main').innerHTML = `<div class="card empty">${E(e.message)}</div>`; return; }
  const q = (S.lq || '').toLowerCase();
  const L = S.laws.filter(l => !q || (l.title + ' ' + l.short + ' ' + l.id + ' ' + ((l.data || {}).control || '')).toLowerCase().includes(q));
  const flags = l => ((l.data || {}).clauses || []).filter(c => c.use === 'incorrect' || c.use === 'partly').length;
  const totalFlags = S.laws.reduce((a, l) => a + flags(l), 0);
  $('#main').innerHTML = `<h1>Laws &amp; circulars</h1><p class="mut">The Acts, Rules and regulator directions Crux works under, what each requires, which provisions our documents cite, and which documents rely on them. Click any provision or document to open it beside you.</p>
    ${totalFlags ? `<div class="res bad">${totalFlags} citation(s) in our documents look wrong or imprecise – marked below for the Legal Consultant.</div>` : ''}
    <h2>What changed in the law recently</h2><div class="card list" style="padding:4px 14px">${(S.lawChanges || []).map(c => `<div class="it" style="display:block"><b>${E(c.change)}</b><div class="small">${E(c.status)}</div><div class="small mut">${E(c.source)} · Owner: ${E(c.owner || '')}</div></div>`).join('') || '<div class="empty">No recent changes recorded.</div>'}</div>
    <div class="row noprint" style="margin-top:14px"><input id="lq" placeholder="Search laws, e.g. wages, data, outsourcing" value="${E(S.lq || '')}"></div>
    <div class="lawgrid">${L.map(l => `<a class="card lawcard" href="#laws/${E(l.id)}"><div class="row"><b style="flex:1">${E(l.short)}</b><span class="tag">${E(l.kind || '')}</span></div><div class="small mut">${E(l.title)}</div>
      <div class="small" style="margin-top:6px">${((l.data || {}).docs || []).length} documents · ${((l.data || {}).clauses || []).length} provisions cited${flags(l) ? ` · <span class="tag bad">${flags(l)} to fix</span>` : ''}${((l.data || {}).changes || []).length ? ' · <span class="tag live">recent change</span>' : ''}</div></a>`).join('')}</div>`;
  const lq = $('#lq'); lq.oninput = () => { S.lq = lq.value; const p = lq.selectionStart; vLaws().then(() => { const n = $('#lq'); n.focus(); n.setSelectionRange(p, p); }); };
}
async function vLaw(id) {
  $('#main').innerHTML = '<div class="loading">Loading…</div>';
  await loadLaws(); const L = S.lawmap[id];
  if (!L) { $('#main').innerHTML = '<div class="card empty">Not found.</div>'; return; }
  $('#main').innerHTML = `<div class="row noprint"><a href="#laws" class="btn ghost sm">← All laws</a></div>${lawHTML(L)}`;
}

/* ---------------- Review Assist ---------------- */
const VERD = { approved: ['ok', 'Approved'], approved_comments: ['ok', 'Approved with comments'], changes: ['bad', 'Changes requested'] };
async function reviewStatus(force) { if (!S.rv || force) S.rv = await rpc('gq_review_status', { p_k: S.k }); return S.rv; }
/* Reviews are kept per department (26-Dec-2026): a person who holds several departments records each review for one of them; the same
   person reviewing one document for two departments is allowed and flagged. k = the queue (department key, or 'x:' + key). */
const defQ = id => { const d = S.dmap[id] || {}; return canDept(d.d) ? d.d : ((d.x || []).find(canDept) || d.d); };
const rvOf = (id, k) => { const r0 = (S.rv || {})[id]; if (!r0) return null; const dk = String(k || defQ(id) || '').replace(/^x:/, ''); return r0.d ? (r0.d[dk] || null) : (r0.verdict ? r0 : null); };
function rvState(id, k) { const r = rvOf(id, k), d = S.dmap[id]; if (!r || !r.verdict) return 'todo'; if (d && r.v < d.v && r.verdict !== 'changes') return 'recheck'; return r.verdict; }   // recheck = approved earlier, changed since (e.g. by an answer)
const isTodo = (id, k) => ['todo', 'recheck'].includes(rvState(id, k));
const otherRv = (id, k) => { const r0 = (S.rv || {})[id], dk = String(k || '').replace(/^x:/, ''); return Object.entries((r0 && r0.d) || {}).filter(([x, r]) => x !== dk && r.by === (S.me || {}).name); };
async function vReview() {
  $('#main').innerHTML = '<div class="loading">Loading…</div>';
  try { await reviewStatus(true); } catch (e) { $('#main').innerHTML = `<div class="card empty">${E(e.message)}</div>`; return; }
  const depts = (S.meta.depts || []).filter(([k]) => canDept(k));
  for (const [k, l] of [...depts]) { const xs = S.docs.filter(d => (d.x || []).includes(k) && !canDept(d.d)); if (xs.length) depts.push(['x:' + k, l + xLabel(xs)]); }
  if (!S.rdept || !depts.some(([k]) => k === S.rdept)) S.rdept = (depts[0] || [])[0];
  const filt = S.rfilt || 'todo';
  const mine = queueOf(S.rdept);
  const Q = S.rdept, cnt = s => mine.filter(d => rvState(d.id, Q) === s || (s === 'done' && ['approved', 'approved_comments'].includes(rvState(d.id, Q)))).length;
  const todo = mine.filter(d => isTodo(d.id, Q)), done = cnt('done'), nre = cnt('recheck');
  const L = mine.filter(d => filt === 'all' || (filt === 'done' ? ['approved', 'approved_comments'].includes(rvState(d.id, Q)) : filt === 'todo' ? isTodo(d.id, Q) : rvState(d.id, Q) === filt));
  const briefMin = todo.length * 3, fullMin = todo.reduce((a, d) => a + (d.rm || 4), 0);
  $('#main').innerHTML = `<h1>Review</h1><p class="mut">Each document opens as a one-minute brief with its flowchart, RACI, linked documents and laws beside it. Read the full text only where you need to, then approve or send comments. Click any reference to open it on the right.</p>
    <div class="chips">${depts.map(([k, l]) => { const m = queueOf(k), dn = m.filter(d => ['approved', 'approved_comments'].includes(rvState(d.id, k))).length;
      return `<button class="chip${k === S.rdept ? ' on' : ''}${dn === m.length && m.length ? ' done' : ''}" data-d="${k}"><b>${E(l)}</b><span class="n">${dn}/${m.length}</span></button>`; }).join('')}</div>
    <div class="card"><div class="row"><b style="flex:1">${E(qName(S.rdept))}: ${done} of ${mine.length} reviewed</b>${todo.length ? `<button class="btn" id="rvgo">${done ? 'Continue' : 'Start'} reviewing ▶</button>` : '<span class="tag ok">All reviewed</span>'}</div>
      <div class="bar"><i style="width:${mine.length ? 100 * done / mine.length : 0}%"></i></div>
      <div class="small mut">${todo.length} to go${nre ? ` (${nre} changed since approval – quick re-check)` : ''} · about ${briefMin} minutes using the briefs (${fullMin} minutes if every document were read in full) · ${cnt('changes')} sent back with changes</div></div>
    <div class="row noprint">${[['todo', 'To review'], ...(nre ? [['recheck', `Changed since approval (${nre})`]] : []), ['changes', 'Changes requested'], ['done', 'Approved'], ['all', 'All']].map(([k, l]) => `<button class="chip${k === filt ? ' on' : ''}" data-f="${k}">${l}</button>`).join('')}</div>
    <div class="card list" style="padding:6px 14px">${L.map(d => { const st = rvState(d.id, Q), r = rvOf(d.id, Q), v = VERD[st];
      return `<a class="it" href="#review/${E(d.id)}"><span class="id">${E(d.id)}</span><span style="flex:1">${E(d.t)}<br><span class="small mut">${d.rm || '–'} min full read${r ? ` · last: ${E(r.by)} ${when(r.at)}` : ''}</span></span>${v ? `<span class="tag ${v[0]}">${v[1]}</span>` : st === 'recheck' ? '<span class="tag warn" title="Approved earlier; the document has changed since">Changed – re-check</span>' : '<span class="tag">To review</span>'}</a>`; }).join('') || '<div class="empty">Nothing here.</div>'}</div>`;
  $('#main').querySelectorAll('[data-d]').forEach(b => b.onclick = () => { S.rdept = b.dataset.d; vReview(); });
  $('#main').querySelectorAll('[data-f]').forEach(b => b.onclick = () => { S.rfilt = b.dataset.f; vReview(); });
  const g = $('#rvgo'); if (g) g.onclick = () => location.hash = '#review/' + todo[0].id;
}
function raciOf(d) {
  for (const [i, s] of (d.spec.sections || []).entries()) for (const b of s.blocks || []) if (b && b.t && (b.t.raci || (b.t.rows || []).flat().filter(v => /^[RACI](\/[RACI])*$/.test(String(v).trim())).length >= 3)) return { i, t: b.t };
  return null;
}
const queueOf = k => String(k || '').startsWith('x:') ? S.docs.filter(d => (d.x || []).includes(k.slice(2)) && !canDept(d.d)) : S.docs.filter(d => d.d === k);
/* Cross-department queues: documents another department owns but sends to you – agreements and forms for Legal, and since 24-Dec-2026 the position charters of your roles (KRA review). */
const xLabel = xs => xs.every(d => /^PC-/.test(d.id)) ? ' – position charters of your roles (KRAs)' : xs.some(d => /^PC-/.test(d.id)) ? ' – shared with you, incl. your roles’ KRAs' : ' – agreements, letters & forms elsewhere';
const qName = k => String(k || '').startsWith('x:') ? deptName(k.slice(2)) + xLabel(queueOf(k)) : deptName(k);
async function vReviewDoc(id) {
  document.body.classList.add('wide');
  $('#main').innerHTML = '<div class="loading">Loading ' + E(id) + '…</div>';
  let d; try { d = await getDoc(id); await reviewStatus(); loadLaws().catch(() => {}); } catch (e) { $('#main').innerHTML = `<div class="card empty">${E(e.message)}</div>`; return; }
  const sm = d.summary || {}, refs = d.refs || { laws: [], xref: [] };
  const inQ = k => k && queueOf(k).some(x => x.id === id);
  const qk = inQ(S.rdept) ? S.rdept : canDept(d.dept) ? d.dept : 'x:' + ((d.xdepts || []).find(canDept) || d.dept);
  // the departments this person can record the review for: the document's own and its cross-department reviewers, among their own departments
  const mineD = ((S.me || {}).depts || []).filter(canDept), docD = [d.dept, ...(d.xdepts || [])];
  const forD = [...new Set([qk.replace(/^x:/, ''), ...docD.filter(x => mineD.includes(x))])].filter(x => docD.includes(x) && canDept(x));
  const queue = queueOf(qk), qi = queue.findIndex(x => x.id === id);
  const nextTodo = queue.slice(qi + 1).concat(queue.slice(0, qi)).find(x => isTodo(x.id, qk));
  const st = rvState(id, qk), qd = qk.replace(/^x:/, ''), last = (d.reviews || []).find(r => r.dept === qd) || (d.reviews || [])[0];
  const mineElse = otherRv(id, qk);
  const secName = i => (i != null && d.spec.sections[i]) ? `§${i + 1}` : '';
  const jump = i => i != null && d.spec.sections[i] ? ` <a class="jump" data-j="${i}" title="${E(d.spec.sections[i].h)}">${secName(i)}</a>` : '';
  const ra = raciOf(d);
  const lawsBy = {}; for (const l of refs.laws || []) { (lawsBy[l.law] ||= new Map()).set(l.ref || '', l); }
  const qs = S.qs.filter(q => (q.docs || []).includes(id));
  S.rvT0 = Date.now();
  $('#main').innerHTML = `<div class="row noprint"><a href="#review" class="btn ghost sm" onclick="S.rdept='${E(qk)}'">← ${E(qName(qk))} queue</a><span class="small mut">${qi + 1} of ${queue.length}</span><span class="sp"></span>
      ${qi > 0 ? `<a class="btn ghost sm" href="#review/${E(queue[qi - 1].id)}">‹ Previous</a>` : ''}${qi < queue.length - 1 ? `<a class="btn ghost sm" href="#review/${E(queue[qi + 1].id)}">Next ›</a>` : ''}</div>
    <div class="rv">
      <div class="rv-l">
        <div class="card rvhead"><div class="ctl small mut">CRUX_${E(d.id)} · Version 1.${d.v - 1} · Owner: ${E(d.owner || '')} · ${sm.read_min || '–'} min to read in full</div><h1>${E(d.title)}</h1>${window.COMMENTS ? '<div class="noprint" style="float:right;margin-top:-34px">' + COMMENTS.button() + '</div>' : ''}
          ${VERD[st] ? `<span class="tag ${VERD[st][0]}">${VERD[st][1]}${last ? ' – ' + E(last.by) + ', ' + when(last.at) : ''}</span>` : st === 'recheck' && last ? `<span class="tag warn">Approved v1.${last.v - 1} by ${E(last.by)}, ${when(last.at)} – changed since</span>` : '<span class="tag">Not reviewed yet</span>'}
          ${mineElse.length ? `<div class="res wait noprint" style="margin-top:8px">You already reviewed this document for ${mineElse.map(([x, r]) => `<b>${E(deptName(x))}</b> (${E((VERD[r.verdict] || ['', r.verdict])[1])}, ${when(r.at)})`).join(', ')}. You may record a review for ${E(deptName(qd))} as well – it is allowed and shown as <b>same person – two departments</b>.${mineElse.some(([, r]) => r.verdict === 'approved' && r.v === d.v) && st === 'todo' ? ' <button class="btn sm" id="rvsame">Same decision for ' + E(deptName(qd)) + '</button>' : ''}</div>` : ''}
          ${st === 'recheck' && last ? `<div class="res wait" style="margin-top:8px"><b>What changed since it was approved:</b><ul class="small" style="margin:4px 0 0">${(d.history || []).filter(h => h.v > last.v).map(h => `<li>v1.${h.v - 1} · ${when(h.at)} · ${E(h.by || '')}: ${E(h.reason || '')}</li>`).join('')}</ul><span class="small mut">Check these changes, then approve again or ask for changes.</span></div>` : ''}</div>
        <div class="card brief"><div class="row"><b style="flex:1">Brief</b><span class="tag" title="How this brief was made">${E(sm.source || 'document text')}</span></div>
          <p class="gist">${linkRefs(E(sm.gist || ''), id)}</p>
          ${(sm.key_points || []).length ? `<h3>Key rules</h3><ul>${sm.key_points.map(k => `<li>${linkRefs(E(k.t), id)}${jump(k.s)}</li>`).join('')}</ul>` : ''}
          ${(sm.numbers || []).length ? `<h3>Numbers to confirm</h3><table class="mini"><tbody>${sm.numbers.map(n => `<tr><td class="num">${E(n.value)}</td><td>${linkRefs(E(n.what), id)}${jump(n.s)}</td></tr>`).join('')}</tbody></table>` : ''}
          ${(sm.roles || []).length ? `<h3>Who does what</h3><ul>${sm.roles.map(r => `<li><b>${E(r.role)}</b> – ${E(r.does)}</li>`).join('')}</ul>` : ''}
          ${(sm.decisions || []).length ? `<h3>Decision points</h3><ul>${sm.decisions.map(x => `<li><b>${E(x.decision)}</b> <span class="mut">(${E(x.by || '')})</span>${x.outcomes ? '<br><span class="small">' + E(x.outcomes) + '</span>' : ''}${jump(x.s)}</li>`).join('')}</ul>` : ''}
          ${(sm.check || []).length ? `<h3>Check before you approve</h3>${sm.check.map((c, i) => `<label class="ck"><input type="checkbox" data-ck="${i}"> ${E(c.t)}${jump(c.s)}</label>`).join('')}` : ''}
        </div>
        <details class="card full" id="rvfull"><summary><b>Read the full document</b> <span class="mut small">(${sm.read_min || '–'} min)</span></summary><div id="rvdoc"></div></details>
        <div class="card act" id="rvact"><b>Your review</b>${forD.length > 1 ? ` <span class="small">for <select id="rvdept" style="width:auto">${forD.map(x => `<option value="${E(x)}"${x === qd ? ' selected' : ''}>${E(deptName(x))}</option>`).join('')}</select></span>` : ` <span class="small mut">for ${E(deptName(qd))}</span>`}
          <div class="row" style="margin:8px 0"><select id="rvsec" style="max-width:280px"><option value="">General comment</option>${d.spec.sections.map((s, i) => `<option value="${i}">§${i + 1} ${E(s.h)}</option>`).join('')}</select><span class="small mut">Comment on the whole document or a section</span></div>
          <textarea id="rvc" placeholder="What should change? e.g. “Approval is by the Branch Manager, not the Zonal Head” – leave empty to approve as it is"></textarea>
          <div id="rvlist"></div>
          <label class="small" style="display:block;margin:6px 0"><input type="checkbox" id="rvapply" style="width:auto"> Also draft my changes into the document – you see the exact lines and chart changes, then press Apply</label>
          <div class="row"><span class="small mut" id="rvtime"></span><span class="sp"></span><button class="btn ghost" id="rvchg">Request changes</button><button class="btn ghost" id="rvokc">Approve with comments</button><button class="btn ok" id="rvok">✓ Approve</button></div>
          <div id="rvout"></div></div>
      </div>
      <div class="rv-r"><div class="card side">
        <div class="tabs2">${[['map', 'Flowchart'], ['raci', 'RACI'], ['links', 'Linked'], ['laws', 'Laws'], ['ans', 'Answers'], ['hist', 'History']].map(([k, l], i) => `<button data-t="${k}" class="${i ? '' : 'on'}">${l}</button>`).join('')}</div>
        <div data-p="map">${d.svg ? `<div class="svgbox">${d.svg}</div><button class="btn link" id="mapbig">Open larger ↗</button>` : '<p class="mut">No process map.</p>'}</div>
        <div data-p="raci" hidden>${ra ? `<div class="doc mini">${blocks([{ t: ra.t }], ra.i + 1)}</div>${jump(ra.i)}` : '<p class="mut">No RACI table.</p>'}</div>
        <div data-p="links" hidden><h3>This document refers to</h3><div class="refchips">${(refs.xref || []).map(x => `<a class="ref rd chipref" data-doc="${E(x)}">${E(x)} <span>${E(docTitle(x))}</span></a>`).join('') || '<span class="mut small">None</span>'}</div>
          <h3>Referred to by</h3><div class="refchips">${(d.cited_by || []).map(x => `<a class="ref rd chipref" data-doc="${E(x)}">${E(x)} <span>${E(docTitle(x))}</span></a>`).join('') || '<span class="mut small">None</span>'}</div></div>
        <div data-p="laws" hidden id="rvlaws"></div>
        <div data-p="ans" hidden>${qs.length ? qs.map(q => `<div class="qa"><div class="small"><b>${E(deptName(q.dept))}:</b> ${E(q.text)}</div><div class="small ${S.ans[q.id] ? '' : 'mut'}">${S.ans[q.id] ? E(answerText(q, S.ans[q.id])) + ' – ' + E(S.ans[q.id].by || '') : 'Not answered yet'}</div></div>`).join('') : '<p class="mut">No questions are linked to this document.</p>'}</div>
        <div data-p="hist" hidden>${(d.reviews || []).map(r => `<div class="qa"><span class="tag ${VERD[r.verdict][0]}">${VERD[r.verdict][1]}</span> <b>${E(r.by)}</b> <span class="mut small">${when(r.at)} · v1.${(r.v || 1) - 1}${r.dept ? ' · for ' + E(deptName(r.dept)) : ''}</span>${r.same ? ' <span class="tag warn" title="The same person also reviewed this document for another department">same person – two departments</span>' : ''}${(r.comments || []).map(c => `<div class="small">${c.s != null && c.s !== '' ? `<a class="jump" data-j="${c.s}">§${+c.s + 1}</a> ` : ''}${E(c.t)}</div>`).join('')}</div>`).join('') || '<p class="mut small">No reviews yet.</p>'}
          <h3>Versions</h3>${(d.history || []).map(h => `<div class="small">v1.${h.v - 1} · ${E(h.reason || '')} <span class="mut">– ${E(h.by || '')}, ${when(h.at)}</span></div>`).join('') || '<p class="mut small">Version 1.0 as issued.</p>'}</div>
      </div></div>
    </div>`;
  // laws tab (needs the library)
  const fillLaws = () => {
    const box = $('#rvlaws'); if (!box) return;
    const ids = Object.keys(lawsBy);
    box.innerHTML = ids.length ? ids.map(lid => { const L = (S.lawmap || {})[lid] || { short: lid, data: {} };
      const cls = [...lawsBy[lid].values()].filter(x => x.ref);
      return `<div class="qa"><a class="ref rl" data-law="${lid}" data-cl=""><b>${E(L.short)}</b></a>${cls.length ? '<div class="small">' + cls.map(x => { const c = ((L.data || {}).clauses || []).find(c => c.ref === x.ref) || {}; const u = USE[c.use] || ['', ''];
        return `<a class="ref rl" data-law="${lid}" data-cl="${E(x.ref)}">${E(x.ref)}</a>${u[1] ? ` <span class="tag ${u[0]}">${u[1]}</span>` : ''} <a class="jump" data-j="${x.sec}">§${x.sec + 1}</a>`; }).join('<br>') + '</div>' : ''}</div>`; }).join('')
      : '<p class="mut small">This document does not cite a law by name.</p>';
    const general = Object.values(S.lawmap || {}).filter(L => ((L.data || {}).docs || []).includes(id) && !lawsBy[L.id]);
    if (general.length) box.innerHTML += `<h3>Also governed by</h3><div class="refchips">${general.map(L => `<a class="ref rl chipref" data-law="${L.id}" data-cl="">${E(L.short)}</a>`).join('')}</div>`;
    wireRefs(box, id); wireJumps(box);
  };
  loadLaws().then(fillLaws).catch(() => fillLaws());
  // tabs
  $('#main').querySelectorAll('.tabs2 button').forEach(b => b.onclick = () => { $('#main').querySelectorAll('.tabs2 button').forEach(x => x.classList.toggle('on', x === b)); $('#main').querySelectorAll('.side [data-p]').forEach(p => p.hidden = p.dataset.p !== b.dataset.t); });
  const mb = $('#mapbig'); if (mb) mb.onclick = () => { panel(); document.body.classList.add('sp-on'); P.stack = [{ map: id }]; $('#sptitle').textContent = id + ' · process map'; $('#spopen').href = '#documents/' + id; $('#spbody').innerHTML = `<div class="svgbig">${d.svg}</div>`; $('#spback').style.visibility = 'hidden'; };
  // full text, opened on demand; section jumps open it and scroll
  const full = $('#rvfull');
  const ensureFull = () => { if (!$('#rvdoc').innerHTML) { $('#rvdoc').innerHTML = docHTML(d, true); wireRefs($('#rvdoc'), id); if (window.COMMENTS) COMMENTS.attach($('#rvdoc'), id); } full.open = true; };
  full.addEventListener('toggle', () => { if (full.open) ensureFull(); });
  const cbt = $('#cbtn'); if (cbt) cbt.onclick = () => { ensureFull(); COMMENTS.toggle(); };
  function wireJumps(box) { box.querySelectorAll('a.jump').forEach(a => a.onclick = ev => { ev.preventDefault(); ensureFull(); setTimeout(() => flash($('#rvdoc').querySelector(`[data-s="${a.dataset.j}"]`)), 50); }); }
  wireJumps($('#main')); wireRefs($('#main'), id);
  // comments
  const comments = [];
  const drawC = () => { $('#rvlist').innerHTML = comments.map((c, i) => `<div class="cm">${c.s !== '' ? `<a class="jump" data-j="${c.s}">§${+c.s + 1}</a> ` : ''}${E(c.t)} <button class="btn link" data-x="${i}">remove</button></div>`).join(''); wireJumps($('#rvlist')); $('#rvlist').querySelectorAll('[data-x]').forEach(b => b.onclick = () => { comments.splice(+b.dataset.x, 1); drawC(); }); };
  const takeC = () => { const t = $('#rvc').value.trim(); if (t) { comments.push({ s: $('#rvsec').value, t }); $('#rvc').value = ''; drawC(); } };
  $('#rvc').addEventListener('keydown', e => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { takeC(); } });
  const tick = setInterval(() => { const el = $('#rvtime'); if (!el) return clearInterval(tick); el.textContent = Math.max(1, Math.round((Date.now() - S.rvT0) / 60000)) + ' min on this document'; }, 15000);
  const send = async verdict => {
    takeC();
    if (verdict !== 'approved' && !comments.length) return toast('Add a comment first');
    $('#rvact').querySelectorAll('button').forEach(b => b.disabled = true);
    try {
      const pd = ($('#rvdept') || {}).value || qd;
      const res = await rpc('gq_review_save', { p_k: S.k, p_doc: id, p_verdict: verdict, p_comments: comments, p_minutes: Math.round((Date.now() - S.rvT0) / 6000) / 10, p_dept: pd });
      if (res && res.denied) throw new Error(res.error || 'Not allowed');
      if (res && res.same_person) toast('Saved – flagged: you also reviewed this document for another department', 5000);
      S.rv = null; await reviewStatus(true);
      if (verdict !== 'approved' && $('#rvapply').checked && canDept(d.dept)) {
        toast('✓ Review saved', 4000);
        const go = () => { location.hash = nextTodo ? '#review/' + nextTodo.id : '#review'; };
        $('#rvout').innerHTML = `<div class="row" style="margin-bottom:8px"><span class="sp"></span><button class="btn ghost sm" id="rvnext">Next document →</button></div><div id="rvdraft"></div>`;
        $('#rvnext').onclick = go;
        changeDraft(id, comments.map(c => (c.s !== '' ? `In section ${+c.s + 1} (${d.spec.sections[c.s].h}): ` : '') + c.t).join('\n'), $('#rvdraft'), go, null);
        return;
      } else toast(verdict === 'approved' ? 'Approved' : 'Review saved');
      location.hash = nextTodo ? '#review/' + nextTodo.id : '#review';
    } catch (e) { toast(e.message, 5000); $('#rvact').querySelectorAll('button').forEach(b => b.disabled = false); }
  };
  $('#rvok').onclick = () => { if ($('#rvc').value.trim() || comments.length) return toast('You have comments – use “Approve with comments” or “Request changes”'); send('approved'); };
  $('#rvokc').onclick = () => send('approved_comments');
  $('#rvchg').onclick = () => send('changes');
  const sm2 = $('#rvsame'); if (sm2) sm2.onclick = () => { if ($('#rvc').value.trim() || comments.length) return toast('You have comments – use the buttons below'); send('approved'); };
}

/* ---------------- hook into the app ---------------- */
window.ASSIST = { linkRefs, openRef, vReview, vReviewDoc, vLaws, vLaw, loadLaws, rvState, reviewStatus };
