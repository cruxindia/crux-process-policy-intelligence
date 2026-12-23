/* CRUX Policy – "Sign & print": read-and-sign links (policies, letters, onboarding packs) and print-ready agreements.
   Uses the globals of app.js (S, $, E, rpc, toast, when). Templates come from CRUX Policy (gq_instruments), never from this public repo. */
'use strict';
const PAGED = 'https://cdn.jsdelivr.net/npm/pagedjs@0.4.3/dist/paged.polyfill.min.js';
const SG = { instr: null, draft: null };
const TRAIN = { '': 'No training needed', induction: 'One Crux – the induction', ba: 'Business Associates – from invoice to payout', field: 'Field executives – every visit, done right' };
// pack status tracker (document approval status lives on the document itself – Review tab)
function packStatus(p) {
  if (p.superseded_by) return ['Superseded by ' + p.superseded_by, 'bad'];
  if (p.archived) return ['Archived', ''];
  if (!p.people) return ['Awaiting people', ''];
  if (p.signed === p.people) return ['Fully executed', 'ok'];
  if (p.signed) return [`Partially signed ${p.signed}/${p.people}`, 'warn'];
  if (p.req_training && p.trained < p.people) return [p.trained ? `Training completed ${p.trained}/${p.people}` : 'Training pending', 'warn'];
  return ['Awaiting signature', 'warn'];
}
const sgStore = { get(k, d) { try { return JSON.parse(localStorage.getItem('crux_sg_' + k)) ?? d; } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem('crux_sg_' + k, JSON.stringify(v)); } catch (e) {} } };
const signBase = () => location.origin + location.pathname.replace(/[^/]*$/, '') + 'sign/#t=';
const canSign = () => can('sign');
const canPrint = () => canSign() || ['legal', 'ops', 'ba'].some(d => scope().includes(d));
const PACK_TPL = {
  onboard: { title: 'Welcome to Crux – joining documents', intro: 'Welcome to Crux. Please read your appointment letter and the company policies below, confirm each one, and sign at the end. It takes about 20 minutes and works on your phone. If anything is unclear, ask HR before you sign.',
    instr: ['I-HR-02', 'I-HR-03', 'I-HR-05'], docs: ['GOV-006', 'HR-005', 'HR-010', 'HR-011', 'IT-001', 'IT-003', 'HR-035', 'IT-019'] },
  refresh: { title: 'Annual policy refresher', intro: 'Please re-read these key policies and confirm that you will follow them. It takes about 15 minutes.', instr: ['I-HR-05'], docs: ['GOV-006', 'HR-011', 'IT-001', 'IT-003', 'GOV-007', 'HR-027'] },
  ba: { title: 'Business Associate – annual declaration', intro: 'Please read the documents below with your team leads, confirm each one, and sign the annual declaration on behalf of your firm.', instr: ['I-BA-05'], docs: ['PM-013', 'GOV-006', 'OPS-022', 'OPS-006'], train: 'ba' },
  blank: { title: '', intro: '', instr: [], docs: [] }
};
async function instruments() {
  if (SG.instr) return SG.instr;
  SG.instr = await rpc('gq_instruments_list', { p_k: S.k });
  return SG.instr;
}
const autoVals = (it, p) => { const v = {}; const f = new Set((it.fields || []).map(x => x.k));
  if (f.has('emp_name')) v.emp_name = p.name; if (f.has('ba_rep')) v.ba_rep = p.name; if (f.has('designation') && p.role) v.designation = p.role; return v; };
function subnav(on) {
  return `<div class="chips" style="margin:4px 0 12px">${canSign() ? `<a class="chip${on === 'links' ? ' on' : ''}" href="#sign">Sign-off links</a>` : ''}<a class="chip${on === 'print' ? ' on' : ''}" href="#sign/print">Agreements &amp; letters</a><a class="chip" href="claim/" target="_blank" rel="noopener">BA claim calculator ↗</a></div>`;
}

function vSign(a, b) {
  if (!canPrint()) return vQuestions();
  if (a === 'print') return b ? vStudio(b) : vInstrList();
  if (!canSign()) { location.hash = '#sign/print'; return; }
  if (a === 'new') return vPackNew(b || 'blank');
  if (a === 'p') return vPack(+b);
  return vPacks();
}

/* ---------- sign-off packs ---------- */
async function vPacks() {
  $('#main').innerHTML = '<div class="loading">Loading…</div>';
  let L = []; try { L = await rpc('gq_sign_admin', { p_k: S.k, p_action: 'list' }); } catch (e) { $('#main').innerHTML = subnav('links') + `<div class="card empty">${E(e.message)}</div>`; return; }
  $('#main').innerHTML = `${subnav('links')}<div class="row"><h1 style="flex:1">Sign-off links</h1></div>
    <p class="mut">Send people a personal link to read documents, confirm each one and sign once – policies, joining letters, declarations. Each person's acceptance is recorded with the exact versions, the time and a fingerprint.</p>
    <div class="card"><b>Start a new sign-off</b><div class="row" style="flex-wrap:wrap;gap:8px;margin-top:10px">
      <a class="btn sm" href="#sign/new/onboard">New joiner – onboarding pack</a><a class="btn ghost sm" href="#sign/new/refresh">Annual policy refresher</a>
      <a class="btn ghost sm" href="#sign/new/ba">Business Associate declaration</a><a class="btn ghost sm" href="#sign/new/blank">Choose documents myself</a></div></div>
    <div class="card list" style="padding:6px 14px">${L.map(p => `<a class="it" href="#sign/p/${p.id}"><span class="id">${E(p.ref)}</span><span style="flex:1"><b>${E(p.title)}</b><br><span class="small mut">${p.n} document${p.n === 1 ? '' : 's'} · by ${E(p.by || '')}, ${when(p.at)}</span></span>${p.req_training ? `<span class="tag">🎓 ${E(p.req_training)}</span>` : ''}<span class="tag ${packStatus(p)[1]}">${E(packStatus(p)[0])}</span></a>`).join('') || '<div class="empty mut">No sign-offs yet.</div>'}</div>`;
}

