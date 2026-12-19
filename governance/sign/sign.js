/* Crux – read and sign. A personal link (#t=…) opens a pack of documents frozen at the time it was sent.
   The person reads each one (key points first, full text one tap away), confirms each, then signs once at the end.
   Nothing company-internal is stored in this public repository: the content comes from CRUX Policy with the link. */
'use strict';
const SUPA = 'https://pahzxpileudulljgaciw.supabase.co', PUB = 'sb_publishable_L2ykSIC91lAxg1Verk-8yQ_rP9-p80F';
const $ = (s, el = document) => el.querySelector(s);
const E = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const S = { t: '', P: null, i: -1, acks: [], open: {} };
const store = { get(k, d) { try { return JSON.parse(localStorage.getItem('crux_sg_' + k)) ?? d; } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem('crux_sg_' + k, JSON.stringify(v)); } catch (e) {} } };
function toast(m) { const t = $('#toast'); t.textContent = m; t.classList.add('show'); clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove('show'), 3200); }
async function rpc(fn, body) {
  const r = await fetch(`${SUPA}/rest/v1/rpc/${fn}`, { method: 'POST', headers: { apikey: PUB, 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const j = await r.json().catch(() => null); if (!r.ok) throw new Error((j && j.message) || 'Error ' + r.status); return j;
}
const app = h => { $('#app').innerHTML = h; scrollTo(0, 0); };
const when = d => new Date(d).toLocaleString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Kolkata' }) + ' IST';
const strip = s => String(s ?? '').replace(/⟦p:[^|⟧]*\|([^⟧]*)⟧/g, '$1');
const inl = s => E(strip(s)).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>');

function docHTML(spec) {   // the controlled document, section by section
  return (spec?.sections || []).filter(s => !/^(version history|process map)/i.test(s.h)).map(s => `<h3>${E(s.h)}</h3>` + (s.blocks || []).map(b => {
    if (b.p) return `<p>${inl(b.p)}</p>`; if (b.h2) return `<p><b>${inl(b.h2)}</b></p>`; if (b.note) return `<p class="mut">${inl(b.note)}</p>`;
    if (b.b) return `<ul>${b.b.map(x => `<li>${inl(x)}</li>`).join('')}</ul>`; if (b.n) return `<ol>${b.n.map(x => `<li>${inl(x)}</li>`).join('')}</ol>`;
    if (b.t && !b.t.raci) return `<table>${b.t.cols ? `<tr>${b.t.cols.map(c => `<th>${inl(c)}</th>`).join('')}</tr>` : ''}${(b.t.rows || []).map(r => `<tr>${r.map(c => `<td>${inl(c)}</td>`).join('')}</tr>`).join('')}</table>`;
    return ''; }).join('')).join('');
}
const items = () => S.P.items || [];
const minutes = it => it.t === 'doc' ? Math.max(2, Math.round(JSON.stringify(it.spec || {}).length / 4500)) : 3;

async function boot() {
  const m = /[#&]t=([a-f0-9]{30,})/.exec(location.hash) || /[?&]t=([a-f0-9]{30,})/.exec(location.search);
  if (!m) return app('<div class="card"><h1>Link not complete</h1><p>Please open the full link that HR sent you.</p></div>');
  S.t = m[1];
  try { S.P = await rpc('gq_sign_open', { p_t: S.t }); } catch (e) { return app(`<div class="card"><h1>Cannot open</h1><p>${E(e.message)}</p></div>`); }
  $('#hdr').textContent = S.P.title;
  if (S.P.status === 'signed') return done();
  S.acks = store.get(S.t, []).slice(0, items().length);
  welcome();
}

function steps(cur) { return `<div class="steps">${items().map((_, n) => `<i class="${S.acks[n] ? 'done' : n === cur ? 'on' : ''}"></i>`).join('')}<i class="${cur === items().length ? 'on' : ''}"></i></div>`; }

const TRN = { ba: 'Business Associates – from invoice to payout', induction: 'One Crux – the induction' };
const trained = () => !S.P.req_training || (S.P.training && S.P.training[S.P.req_training]);
const trainCard = () => S.P.req_training ? `<div class="card" style="border-left:4px solid ${trained() ? '#2fbf71' : '#b26a00'}"><b>${trained() ? '✓ Training complete' : 'Step 1 – complete the training'}</b><p class="small">${E(TRN[S.P.req_training] || S.P.req_training)}${trained() ? ` · passed ${E(new Date(S.P.training[S.P.req_training].at).toLocaleDateString('en-IN'))}` : ' – about 15 minutes, with a short assessment. You can sign only after passing it.'}</p>${trained() ? '' : `<a class="btn" href="../training/?course=${encodeURIComponent(S.P.req_training)}&s=${S.t}">Start the training →</a>`}</div>` : '';
function welcome() {
  const total = items().reduce((a, it) => a + minutes(it), 0);
  app(`<div class="card"><p class="mut small">${E(S.P.ref)}</p><h1>Hello ${E(S.P.name)},</h1>
    <p>${S.P.intro ? E(S.P.intro).replace(/\n/g, '<br>') : 'Crux has shared these documents with you. Please read each one, confirm it, and sign once at the end.'}</p>
    <ul class="list">${items().map((it, n) => `<li><span class="ix ${S.acks[n] ? 'ok' : ''}">${S.acks[n] ? '✓' : n + 1}</span><span><b>${E(it.title)}</b><br><span class="mut small">${it.t === 'doc' ? `${E(it.id)} · version ${E(it.version)} · about ${minutes(it)} min` : 'For your acceptance'}</span></span></li>`).join('')}</ul>
    <p class="mut small">About ${total} minutes. You can stop and come back to this link; your ticks are kept on this device.</p></div>${trainCard()}
    <div class="bar"><button class="btn" id="go">${S.acks.some(Boolean) ? 'Continue' : 'Start reading'}</button></div>`);
  $('#go').onclick = () => show(Math.max(0, S.acks.findIndex(a => !a) === -1 ? items().length : S.acks.findIndex(a => !a)));
}

function show(i) {
  S.i = i; if (i >= items().length) return sign();
  const it = items()[i], ok = !!S.acks[i];
  let body;
  if (it.t === 'doc') {
    body = `<p class="mut small">${E(it.id)} · version ${E(it.version)}${it.owner ? ' · owner: ' + E(it.owner) : ''}</p><h1>${E(it.title)}</h1>
      ${it.gist ? `<p class="gist">${inl(it.gist)}</p>` : ''}
      ${(it.points || []).length ? `<h3>Important for you</h3><ul class="pts">${it.points.map(p => `<li>${inl(p)}</li>`).join('')}</ul>` : ''}
      <p class="mut small" style="margin-top:12px">The points above are a summary. The full document below is what applies.</p>
      <button class="btn ghost" id="full" style="width:100%">${S.open[i] ? 'Hide the full document' : 'Read the full document'}</button>
      <div class="full" id="fulltext" ${S.open[i] ? '' : 'hidden'}>${S.open[i] ? docHTML(it.spec) : ''}</div>`;
  } else {
    const vals = (S.P.vals || {})[it.id] || {};
    const r = window.CRUX_INSTR.render(it.instr, vals, { layout: 'plain', guides: false, blanks: true });
    body = `<p class="mut small">For your acceptance</p><h1>${E(it.title)}</h1><style>${r.bodyCss}</style><div class="letter">${r.html}</div>`;
  }
  const conf = it.t === 'doc' ? `I have read and understood <b>${E(it.title)}</b> (version ${E(it.version)}) and I will follow it.` : E(it.confirm || 'I have read this document and I accept its terms.');
  app(`${steps(i)}<p class="mut small">Document ${i + 1} of ${items().length}</p><div class="card">${body}
    <label class="ack ${ok ? 'on' : ''}" id="ackl"><input type="checkbox" id="ack" ${ok ? 'checked' : ''}><span>${conf}</span></label></div>
    <div class="bar"><button class="btn ghost" id="back">Back</button><button class="btn" id="next" ${ok ? '' : 'disabled'}>${i === items().length - 1 ? 'Go to signing' : 'Next'}</button></div>`);
  const f = $('#full'); if (f) f.onclick = () => { S.open[i] = !S.open[i]; const ft = $('#fulltext'); if (S.open[i] && !ft.innerHTML) ft.innerHTML = docHTML(it.spec); ft.hidden = !S.open[i]; f.textContent = S.open[i] ? 'Hide the full document' : 'Read the full document'; };
  $('#ack').onchange = e => { S.acks[i] = e.target.checked ? { ok: true, id: it.id, v: it.version, at: new Date().toISOString(), full: !!S.open[i] } : null; store.set(S.t, S.acks); $('#ackl').classList.toggle('on', e.target.checked); $('#next').disabled = !e.target.checked; };
  $('#back').onclick = () => i ? show(i - 1) : welcome();
  $('#next').onclick = () => show(i + 1);
}

function sign() {
  const miss = items().findIndex((_, n) => !S.acks[n]); if (miss >= 0) return show(miss);
  if (!trained()) { toast('Please complete the training first'); return welcome(); }
  app(`${steps(items().length)}<div class="card"><h1>Sign</h1>
    <p>You confirmed:</p><ul class="list">${items().map(it => `<li><span class="ix ok">✓</span><span>${E(it.title)}${it.t === 'doc' ? ` <span class="tag">v${E(it.version)}</span>` : ''}</span></li>`).join('')}</ul>
    <div class="decl">I confirm that I have read and understood the documents listed above, that I had the opportunity to ask questions about them, and that I agree to follow them. I agree to accept them electronically, and I understand that my acceptance below is recorded with the date, time and the exact versions shown, and has the same effect as my signature on paper.</div>
    <label class="f" for="nm">Type your full name</label><input class="t" id="nm" autocomplete="name" value="">
    <label class="f">Sign with your finger or mouse <span class="mut small">(optional)</span></label><canvas class="pad" id="pad"></canvas>
    <button class="btn link" id="clr">Clear signature</button>
    <label class="ack" id="agl"><input type="checkbox" id="ag"><span>I agree to the declaration above.</span></label></div>
    <div class="bar"><button class="btn ghost" id="back">Back</button><button class="btn" id="sub" disabled>Sign and submit</button></div>`);
  const pad = $('#pad'), ctx = pad.getContext('2d'); let drawing = false, drawn = false;
  const fit = () => { const r = pad.getBoundingClientRect(), d = devicePixelRatio || 1; pad.width = r.width * d; pad.height = r.height * d; ctx.scale(d, d); ctx.lineWidth = 2.2; ctx.lineCap = 'round'; ctx.strokeStyle = '#0d1b5e'; };
  fit();
  const pos = e => { const r = pad.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  pad.onpointerdown = e => { e.preventDefault(); drawing = true; drawn = true; pad.setPointerCapture(e.pointerId); ctx.beginPath(); ctx.moveTo(...pos(e)); };
  pad.onpointermove = e => { if (!drawing) return; ctx.lineTo(...pos(e)); ctx.stroke(); };
  pad.onpointerup = () => { drawing = false; };
  $('#clr').onclick = () => { ctx.clearRect(0, 0, pad.width, pad.height); drawn = false; };
  const upd = () => { $('#sub').disabled = !($('#ag').checked && $('#nm').value.trim().length >= 3); $('#agl').classList.toggle('on', $('#ag').checked); };
  $('#nm').oninput = upd; $('#ag').onchange = upd;
  $('#back').onclick = () => show(items().length - 1);
  $('#sub').onclick = async () => {
    $('#sub').disabled = true; $('#sub').textContent = 'Submitting…';
    let img = ''; if (drawn) { const c = document.createElement('canvas'); c.width = 480; c.height = 160; c.getContext('2d').drawImage(pad, 0, 0, 480, 160); img = c.toDataURL('image/png'); }
    try {
      await rpc('gq_sign_submit', { p_t: S.t, p_data: { acks: S.acks, name: $('#nm').value.trim(), drawn: img, agree: true, tz: Intl.DateTimeFormat().resolvedOptions().timeZone } });
      store.set(S.t, []); S.P = await rpc('gq_sign_open', { p_t: S.t }); done();
    } catch (e) { toast(e.message); $('#sub').disabled = false; $('#sub').textContent = 'Sign and submit'; }
  };
}

function done() {
  const P = S.P;
  app(`<div class="cert"><div class="ok">✓ Signed</div><h1>${E(P.title)}</h1>
    <table><tr><th>Signed by</th><td>${E(P.sig?.typed || P.name)}${P.role ? '<br><span class="mut small">' + E(P.role) + '</span>' : ''}</td></tr>
    <tr><th>Date and time</th><td>${P.signed_at ? when(P.signed_at) : ''}</td></tr><tr><th>Pack</th><td>${E(P.ref)}</td></tr>
    <tr><th>Documents accepted</th><td>${items().map(it => `${E(it.title)}${it.t === 'doc' ? ` – ${E(it.id)}, version ${E(it.version)}` : ''}`).join('<br>')}</td></tr>
    <tr><th>Record fingerprint</th><td class="mono">${E(P.hash || '')}</td></tr></table>
    <p class="small mut">This record is kept by Crux HR. Keep this page for your reference.</p>
    <button class="btn ghost noprint" onclick="print()">Print or save as PDF</button></div>`);
}
boot();