async function vPackNew(tpl) {
  $('#main').innerHTML = '<div class="loading">Loading…</div>';
  let INS = []; try { INS = await instruments(); } catch (e) { INS = []; }
  const T = PACK_TPL[tpl] || PACK_TPL.blank;
  if (!SG.draft || SG.draft.tpl !== tpl) {
    SG.draft = { tpl, title: T.title, intro: T.intro, items: [], req_training: T.train || '' };
    for (const id of T.instr) { const it = INS.find(x => x.id === id); if (it) SG.draft.items.push(instrItem(it)); }
    for (const id of T.docs) if (S.dmap[id]) SG.draft.items.push({ t: 'doc', id, title: S.dmap[id].title, points: null });
  }
  await Promise.all(SG.draft.items.filter(x => x.t === 'doc' && x.points === null).map(loadPoints));
  drawNew(INS);
}
function instrItem(it) { const m = /\[accept:\s*([^\]]+)\]/.exec(it.body || ''); return { t: 'instr', id: it.id, title: it.title, version: it.version, instr: it, confirm: m ? m[1].replace(/\{\{[^}]+\}\}/g, 'the date stated') : 'I have read this document and I accept its terms.' }; }
async function loadPoints(x) {
  try { const d = await rpc('gq_doc', { p_k: S.k, p_id: x.id }); const s = d.summary || {};
    x.gist = s.gist || ''; x.points = (s.key_points || []).slice().sort((a, b) => (b.s || 0) - (a.s || 0)).slice(0, 5).map(p => p.t); x.version = d.version;
  } catch (e) { x.points = []; }
}
function drawNew(INS) {
  const D = SG.draft;
  const esign = INS.filter(x => x.esign);
  $('#main').innerHTML = `${subnav('links')}<div class="row"><a href="#sign" class="btn ghost sm">← Sign-offs</a></div><h1>New sign-off</h1>
    <div class="card"><label class="f">Title people will see</label><input id="pt" value="${E(D.title)}" placeholder="e.g. Welcome to Crux – joining documents">
      <label class="f">Message at the start</label><textarea id="pi" rows="3">${E(D.intro)}</textarea>
      <label class="f">Training to pass before signing</label><select id="ptr">${Object.entries(TRAIN).map(([k, v]) => `<option value="${k}"${(D.req_training || '') === k ? ' selected' : ''}>${E(v)}</option>`).join('')}</select>
      <p class="small mut">If chosen, the person's link opens the training first; they can sign only after passing it, and the result is kept with their signed record.</p></div>
    <h2>What they read and sign (${D.items.length})</h2>
    <div id="pitems">${D.items.map((x, n) => `<div class="card" style="padding:12px 14px"><div class="row" style="align-items:flex-start;gap:10px"><span class="id">${n + 1}</span><span style="flex:1"><b>${E(x.title)}</b><br><span class="small mut">${x.t === 'doc' ? `${E(x.id)} · v${E(x.version || '')} · policy to read and confirm` : 'Letter / undertaking to accept – details are filled per person'}</span></span>
      <button class="btn link" data-up="${n}" ${n ? '' : 'disabled'}>↑</button><button class="btn link" data-rm="${n}">Remove</button></div>
      ${x.t === 'doc' ? `<label class="f small">Important points shown first (one per line – a summary; the full document applies). Edit if needed.</label><textarea rows="${Math.min(6, (x.points || []).length + 1)}" data-pts="${n}">${E((x.points || []).join('\n'))}</textarea>` : `<label class="f small">What they confirm</label><input data-cf="${n}" value="${E(x.confirm)}">`}</div>`).join('') || '<div class="card empty mut">Nothing added yet.</div>'}</div>
    <div class="card"><b>Add a policy or document</b><input id="dq" placeholder="Search by name or ID, e.g. leave, POSH, HR-005" style="margin-top:8px"><div id="dres"></div>
      ${esign.length ? `<b style="display:block;margin-top:14px">Add a letter or undertaking</b><div class="row" style="flex-wrap:wrap;gap:6px;margin-top:8px">${esign.map(x => `<button class="btn ghost sm" data-ins="${E(x.id)}">${E(x.title)}</button>`).join('')}</div>` : '<p class="small mut">Letters and undertakings appear here once the templates are loaded.</p>'}</div>
    <div class="row"><span class="sp"></span><button class="btn" id="pcreate">Create and add people →</button></div>`;
  const keep = () => { D.title = $('#pt').value; D.intro = $('#pi').value; D.req_training = $('#ptr').value;
    $('#main').querySelectorAll('[data-pts]').forEach(t => D.items[+t.dataset.pts].points = t.value.split('\n').map(s => s.trim()).filter(Boolean));
    $('#main').querySelectorAll('[data-cf]').forEach(t => D.items[+t.dataset.cf].confirm = t.value); };
  $('#main').querySelectorAll('[data-rm]').forEach(b => b.onclick = () => { keep(); D.items.splice(+b.dataset.rm, 1); drawNew(INS); });
  $('#main').querySelectorAll('[data-up]').forEach(b => b.onclick = () => { keep(); const n = +b.dataset.up; [D.items[n - 1], D.items[n]] = [D.items[n], D.items[n - 1]]; drawNew(INS); });
  $('#main').querySelectorAll('[data-ins]').forEach(b => b.onclick = () => { keep(); const it = INS.find(x => x.id === b.dataset.ins); if (D.items.some(x => x.id === it.id)) return toast('Already added'); D.items.push(instrItem(it)); drawNew(INS); });
  $('#dq').oninput = () => { const q = $('#dq').value.trim().toLowerCase(); if (q.length < 2) { $('#dres').innerHTML = ''; return; }
    const hits = S.docs.filter(d => (d.id + ' ' + d.title).toLowerCase().includes(q) && !D.items.some(x => x.id === d.id)).slice(0, 8);
    $('#dres').innerHTML = hits.map(d => `<div class="part" style="cursor:pointer" data-add="${E(d.id)}"><span class="id">${E(d.id)}</span><b style="flex:1">${E(d.title)}</b><span class="btn link">Add</span></div>`).join('') || '<p class="small mut">No match.</p>';
    $('#dres').querySelectorAll('[data-add]').forEach(r => r.onclick = async () => { keep(); const x = { t: 'doc', id: r.dataset.add, title: S.dmap[r.dataset.add].title, points: null }; D.items.push(x); await loadPoints(x); drawNew(INS); }); };
  $('#pcreate').onclick = async () => { keep(); if (D.title.trim().length < 3) return toast('Give it a title'); if (!D.items.length) return toast('Add at least one document');
    $('#pcreate').disabled = true;
    try { const r = await rpc('gq_sign_admin', { p_k: S.k, p_action: 'create', p_data: { title: D.title, intro: D.intro, req_training: D.req_training || '', items: D.items.map(x => x.t === 'doc' ? { t: 'doc', id: x.id, gist: x.gist, points: x.points } : { t: 'instr', id: x.id, title: x.title, version: x.version, instr: x.instr, confirm: x.confirm }) } });
      SG.draft = null; location.hash = '#sign/p/' + r.id; } catch (e) { toast(e.message, 5000); $('#pcreate').disabled = false; } };
}

const ST = { sent: ['Sent', ''], opened: ['Opened', 'warn'], signed: ['Signed', 'ok'], revoked: ['Revoked', 'bad'] };
function shareText(P, p) { return `Dear ${p.name}, please read and sign "${P.title}" from Crux: ${signBase()}${p.token}  (personal link – please do not forward).`; }
async function vPack(id) {
  $('#main').innerHTML = '<div class="loading">Loading…</div>';
  let R; try { R = await rpc('gq_sign_admin', { p_k: S.k, p_action: 'pack', p_data: { id } }); } catch (e) { $('#main').innerHTML = `<div class="card empty">${E(e.message)}</div>`; return; }
  if (!R) { $('#main').innerHTML = '<div class="card empty">Not found.</div>'; return; }
  const P = R.pack, people = R.people, ins = P.items.filter(x => x.t === 'instr');
  const live = people.filter(p => p.status !== 'revoked');
  $('#main').innerHTML = `${subnav('links')}<div class="row"><a href="#sign" class="btn ghost sm">← Sign-offs</a><span class="sp"></span>${P.superseded_by ? '' : `<input id="psup" placeholder="Replaced by pack no." style="width:150px" inputmode="numeric"><button class="btn link" id="psupb">Mark superseded</button>`}<button class="btn link" id="parch">${P.archived ? 'Restore' : 'Archive'}</button></div>
    <h1>${E(P.ref)} · ${E(P.title)}</h1><p class="small mut">${P.items.length} documents · created by ${E(P.created_by || '')}, ${when(P.created_at)} · ${live.filter(p => p.status === 'signed').length} of ${live.length} signed${P.req_training ? ` · training required: ${E(TRAIN[P.req_training] || P.req_training)}` : ''}${P.superseded_by ? ` · <b>superseded by ${E(P.superseded_by)}</b>` : ''}</p>
    <div class="card"><b>Documents</b>${P.items.map((x, n) => `<div class="part"><span class="id">${n + 1}</span><span style="flex:1">${E(x.title)}</span><span class="mut small">${x.t === 'doc' ? E(x.id) + ' v' + E(x.version) : 'to accept'}</span></div>`).join('')}
      <p class="small mut" style="margin-top:8px">These versions are frozen in this pack. If a policy changes later, start a new sign-off.</p></div>
    <div class="card"><b>Add people</b>
      <div class="row" style="gap:8px;flex-wrap:wrap;margin-top:8px"><input id="nn" placeholder="Full name" style="flex:2;min-width:180px"><input id="nr" placeholder="Designation / role" style="flex:2;min-width:150px"><input id="nc" placeholder="Phone or e-mail (optional)" style="flex:2;min-width:170px"></div>
      ${ins.map(x => `<details style="margin-top:10px" open><summary><b>Details for “${E(x.title)}”</b> <span class="small mut">– printed into this person's letter</span></summary><div class="grid2" style="margin-top:6px">${(x.instr.fields || []).filter(f => !['emp_name', 'ba_rep'].includes(f.k)).map(f => fieldInput(f, 'pv-' + x.id + '-' + f.k, '')).join('')}</div></details>`).join('')}
      <div class="row" style="margin-top:10px"><span class="sp"></span><button class="btn" id="padd">Create link</button></div><div id="pnew"></div></div>
    <h2>People (${live.length})</h2>
    <div class="card list" style="padding:6px 14px">${people.map(p => `<div class="it" style="cursor:default"><span style="flex:1"><b>${E(p.name)}</b>${p.role ? ` <span class="small mut">· ${E(p.role)}</span>` : ''}<br><span class="small mut">${p.signed_at ? 'Signed ' + when(p.signed_at) : p.opened_at ? 'Opened ' + when(p.opened_at) : 'Not opened yet'}${p.contact ? ' · ' + E(p.contact) : ''}</span></span>
      ${P.req_training ? `<span class="tag ${p.training && p.training[P.req_training] ? 'ok' : 'warn'}">${p.training && p.training[P.req_training] ? '🎓 passed' : '🎓 pending'}</span>` : ''}<span class="tag ${ST[p.status][1]}">${ST[p.status][0]}</span>
      ${p.status === 'signed' ? `<button class="btn link" data-rec="${p.id}">Record</button>` : p.status !== 'revoked' ? `<button class="btn link" data-cp="${p.id}">Copy link</button><a class="btn link" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(shareText(P, p))}">WhatsApp</a><button class="btn link" data-rv="${p.id}">Revoke</button>` : ''}</div>`).join('') || '<div class="empty mut">No one yet.</div>'}</div>
    <div class="row"><span class="sp"></span>${live.some(p => p.status === 'signed') ? '<button class="btn sm" id="pxall">Executed copy – all signatories (PDF)</button>' : ''}${live.some(p => p.status !== 'signed') ? '<button class="btn ghost sm" id="pall">Copy all pending links</button>' : ''}</div>
    <div id="prec"></div>`;
  const byId = Object.fromEntries(people.map(p => [p.id, p]));
  const copy = async t => { try { await navigator.clipboard.writeText(t); toast('Copied'); } catch (e) { toast('Copy is blocked here – select and copy the link'); } };
  $('#main').querySelectorAll('[data-cp]').forEach(b => b.onclick = () => copy(shareText(P, byId[b.dataset.cp])));
  $('#main').querySelectorAll('[data-rv]').forEach(b => b.onclick = async () => { if (b.dataset.sure !== '1') { b.dataset.sure = '1'; b.textContent = 'Press again'; return; } await rpc('gq_sign_admin', { p_k: S.k, p_action: 'revoke', p_data: { person: +b.dataset.rv } }); vPack(id); });
  $('#main').querySelectorAll('[data-rec]').forEach(b => b.onclick = () => showRecord(+b.dataset.rec));
  const px = $('#pxall'); if (px) px.onclick = () => executed(live.filter(p => p.status === 'signed').map(p => p.id));
  const pa = $('#pall'); if (pa) pa.onclick = () => copy(live.filter(p => p.status !== 'signed').map(p => shareText(P, p)).join('\n\n'));
  const sb = $('#psupb'); if (sb) sb.onclick = async () => { const by = parseInt(String($('#psup').value).replace(/\D/g, ''), 10); if (!by) return toast('Type the number of the new pack (e.g. 7 for S-0007)');
    if (sb.dataset.sure !== '1') { sb.dataset.sure = '1'; sb.textContent = 'Press again – no new links can be added'; return; }
    try { await rpc('gq_sign_admin', { p_k: S.k, p_action: 'supersede', p_data: { id, by } }); vPack(id); } catch (e) { toast(e.message, 5000); } };
  $('#parch').onclick = async () => { await rpc('gq_sign_admin', { p_k: S.k, p_action: 'archive', p_data: { id } }); vPack(id); };
  $('#padd').onclick = async () => {
    const name = $('#nn').value.trim(), role = $('#nr').value.trim(), contact = $('#nc').value.trim(); if (name.length < 2) return toast('Type the person’s name');
    const vals = {}; ins.forEach(x => { const v = autoVals(x.instr, { name, role }); (x.instr.fields || []).forEach(f => { const el = document.getElementById('pv-' + x.id + '-' + f.k); if (el && el.value !== '') v[f.k] = el.value; }); vals[x.id] = v; });
    $('#padd').disabled = true;
    try { const r = await rpc('gq_sign_admin', { p_k: S.k, p_action: 'add_people', p_data: { pack: id, people: [{ name, role, contact, vals }] } });
      const p = { name, token: r[0].token }; const t = shareText(P, p);
      $('#pnew').innerHTML = `<div class="res ok" style="margin-top:10px"><b>Link ready for ${E(name)}</b><input readonly value="${E(signBase() + p.token)}" onclick="this.select()" style="margin:6px 0"><div class="row" style="gap:8px;flex-wrap:wrap"><button class="btn sm" id="ncopy">Copy message</button><a class="btn ghost sm" target="_blank" rel="noopener" href="https://wa.me/${/^\+?\d[\d\s-]{8,}$/.test(contact) ? contact.replace(/\D/g, '').replace(/^(\d{10})$/, '91$1') : ''}?text=${encodeURIComponent(t)}">Send on WhatsApp</a>${/@/.test(contact) ? `<a class="btn ghost sm" href="mailto:${E(contact)}?subject=${encodeURIComponent(P.title)}&body=${encodeURIComponent(t)}">Send by e-mail</a>` : ''}<a class="btn link" href="#sign/p/${id}" id="nref">Done – refresh list</a></div></div>`;
      $('#ncopy').onclick = () => copy(t); $('#nn').value = ''; $('#nr').value = ''; $('#nc').value = ''; $('#nref').onclick = e => { e.preventDefault(); vPack(id); };
    } catch (e) { toast(e.message, 5000); } $('#padd').disabled = false; };
}
async function showRecord(pid) {
  const r = await rpc('gq_sign_admin', { p_k: S.k, p_action: 'record', p_data: { person: pid } });
  const acks = r.acks || [];
  $('#prec').innerHTML = `<div class="card" id="recbox"><div class="row"><h2 style="flex:1">Signed record</h2><button class="btn sm noprint" id="xpdf">Executed copy (PDF)</button><button class="btn ghost sm noprint" onclick="window.print()">Print</button><button class="btn link noprint" onclick="document.getElementById('prec').innerHTML=''">Close</button></div>
    <table class="kv"><tr><th>Pack</th><td>${E(r.pack.ref)} · ${E(r.pack.title)}</td></tr><tr><th>Person</th><td>${E(r.name)}${r.role ? ' · ' + E(r.role) : ''}</td></tr>
    <tr><th>Typed name</th><td>${E(r.sig?.typed || '')}</td></tr>${r.sig?.drawn ? `<tr><th>Drawn signature</th><td><img src="${E(r.sig.drawn)}" style="max-width:240px;border:1px solid #dfe3ee;border-radius:6px"></td></tr>` : ''}
    <tr><th>Signed at</th><td>${when(r.signed_at)}</td></tr><tr><th>Opened at</th><td>${r.opened_at ? when(r.opened_at) : ''}</td></tr>
    <tr><th>Documents</th><td>${r.pack.items.map((x, n) => `${E(x.title)}${x.t === 'doc' ? ` – ${E(x.id)} v${E(x.version)}` : ''} · confirmed ${acks[n]?.at ? when(acks[n].at) : ''}${acks[n]?.full ? ' · opened the full text' : ''}`).join('<br>')}</td></tr>
    <tr><th>Device</th><td class="small">${E(r.ip || '')} · ${E(r.ua || '')}${r.sig?.tz ? ' · ' + E(r.sig.tz) : ''}</td></tr><tr><th>Fingerprint (SHA-256)</th><td class="small" style="word-break:break-all">${E(r.hash || '')}</td></tr></table></div>`;
  $('#recbox').scrollIntoView({ behavior: 'smooth' });
  $('#xpdf').onclick = () => executed(pid);
}
/* ---- the fully executed copy: every document as frozen in the pack, page-wise acceptance initials, signature page and audit trail ---- */
const xstrip = s => String(s ?? '').replace(/⟦p:[^|⟧]*\|([^⟧]*)⟧/g, '$1'), xinl = s => E(xstrip(s)).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>');
function xdoc(spec) {
  return (spec?.sections || []).filter(s => !/^(version history|process map)/i.test(s.h)).map(s => `<h2>${E(s.h)}</h2>` + (s.blocks || []).map(b => {
    if (b.p) return `<p>${xinl(b.p)}</p>`; if (b.h2) return `<p><b>${xinl(b.h2)}</b></p>`; if (b.note) return `<p><i>${xinl(b.note)}</i></p>`;
    if (b.b) return `<ul>${b.b.map(x => `<li>${xinl(x)}</li>`).join('')}</ul>`; if (b.n) return `<ol>${b.n.map(x => `<li>${xinl(x)}</li>`).join('')}</ol>`;
    if (b.t && !b.t.raci) return `<table class="tb">${b.t.cols ? `<tr>${b.t.cols.map(c => `<th>${xinl(c)}</th>`).join('')}</tr>` : ''}${(b.t.rows || []).map(r => `<tr>${r.map(c => `<td>${xinl(c)}</td>`).join('')}</tr>`).join('')}</table>`;
    return ''; }).join('')).join('');
}
async function executed(pids) {
  const when = d => new Date(d).toLocaleString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', second: '2-digit', timeZone: 'Asia/Kolkata' }) + ' IST';
  pids = [].concat(pids); toast('Preparing the executed copy…');
  let R; try { R = await Promise.all(pids.map(id => rpc('gq_sign_admin', { p_k: S.k, p_action: 'record', p_data: { person: id, full: true } }))); } catch (e) { return toast(e.message, 5000); }
  R = R.filter(r => r && r.status === 'signed'); if (!R.length) return toast('Only signed records have an executed copy');
  const r0 = R[0], items = r0.pack.items || [], multi = R.length > 1;
  const ini = r => (r.sig?.typed || r.name).split(/\s+/).filter(Boolean).map(w => w[0].toUpperCase()).join('.') + '.';
  const sdate = r => new Date(r.signed_at).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'Asia/Kolkata' });
  const foot = R.map(r => `${ini(r)} ${sdate(r)}`).join(' · ').replace(/"/g, '');
  const trOf = r => r.pack.req_training && r.training ? r.training[r.pack.req_training] : null;
  const bd = CRUX_INSTR.render({ id: 'x', parties: [] }, {}, { layout: 'plain' }).bodyCss;
  const docs = items.map((it, n) => `<section class="doc"><div class="dh">Document ${n + 1} of ${items.length} · ${E(it.t === 'doc' ? it.id + ' · version ' + it.version : it.id + (it.version ? ' · version ' + it.version : ''))}${multi && it.t === 'instr' ? ' · filled-in details as for ' + E(r0.name) + ' (each signatory\'s own copy carries their details)' : ''}</div>
    ${it.t === 'instr' && it.instr ? CRUX_INSTR.render(it.instr, (r0.vals || {})[it.id] || {}, { layout: 'plain', blanks: true }).html : `<div class="ix"><h1>${E(it.title)}</h1>${xdoc(it.spec)}</div>`}</section>`).join('');
  const row = (a, b) => `<tr><th>${a}</th><td>${b}</td></tr>`;
  const sigBlock = r => { const acks = r.acks || [], tr = trOf(r); return `<h2 class="c2">${E(r.name)}${r.role ? ' · ' + E(r.role) : ''}</h2>
    <table class="kv">${row('Typed name', E(r.sig?.typed || ''))}${r.sig?.drawn ? row('Drawn mark', `<img class="sigimg" src="${E(r.sig.drawn)}">`) : ''}${row('Initials on each page', E(ini(r)))}${row('Accepted', E(when(r.signed_at)))}
      ${r.created_at ? row('Link created', E(when(r.created_at)) + (r.created_by ? ' by ' + E(r.created_by) : '')) : ''}${row('Link opened', r.opened_at ? E(when(r.opened_at)) : '–')}
      ${items.map((it, n) => row('Confirmed: ' + E(it.title), acks[n]?.at ? E(when(acks[n].at)) + ' (device time)' + (acks[n]?.full ? ' · opened the full text' : '') : '–')).join('')}
      ${r.pack.req_training ? row('Training before signing', tr ? `${E(TRAIN[r.pack.req_training] || r.pack.req_training)} – passed ${E(tr.score)}/${E(tr.total)} on ${E(when(tr.at))}` : 'Required – no pass recorded') : ''}
      ${row('Network address', E(r.ip || '–'))}${row('Device', `<span style="font-size:8.5pt">${E(r.ua || '–')}${r.sig?.tz ? ' · ' + E(r.sig.tz) : ''}</span>`)}
      ${row('Fingerprint (SHA-256)', `<span style="word-break:break-all;font-family:monospace;font-size:8.5pt">${E(r.hash || '')}</span>`)}</table>`; };
  const html = `<!DOCTYPE html><html><head><meta charset="utf-8"><title>${E(r0.pack.ref)} – executed copy</title><style>
    @page { size: A4; margin: 20mm 18mm 24mm 22mm;
      @bottom-left { content: "${E(r0.pack.ref)} · page " counter(page) " of " counter(pages); font: 7.5pt Arial, sans-serif; color: #555; }
      @bottom-right { content: "Accepted electronically: ${foot}"; font: 7.5pt Arial, sans-serif; color: #555; width: 120mm; text-align: right; } }
    body { margin: 0; font: 10.5pt/1.5 "Times New Roman", Georgia, serif; } ${bd}
    .doc { break-before: page; } .dh { font: 8pt Arial, sans-serif; color: #555; border-bottom: .5pt solid #999; padding-bottom: 1.5mm; margin-bottom: 4mm; }
    table.kv { width: 100%; border-collapse: collapse; font-size: 9.5pt; margin: 3mm 0 6mm; break-inside: auto; } table.kv th, table.kv td { border: .5pt solid #444; padding: 1.6mm 2.2mm; text-align: left; vertical-align: top; } table.kv th { width: 32%; background: #f1f1f1; }
    h1.c { font: 700 15pt Arial, sans-serif; margin: 0 0 2mm; } h2.c2 { font: 700 11pt Arial, sans-serif; margin: 6mm 0 1mm; } .note { font: 8.5pt Arial, sans-serif; color: #444; border: .5pt solid #bbb; padding: 2.5mm; margin-top: 5mm; } .sigimg { max-height: 26mm; max-width: 80mm; }
  </style></head><body>
  <section><h1 class="c">Executed copy – electronic acceptance record</h1><p>${E(CRUX_INSTR.CO.name)} · CIN ${E(CRUX_INSTR.CO.cin)}</p>
    <table class="kv">${row('Reference', E(r0.pack.ref))}${row('Pack', E(r0.pack.title))}${row('Signatories in this copy', R.map(r => `${E(r.name)}${r.role ? ' · ' + E(r.role) : ''} – ${E(when(r.signed_at))}`).join('<br>'))}
      ${row('Documents', items.map((it, n) => `${n + 1}. ${E(it.title)} – ${E(it.t === 'doc' ? it.id + ' v' + it.version : it.id + (it.version ? ' v' + it.version : ''))}`).join('<br>'))}</table>
    <div class="note">Generated from the records frozen at the time of acceptance; each signatory's fingerprint (signature pages) lets anyone check that nothing has changed. Each acceptance is an electronic click-wrap acceptance (Information Technology Act, 2000, section 10A) with a typed name and, where given, a drawn mark. It is not a digital or electronic signature under the Second Schedule of that Act. Instruments that must be stamped or signed in ink (for example the Business Associate Agreement and the Deed of Indemnity) are executed on paper; this record does not replace that.</div></section>
  ${docs}
  <section class="doc"><h1 class="c">Signature pages and audit trail</h1>${R.map(sigBlock).join('')}</section>
  <script>window.PagedConfig={after:function(){setTimeout(function(){window.print()},300)}}<\/script><script src="${PAGED}"><\/script></body></html>`;
  let f = document.getElementById('xprintf'); if (f) f.remove(); f = document.createElement('iframe'); f.id = 'xprintf'; f.style.cssText = 'position:fixed;right:0;bottom:0;width:10px;height:10px;border:0;opacity:0'; document.body.appendChild(f); f.srcdoc = html;
}
function fieldInput(f, id, val) {
  const v = val !== undefined && val !== null && val !== '' ? val : (f.def || '');
  const inp = f.type === 'textarea' ? `<textarea id="${id}" rows="3">${E(v)}</textarea>` : f.type === 'select' ? `<select id="${id}">${(f.opts || []).map(o => `<option${o === v ? ' selected' : ''}>${E(o)}</option>`).join('')}</select>`
    : `<input id="${id}" type="${f.type === 'date' ? 'date' : f.type === 'number' || f.type === 'money' ? 'text' : 'text'}" ${f.type === 'money' || f.type === 'number' ? 'inputmode="numeric"' : ''} value="${E(v)}">`;
  return `<label class="fl"><span>${E(f.label)}${f.type === 'money' ? ' <span class="mut">(₹)</span>' : ''}</span>${inp}</label>`;
}

/* ---------- agreements & letters: fill in, see it on the real paper, print ---------- */
async function vInstrList() {
  $('#main').innerHTML = '<div class="loading">Loading…</div>';
  let L; try { L = await instruments(); } catch (e) { $('#main').innerHTML = subnav('print') + `<div class="card empty">The templates are not available yet (${E(e.message)}).</div>`; return; }
  const groups = [...new Set(L.map(x => x.group))];
  $('#main').innerHTML = `${subnav('print')}<h1>Agreements &amp; letters</h1>
    <p class="mut">Fill in the details, see exactly how it sits on stamp paper or letterhead, and print. Stamp-paper instruments start below the printed stamp; letters leave room for the letterhead. Templates are drafts until the Legal Consultant approves them.</p>
    ${groups.map(g => `<h2>${E(g)}</h2><div class="card list" style="padding:6px 14px">${L.filter(x => x.group === g).map(x => `<a class="it" href="#sign/print/${E(x.id)}"><span class="id">${E(x.id)}</span><span style="flex:1"><b>${E(x.title)}</b><br><span class="small mut">${E(CRUX_INSTR.LAYOUTS[x.layout]?.label || x.layout)} · from ${E((x.source || []).join(', '))}${x.esign ? ' · can be sent for e-acceptance' : ''}</span></span></a>`).join('')}</div>`).join('')}`;
}
async function vStudio(id) {
  $('#main').innerHTML = '<div class="loading">Loading…</div>';
  let L; try { L = await instruments(); } catch (e) { $('#main').innerHTML = `<div class="card empty">${E(e.message)}</div>`; return; }
  const it = L.find(x => x.id === id); if (!it) { $('#main').innerHTML = '<div class="card empty">Template not found.</div>'; return; }
  const saved = sgStore.get('v_' + id, {}), opt = Object.assign({ layout: it.layout, paper: 'A4', stampMM: 125, lhTop: 38, lhBottom: 22, guides: true }, sgStore.get('o_' + id, {}));
  document.body.classList.add('wide');
  $('#main').innerHTML = `${subnav('print')}<div class="row"><a href="#sign/print" class="btn ghost sm">← All templates</a><span class="sp"></span>${it.esign && canSign() ? '<button class="btn ghost sm" id="tsend">Send for e-acceptance</button>' : ''}${window.COMMENTS ? COMMENTS.button() : ''}<button class="btn ghost sm" id="tblank">Print blank</button><button class="btn sm" id="tprint">Print</button></div>
    <h1>${E(it.title)}</h1><p class="small mut">${E(it.id)} · template v${E(it.version)} · based on ${E((it.source || []).join(', '))} · draft until approved by the Legal Consultant${it.note ? ' · ' + E(it.note) : ''}</p>
    <div class="studio"><div class="sform card">
      <b>Paper</b><div class="opts sm" id="tlay" style="margin:6px 0">${Object.entries(CRUX_INSTR.LAYOUTS).map(([k, l]) => `<button class="opt${k === opt.layout ? ' sel' : ''}" data-l="${k}" title="${E(l.help)}">${E(l.label)}</button>`).join('')}</div>
      <div class="grid2"><label class="fl"><span>Paper size</span><select id="tpap">${Object.keys(CRUX_INSTR.PAPER).map(p => `<option${p === opt.paper ? ' selected' : ''}>${p}</option>`).join('')}</select></label>
      <label class="fl" id="tstampw"><span>Stamp area from the top (mm)</span><input id="tstamp" type="number" min="40" max="220" value="${opt.stampMM}"></label>
      <label class="fl" id="tlht"><span>Letterhead top / bottom (mm)</span><span class="row" style="gap:6px"><input id="tlhtop" type="number" min="10" max="80" value="${opt.lhTop}"><input id="tlhbot" type="number" min="10" max="60" value="${opt.lhBottom}"></span></label></div>
      <label class="small" style="display:flex;gap:6px;align-items:center;margin:6px 0 12px"><input type="checkbox" id="tguide" ${opt.guides ? 'checked' : ''}> Show the stamp / letterhead areas on screen (never printed)</label>
      <p class="small mut" id="thelp"></p>
      <b>Details</b><div id="tfields">${(it.fields || []).map(f => fieldInput(f, 'tf-' + f.k, saved[f.k])).join('')}</div>
      <div class="row" style="margin-top:10px"><button class="btn link" id="tclear">Clear details</button></div></div>
      <div class="sprev"><iframe id="tframe" title="Preview"></iframe><div class="small mut" id="tpages"></div></div></div>`;
  const read = () => { const v = {}; (it.fields || []).forEach(f => { const el = document.getElementById('tf-' + f.k); if (el && el.value !== '') v[f.k] = el.value; }); return v; };
  const readOpt = () => ({ layout: opt.layout, paper: $('#tpap').value, stampMM: +$('#tstamp').value || 125, lhTop: +$('#tlhtop').value || 38, lhBottom: +$('#tlhbot').value || 22, guides: $('#tguide').checked });
  const vis = () => { $('#tstampw').style.display = opt.layout === 'stamp' ? '' : 'none'; $('#tlht').style.display = opt.layout === 'letterhead' ? '' : 'none'; $('#thelp').textContent = CRUX_INSTR.LAYOUTS[opt.layout].help + (opt.layout === 'stamp' ? ' Measure the printed part on your stamp paper and set the height so the first line falls just below it.' : ''); };
  const docFor = (v, o, forPrint) => CRUX_INSTR.page(it, v, Object.assign({}, o, { logo: location.origin + location.pathname.replace(/[^/]*$/, '') + 'logo.png', guides: forPrint ? false : o.guides }),
    `<style>@media screen{body{background:#e4e8f1}.pagedjs_pages{display:flex;flex-direction:column;align-items:center;padding:14px 0}.pagedjs_page{background:#fff;box-shadow:0 2px 12px rgba(20,30,60,.18);margin:0 0 14px}}</style>
     <script>window.PagedConfig={auto:true,after:function(f){var n=document.querySelectorAll('.pagedjs_page').length;parent.postMessage({paged:1,n:n,print:${forPrint ? 1 : 0}},'*');${forPrint ? 'setTimeout(function(){window.print()},300);' : ''}fit();}};
     function fit(){var p=document.querySelector('.pagedjs_page');if(!p)return;var z=Math.min(1,(window.innerWidth-28)/p.offsetWidth);document.body.style.zoom=z;}window.addEventListener('resize',fit);<\/script><script src="${PAGED}"><\/script>`);
  let tmr;
  const draw = () => { clearTimeout(tmr); tmr = setTimeout(() => { const v = read(), o = readOpt(); sgStore.set('v_' + id, v); sgStore.set('o_' + id, o); $('#tframe').srcdoc = docFor(v, o, false); }, 450); };
  if (window.COMMENTS) { COMMENTS.attachFrame($('#tframe'), id); COMMENTS.wireButton(); }
  window.onmessage = e => { if (e.data && e.data.paged && !e.data.print && window.COMMENTS) COMMENTS.frameLoaded(); if (e.data && e.data.paged && !e.data.print) $('#tpages').textContent = `${e.data.n} page${e.data.n === 1 ? '' : 's'} · ${opt.layout === 'stamp' ? 'page 1 on the stamp paper, the rest on plain sheets of the same size' : CRUX_INSTR.LAYOUTS[opt.layout].label}`; };
  const printIt = v => { let f = document.getElementById('tprintf'); if (f) f.remove(); f = document.createElement('iframe'); f.id = 'tprintf'; f.style.cssText = 'position:fixed;right:0;bottom:0;width:10px;height:10px;border:0;opacity:0'; document.body.appendChild(f); f.srcdoc = docFor(v, readOpt(), true); toast('Preparing the print…'); };
  $('#tlay').querySelectorAll('[data-l]').forEach(b => b.onclick = () => { opt.layout = b.dataset.l; $('#tlay').querySelectorAll('.opt').forEach(x => x.classList.toggle('sel', x === b)); vis(); draw(); });
  $('#main').querySelectorAll('#tfields input, #tfields textarea, #tfields select, #tpap, #tstamp, #tlhtop, #tlhbot, #tguide').forEach(el => el.oninput = el.onchange = draw);
  $('#tclear').onclick = () => { if ($('#tclear').dataset.sure !== '1') { $('#tclear').dataset.sure = '1'; $('#tclear').textContent = 'Press again to clear'; return; } sgStore.set('v_' + id, {}); vStudio(id); };
  $('#tprint').onclick = () => { const v = read(); const miss = (it.fields || []).filter(f => !v[f.k] && !f.def).length; if (miss && $('#tprint').dataset.sure !== '1') { $('#tprint').dataset.sure = '1'; $('#tprint').textContent = `${miss} blank – print anyway?`; return; } $('#tprint').dataset.sure = ''; $('#tprint').textContent = 'Print'; printIt(v); };
  $('#tblank').onclick = () => printIt({});
  const ts = $('#tsend'); if (ts) ts.onclick = () => { SG.draft = { tpl: 'custom', title: it.title, intro: '', items: [instrItem(it)] }; location.hash = '#sign/new/custom'; };
  vis(); draw();
}
