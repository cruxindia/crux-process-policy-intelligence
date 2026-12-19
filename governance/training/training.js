/* One Crux – interactive induction. Content is fetched from CRUX Policy (Supabase) with the training code or a personal link;
   nothing company-internal is stored in this public repository. */
'use strict';
const SUPA = 'https://pahzxpileudulljgaciw.supabase.co', PUB = 'sb_publishable_L2ykSIC91lAxg1Verk-8yQ_rP9-p80F';
const T = { code: '', k: '', base: null, C: null, cid: 'induction', me: null, prog: {}, score: 0, total: 0, voice: false, sign: '' };
const $ = (s, el = document) => el.querySelector(s);
const E = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const app = () => $('#app');
const NS = k => 'crux_tr_' + (['prog', 'score', 'recorded', 'final', 'run'].includes(k) && T.cid !== 'induction' ? T.cid + '_' : '') + (T.sign && ['prog', 'score', 'recorded', 'final', 'run'].includes(k) ? T.sign.slice(0, 8) + '_' : '') + k;
const store = { get(k, d) { try { return JSON.parse(localStorage.getItem(NS(k))) ?? d; } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem(NS(k), JSON.stringify(v)); } catch (e) {} } };
function toast(m) { const t = $('#toast'); t.textContent = m; t.classList.add('show'); clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove('show'), 2400); }
async function rpc(fn, body) {
  const r = await fetch(`${SUPA}/rest/v1/rpc/${fn}`, { method: 'POST', headers: { apikey: PUB, 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const j = await r.json().catch(() => null); if (!r.ok) throw new Error((j && j.message) || 'Error ' + r.status); return j;
}
function speak(text) {
  if (!T.voice || !('speechSynthesis' in window)) return;
  speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(text);
  const v = speechSynthesis.getVoices(); u.voice = v.find(x => /en-IN/i.test(x.lang)) || v.find(x => /^en/i.test(x.lang)) || null; u.rate = 1; speechSynthesis.speak(u);
}

/* ---------------- boot ---------------- */
async function boot() {
  const u = new URL(location.href);
  T.k = u.searchParams.get('k') || (() => { try { return localStorage.getItem('crux_k') || ''; } catch (e) { return ''; } })();
  T.code = u.searchParams.get('code') || store.get('code', '');
  T.want = u.searchParams.get('course') || '';
  if (u.searchParams.get('s')) { T.sign = u.searchParams.get('s'); T.k = T.sign; T.code = ''; }   // opened from a sign-off link: that link is the key
  if (u.searchParams.has('k') || u.searchParams.has('code') || u.searchParams.has('s')) { if (u.searchParams.get('k')) try { localStorage.setItem('crux_k', T.k); } catch (e) {} history.replaceState(null, '', u.pathname); }
  T.voice = store.get('voice', false);
  if (T.k || T.code) { try { await load(); return start(); } catch (e) { return gate(e.message); } }
  gate();
}
async function load() {
  const r = await rpc('gq_training', { p_code: T.code || null, p_k: T.k || null });
  if (!r || !r.content) throw new Error('The training is not available yet.');
  T.base = r.content; T.me = r.me; if (T.code && !T.sign) store.set('code', T.code);
}
function courses() { const b = T.base; return [Object.assign({ id: 'induction', short: 'Induction' }, b, { courses: undefined })].concat(b.courses || []); }
function pick(id) { const c = courses().find(x => x.id === id) || courses()[0]; T.cid = c.id; T.C = c; T.prog = store.get('prog', {}); const sc = store.get('score', [0, 0]); T.score = sc[0]; T.total = sc[1]; return store.get('run', null) ? home() : register(); }

/* ---------------- who is taking the course (about 5 seconds with HRMS prefill) ---------------- */
async function register(edit) {
  const pf = store.get('profile', null);
  if (!T.form) { try { T.form = await rpc('gq_training_form', { p_code: T.code || null, p_k: T.k || null }); } catch (e) { T.form = { scopes: [], clients: [], designations: [], branches: [], managers: [] }; } }
  const F = T.form;
  if (pf && !edit) {
    app().innerHTML = `<div class="center"><div class="reg"><img src="logo.png" class="brandlogo" alt="CRUX"><h1>${E(T.C.title)}</h1>
      <div class="who"><b style="font-size:17px">${E(pf.name)}</b><br><span class="mut">${E(pf.emp_id)} · ${E(pf.designation)} · ${E(pf.branch)}</span></div>
      <button class="btn" id="go" style="width:100%">Start as ${E(pf.name.split(' ')[0])} ▶</button><button class="btn light" id="ed" style="width:100%;margin-top:8px">Not you, or details changed?</button><div class="err" id="err"></div></div></div>`;
    $('#go').onclick = () => begin(pf); $('#ed').onclick = () => register(true); return;
  }
  const v = Object.assign({ emp_id: '', mobile: '', name: T.me?.name || '', doj: '', designation: '', branch: '', manager: '', clients: [], scopes: [] }, pf || {});
  const opt = (list, cur, ph) => `<option value="">${ph}</option>` + [...new Set([...(list || []), ...(cur ? [cur] : [])])].map(x => `<option${x === cur ? ' selected' : ''}>${E(x)}</option>`).join('') + '<option value="__other">Other…</option>';
  const chips = (k, list) => `<div class="chips" data-chips="${k}">${[...new Set([...(list || []), ...v[k]])].map(x => `<button type="button" class="chip${v[k].includes(x) ? ' on' : ''}" data-v="${E(x)}">${E(x)}</button>`).join('')}<button type="button" class="chip add" data-add="${k}">+ other</button></div>`;
  app().innerHTML = `<div class="center"><div class="reg"><h1>Before you start</h1><p class="mut" style="margin:0">${F.roster ? 'Enter your employee ID and mobile number – the rest fills in from HR records. Check it and tap Start.' : 'So HR knows you have completed it. Tap to choose; it takes a few seconds.'}</p>
    <div class="g2"><div><label>Employee ID (as in HRMS)</label><input id="emp" autocomplete="off" value="${E(v.emp_id)}" placeholder="e.g. CRX1234" style="text-transform:uppercase"></div>
      <div><label>Mobile number</label><input id="mob" type="tel" inputmode="numeric" maxlength="14" autocomplete="tel" value="${E(v.mobile)}" placeholder="10 digits"></div></div>
    <div id="fnd"></div>
    <label>Full name</label><input id="nm" autocomplete="name" value="${E(v.name)}">
    <div class="g2"><div><label>Designation</label><select id="des">${opt(F.designations, v.designation, 'Choose…')}</select></div>
      <div><label>Location / branch</label><select id="br">${opt(F.branches, v.branch, 'Choose…')}</select></div></div>
    <div class="g2"><div><label>Date of joining</label><input id="doj" type="date" value="${E(v.doj || '')}" max="${new Date().toISOString().slice(0, 10)}"></div>
      <div><label>Reporting manager</label><input id="mgr" list="mgrs" value="${E(v.manager)}" placeholder="Type or pick"><datalist id="mgrs">${(F.managers || []).map(m => `<option value="${E(m)}">`).join('')}</datalist></div></div>
    <label>Client(s) you work for <span style="font-weight:400">– tap all that apply</span></label>${chips('clients', F.clients)}
    <label>Scope of work <span style="font-weight:400">– tap all that apply</span></label>${chips('scopes', F.scopes)}
    <div class="err" id="err"></div><button class="btn" id="go" style="width:100%;margin-top:6px">Start ▶</button></div></div>`;
  const R = app();
  R.querySelectorAll('select').forEach(sel => sel.onchange = () => { if (sel.value === '__other') { const t = (prompt('Type it') || '').trim(); if (t) { const o = document.createElement('option'); o.textContent = t; sel.insertBefore(o, sel.lastElementChild); sel.value = t; } else sel.value = ''; } });
  R.querySelectorAll('[data-chips]').forEach(box => box.onclick = e => { const b = e.target.closest('.chip'); if (!b) return; const k = box.dataset.chips;
    if (b.dataset.add) { const t = (prompt('Type it') || '').trim(); if (t && !v[k].includes(t)) { v[k].push(t); const n = document.createElement('button'); n.type = 'button'; n.className = 'chip on'; n.dataset.v = t; n.textContent = t; box.insertBefore(n, b); } return; }
    const x = b.dataset.v; if (v[k].includes(x)) v[k] = v[k].filter(y => y !== x); else v[k].push(x); b.classList.toggle('on'); });
  let lk = '';
  const look = async () => { const id = $('#emp').value.trim(), m = $('#mob').value.replace(/\D/g, '').slice(-10); if (!F.roster || id.length < 2 || m.length !== 10 || lk === id + m) return; lk = id + m;
    try { const r = await rpc('gq_training_lookup', { p_code: T.code || null, p_k: T.k || null, p_emp: id, p_mobile: m });
      if (!r.found) { $('#fnd').innerHTML = '<div class="mut" style="margin-top:8px">Not found in HR records – please fill in the details below.</div>'; return; }
      const set = (sel, val) => { const el = $(sel); if (!val) return; if (el.tagName === 'SELECT' && ![...el.options].some(o => o.value === val || o.textContent === val)) { const o = document.createElement('option'); o.textContent = val; el.insertBefore(o, el.lastElementChild); } el.value = val; el.classList.add('ok'); };
      set('#nm', r.name); set('#des', r.designation); set('#br', r.branch); set('#doj', r.doj); set('#mgr', r.manager);
      ['clients', 'scopes'].forEach(k => (r[k] || []).forEach(x => { if (!v[k].includes(x)) v[k].push(x); const box = R.querySelector(`[data-chips="${k}"]`); let b = [...box.querySelectorAll('.chip')].find(c => c.dataset.v === x);
        if (!b) { b = document.createElement('button'); b.type = 'button'; b.className = 'chip'; b.dataset.v = x; b.textContent = x; box.insertBefore(b, box.lastElementChild); } b.classList.add('on'); }));
      $('#fnd').innerHTML = `<div class="found">✓ Found you in HR records, ${E(r.name.split(' ')[0])}. Check the details and tap Start.</div>`;
    } catch (e) { $('#fnd').innerHTML = `<div class="mut" style="margin-top:8px">${E(e.message)}</div>`; } };
  $('#emp').onblur = look; $('#mob').oninput = () => { if ($('#mob').value.replace(/\D/g, '').length >= 10) look(); }; $('#emp').oninput = () => { lk = ''; };
  $('#go').onclick = () => begin({ emp_id: $('#emp').value.trim().toUpperCase(), mobile: $('#mob').value.replace(/\D/g, '').slice(-10), name: $('#nm').value.trim(), designation: $('#des').value, branch: $('#br').value,
    doj: $('#doj').value, manager: $('#mgr').value.trim(), clients: v.clients, scopes: v.scopes });
}
async function begin(pf) {
  const err = t => { const el = $('#err'); if (el) el.textContent = t; };
  if (!pf.emp_id) return err('Enter your employee ID'); if (!/^\d{10}$/.test(pf.mobile)) return err('Enter a 10-digit mobile number'); if (pf.name.length < 2) return err('Enter your full name');
  if (!pf.designation || pf.designation === '__other') return err('Choose your designation'); if (!pf.branch || pf.branch === '__other') return err('Choose your location / branch'); if (!pf.scopes.length) return err('Tap at least one scope of work');
  const b = $('#go'); if (b) b.disabled = true;
  try { const r = await rpc('gq_training_start', { p_code: T.code || null, p_k: T.k || null, p_profile: pf, p_course: T.cid });
    store.set('profile', pf); store.set('run', r.run); if (r.already) toast('You have already passed this course – you can take it again'); home(); }
  catch (e) { err(e.message); if (b) b.disabled = false; }
}
function start() {
  const all = courses();
  if (T.want && all.some(c => c.id === T.want)) return pick(T.want);
  if (all.length === 1) return pick(all[0].id);
  app().innerHTML = `<div class="center"><div class="gate" style="max-width:520px"><img src="logo.png" class="brandlogo" alt="CRUX"><h1>Crux training</h1><p style="color:#5b6478;margin:0 0 10px">Choose a course.</p>
    ${all.map(c => `<button class="btn${c.id === 'induction' ? '' : ' ghost'} course" data-c="${E(c.id)}" style="width:100%;margin:6px 0;text-align:left;${c.id === 'induction' ? '' : 'color:#1f3b73;border:1.5px solid #1f3b73'}"><b>${E(c.title)}</b><br><small style="font-weight:400">${c.chapters.length} chapters${c.final ? ' · final assessment' : ''}</small></button>`).join('')}</div></div>`;
  app().querySelectorAll('.course').forEach(b => b.onclick = () => pick(b.dataset.c));
}
function gate(msg) {
  app().innerHTML = `<div class="center"><div class="gate"><img src="logo.png" class="brandlogo" alt="CRUX – You can bank on us"><h1>One Crux</h1><p style="color:#5b6478;margin:0">Your 15-minute induction – watch, tap, play.</p>
    <input id="code" placeholder="TRAINING CODE" autocomplete="off" value="${E(T.code)}"><button class="btn" id="go" style="width:100%">Start</button>
    <p style="font-size:13px;color:#a8322d;min-height:18px">${E(msg || '')}</p><p style="font-size:12.5px;color:#5b6478">HR gives you the training code.</p></div></div>`;
  const go = async () => { T.code = $('#code').value.trim().toUpperCase(); if (!T.code) return; $('#go').disabled = true; try { await load(); start(); } catch (e) { gate(e.message); } };
  $('#go').onclick = go; $('#code').onkeydown = e => { if (e.key === 'Enter') go(); }; $('#code').focus();
}

/* ---------------- home ---------------- */
function home() {
  speechSynthesis && speechSynthesis.cancel && speechSynthesis.cancel();
  const ch = T.C.chapters, done = ch.filter(c => T.prog[c.id]).length, pct = done / ch.length, R = 32, L = 2 * Math.PI * R;
  const next = ch.findIndex(c => !T.prog[c.id]);
  app().innerHTML = `<div class="home"><header><span class="logowhite"><img src="logo.png" alt="CRUX"></span><div><h1>${E(T.C.title)}</h1><p>${E(T.C.intro)}</p></div>
    <div class="ring"><svg width="74" height="74"><circle cx="37" cy="37" r="${R}" stroke="#ffffff26" stroke-width="7" fill="none"/><circle cx="37" cy="37" r="${R}" stroke="#2fbf71" stroke-width="7" fill="none" stroke-linecap="round" stroke-dasharray="${L}" stroke-dashoffset="${L * (1 - pct)}" style="transition:stroke-dashoffset 1s"/></svg><b>${done}/${ch.length}</b></div></header>
    <div class="top-actions">${next >= 0 ? `<button class="btn" style="--c:#c8102e" id="cont">${done ? 'Continue' : 'Start'} ▶</button>` : `<button class="btn" style="--c:#2fbf71" id="cert">🎓 Get my certificate</button>`}
      <button class="btn ghost" id="voice">${T.voice ? '🔊 Narration on' : '🔈 Narration off'}</button>${done ? '<button class="btn ghost" id="reset">↺ Start over</button>' : ''}${courses().length > 1 && !T.sign ? '<button class="btn ghost" id="sw">☰ Courses</button>' : ''}</div>
    <div class="path">${ch.map((c, i) => `<button class="tile${T.prog[c.id] ? ' done' : ''}${i > 0 && !T.prog[ch[i - 1].id] && !T.prog[c.id] && i !== next ? ' lock' : ''}" data-i="${i}" style="animation-delay:${i * 60}ms"><span class="st">${T.prog[c.id] ? '✓' : i + 1}</span><span class="ic">${c.icon}</span><b>${E(c.title)}</b><small>${c.scenes.length} scenes · ${c.check.length} quick ${c.check.length > 1 ? 'checks' : 'check'}</small></button>`).join('')}</div></div>`;
  app().querySelectorAll('.tile').forEach(b => b.onclick = () => play(+b.dataset.i, 0));
  const c = $('#cont'); if (c) c.onclick = () => play(next, 0);
  const ce = $('#cert'); if (ce) ce.onclick = cert;
  $('#voice').onclick = () => { T.voice = !T.voice; store.set('voice', T.voice); if (T.voice) speak('Narration is on.'); home(); };
  const sw = $('#sw'); if (sw) sw.onclick = () => { T.want = ''; start(); };
  const rs = $('#reset'); if (rs) rs.onclick = () => { if (rs.dataset.s !== '1') { rs.dataset.s = '1'; rs.textContent = 'Press again to start over'; return; } T.prog = {}; store.set('prog', {}); store.set('score', [0, 0]); store.set('final', null); store.set('recorded', null); T.score = 0; T.total = 0; home(); };
}

/* ---------------- player ---------------- */
function play(ci, si) {
  const c = T.C.chapters[ci]; if (!c) return home();
  const steps = c.scenes.length + c.check.length;
  if (si >= steps) { T.prog[c.id] = true; store.set('prog', T.prog); burst(); return ci + 1 < T.C.chapters.length ? interlude(ci) : cert(); }
  const isQ = si >= c.scenes.length, sc = isQ ? null : c.scenes[si];
  app().innerHTML = `<div class="player" style="--c:${c.color}"><div class="ph"><button id="home" title="All chapters">✕</button><b>${c.icon} ${E(c.title)}</b><button id="vc" title="Narration">${T.voice ? '🔊' : '🔈'}</button></div>
    <div class="bar">${Array.from({ length: steps }, (_, i) => `<i class="${i < si ? 'd' : i === si ? 'o' : ''}"></i>`).join('')}</div>
    <div class="stage"><div class="art" id="art"></div><div class="say" id="say">${isQ ? 'Quick check' : E(sc.say)}</div>
    <div class="nav"><button class="btn light" id="back"${si ? '' : ' disabled'}>←</button><span class="sp hint" id="hint"></span><button class="btn" id="next">${isQ ? 'Check' : 'Next →'}</button></div></div></div>`;
  $('#home').onclick = home; $('#vc').onclick = () => { T.voice = !T.voice; store.set('voice', T.voice); $('#vc').textContent = T.voice ? '🔊' : '🔈'; if (T.voice && sc) speak(sc.say); else speechSynthesis.cancel(); };
  $('#back').onclick = () => play(ci, si - 1);
  const next = $('#next'); next.onclick = () => play(ci, si + 1);
  const ctx = { next, hint: t => $('#hint').textContent = t, gate: (t) => { next.disabled = true; $('#hint').textContent = t || ''; }, open: () => { next.disabled = false; $('#hint').textContent = ''; next.classList.add('pulse'); } };
  if (isQ) { quiz(c.check[si - c.scenes.length], ctx); }
  else { (ART[sc.art] || ART.none)($('#art'), sc.data || {}, ctx); speak(sc.say); }
  let x0 = null; const st = $('.stage');
  st.addEventListener('touchstart', e => { if (!e.target.closest('.swc,.pool,.doors,.quiz')) x0 = e.touches[0].clientX; }, { passive: true });
  st.addEventListener('touchend', e => { if (x0 === null) return; const dx = e.changedTouches[0].clientX - x0; x0 = null; if (dx < -70 && !next.disabled) next.click(); else if (dx > 70 && si) play(ci, si - 1); });
}
function interlude(ci) {
  const c = T.C.chapters[ci], n = T.C.chapters[ci + 1];
  app().innerHTML = `<div class="center"><div class="gate"><div style="font-size:64px;animation:spinY 1s ease">🏅</div><h1>${E(c.title)} – done!</h1><p style="color:#5b6478">Next: ${n.icon} ${E(n.title)}</p>
    <div style="display:flex;gap:10px;justify-content:center;margin-top:16px"><button class="btn light" id="h">All chapters</button><button class="btn" style="--c:${n.color}" id="n">Next chapter ▶</button></div></div></div>`;
  $('#h').onclick = home; $('#n').onclick = () => play(ci + 1, 0); speak(`${c.title}, done. Next: ${n.title}.`);
}
function quiz(q, ctx, cb) {
  ctx.gate('Pick an answer'); ctx.next.textContent = 'Next →';
  const order = q.options.map((o, i) => i);
  $('#art').innerHTML = `<div class="quiz"><h2>${E(q.q)}</h2>${order.map(i => `<button class="o" data-i="${i}">${E(q.options[i])}</button>`).join('')}<div id="why"></div></div>`;
  speak(q.q + ' ' + q.options.join('. '));
  let first = true;
  $('#art').querySelectorAll('.o').forEach(b => b.onclick = () => {
    const ok = +b.dataset.i === q.a;
    if (first) { if (cb) cb(ok); else { T.total++; if (ok) T.score++; store.set('score', [T.score, T.total]); } first = false; }
    b.classList.add(ok ? 'ok' : 'bad'); if (!ok) { b.classList.add('shake'); } else { burst(18); }
    $('#art').querySelectorAll('.o').forEach(x => { if (+x.dataset.i === q.a) x.classList.add('ok'); x.disabled = true; });
    $('#why').innerHTML = `<div class="why"><b>${ok ? 'Right!' : 'Not quite.'}</b> ${E(q.why)}</div>`; speak((ok ? 'Right. ' : 'Not quite. ') + q.why); ctx.open();
  });
}

/* ---------------- scenes ---------------- */
const ART = {
  none(el) { el.innerHTML = ''; },
  claim(el, d) {   // interactive: approved bank credit → share → indicative incentive (same rule as the claim calculator)
    const v = { credit: d.credit, share: d.share, fixed: d.fixed }, R = n => '₹' + Math.round(n).toLocaleString('en-IN');
    const sl = (k, lab, min, max, st) => `<label style="display:block;margin:6px 0;font-size:14px">${lab} <b id="v_${k}"></b><input type="range" min="${min}" max="${max}" step="${st}" value="${v[k]}" data-k="${k}" style="width:100%"></label>`;
    el.innerHTML = `<div style="max-width:440px;margin:auto;text-align:left">${sl('credit', 'Approved bank credit (GST included)', 0, 400000, 1000)}${sl('share', 'Your share %', 40, 90, 1)}${sl('fixed', 'Fixed amount set off', 0, 150000, 1000)}<table id="ct" style="width:100%;border-collapse:collapse;margin-top:8px;font-size:15px"></table></div>`;
    const draw = () => {
      const base = v.credit * 100 / (100 + d.gst), gs = base * v.share / 100, net = gs - v.fixed;
      $('#v_credit', el).textContent = R(v.credit); $('#v_share', el).textContent = v.share + '%'; $('#v_fixed', el).textContent = R(v.fixed);
      $('#ct', el).innerHTML = [['GST removed (' + d.gst + '%)', '– ' + R(v.credit - base)], ['Eligible collection', R(base)], ['Gross share (' + v.share + '%)', R(gs)], ['Less fixed amount', '– ' + R(v.fixed)], [net >= 0 ? 'Indicative incentive' : 'No incentive this month', net >= 0 ? R(net) : 'shortfall ' + R(-net)]]
        .map((r, i) => `<tr style="${i === 4 ? 'font-weight:700;border-top:2px solid var(--c)' : ''}"><td style="padding:5px 0">${r[0]}</td><td style="text-align:right">${r[1]}</td></tr>`).join('');
    };
    el.querySelectorAll('input').forEach(i => i.oninput = () => { v[i.dataset.k] = +i.value; draw(); }); draw();
  },
  india(el, d) {
    const X = lon => (lon - 68) / 29 * 400 + 20, Y = lat => (37 - lat) / 29 * 440 + 10, ho = d.cities.find(c => c[3]);
    el.innerHTML = `<div class="big-year">2005<small>serving India’s lenders since</small></div><svg class="india" viewBox="0 0 440 460">
      ${d.cities.filter(c => !c[3]).map((c, i) => `<line x1="${X(ho[1])}" y1="${Y(ho[2])}" x2="${X(c[1])}" y2="${Y(c[2])}" stroke="var(--c)" stroke-opacity=".25" stroke-width="1.5" style="animation-delay:${.3 + i * .07}s"/>`).join('')}
      ${d.cities.map((c, i) => `<g><circle class="dot${c[3] ? ' ho' : ''}" cx="${X(c[1])}" cy="${Y(c[2])}" r="${c[3] ? 9 : 5.5}" fill="${c[3] ? '#c8102e' : 'var(--c)'}" style="animation-delay:${i * .07}s"><title>${E(c[0])}</title></circle>${c[3] ? `<text x="${X(c[1]) - 14}" y="${Y(c[2]) + 4}" text-anchor="end" font-size="13" font-weight="700" fill="#c8102e">Thane HO</text>` : ''}</g>`).join('')}
      <text x="430" y="450" text-anchor="end" font-size="12" fill="#5b6478">${d.cities.length} locations · Crux Branches &amp; Business Associates</text></svg>`;
  },
  services(el, d, x) { flips(el, d.items, x, 'g2', 'Tap each card'); },
  values(el, d, x) { flips(el, d.items, x, 'g3', 'Tap all six'); },
  myth(el, d, x) {
    x.gate('Tap the card');
    el.innerHTML = `<button class="flip myth" id="m"><div class="in"><div class="f"><span class="stamp" style="color:#b26a00">MYTH OR FACT?</span><b>“${E(d.myth)}”</b><small>Tap to reveal</small></div><div class="b"><span class="stamp">MYTH</span>${E(d.fact)}</div></div></button>`;
    $('#m').onclick = () => { $('#m').classList.add('on'); speak(d.fact); x.open(); };
  },
  network(el, d) {
    el.innerHTML = `<div class="net"><div class="side"><span class="em">🏢</span><b>${E(d.a[0])}</b><p style="color:#5b6478;font-size:14px">${E(d.a[1])}</p></div>
      <div class="mid">🤝<br>One Crux<br>standard</div><div class="side"><span class="em">🏬</span><b>${E(d.b[0])}</b><p style="color:#5b6478;font-size:14px">${E(d.b[1])}</p></div></div>`;
  },
  vision(el, d) {
    el.innerHTML = `<div class="vis"><div><span class="em">🔭</span><span><b>Vision</b><br>${E(d.vision)}</span></div><div style="animation-delay:.6s"><span class="em">🧭</span><span><b>Mission</b><br>${E(d.mission)}</span></div></div>`;
  },
  pyramid(el, d) {
    const n = d.levels.length;
    el.innerHTML = `<div class="pyr">${d.levels.map((l, i) => `<div style="width:${40 + i * 60 / (n - 1)}%;background:hsl(${222 - i * 8} ${55 - i * 4}% ${26 + i * 7}%);animation-delay:${i * .38}s">${i === 0 ? '⚖️ ' : ''}${E(l)}</div>`).join('')}<div class="arrow">▲ higher always wins</div></div>`;
  },
  golden(el, d) { el.innerHTML = `<div class="gold">${d.items.map((t, i) => `<div style="animation-delay:${i * .5}s"><span style="animation-delay:${i * .5}s">🏅</span>${E(t)}</div>`).join('')}</div>`; },
  org(el, d, x) {
    x.hint('Tap a level to see what it does');
    el.innerHTML = `<div class="org">${d.levels.map((l, i) => `${i ? `<i style="animation-delay:${i * .25}s"></i>` : ''}<button data-i="${i}" style="animation-delay:${i * .25}s;width:${58 + i * 7}%">${E(l[0])}<small>${E(l[1])}</small></button>`).join('')}</div>`;
    el.querySelectorAll('button').forEach(b => b.onclick = () => { el.querySelectorAll('button').forEach(z => z.classList.toggle('on', z === b && !b.classList.contains('on'))); speak(d.levels[+b.dataset.i].join('. ')); });
  },
  noself(el, d) {
    el.innerHTML = `<div><div class="ms"><div class="person"><span class="em">🧑‍💼</span>Maker<br><small style="color:#5b6478">${E(d.maker)}</small></div><div class="doc">📄</div><div class="person"><span class="em">👩‍💼</span>Checker<br><small style="color:#5b6478">${E(d.checker)}</small></div></div>
      <div class="selfx">🚫 Same person on both sides? Never.</div></div>`;
  },
  doa(el, d) {
    el.innerHTML = `<div style="width:100%;max-width:620px;position:relative"><div class="stairs">${d.steps.map((s, i) => `<div style="height:${30 + i * 17}%;animation-delay:${i * .2}s">${E(s)}</div>`).join('')}</div><span class="coin">🪙</span>
      <p style="text-align:center;color:#5b6478;font-size:14px;margin:12px 0 0">${E(d.note)}</p></div>`;
  },
  flow(el, d) {
    const n = d.steps.length;
    el.innerHTML = `<div class="flow">${d.steps.map((s, i) => `<div style="animation-delay:${i * 8 / n}s"><span class="em">${s[0]}</span>${E(s[1])}</div>`).join('')}</div>`;
  },
  order(el, d, x) {
    x.gate('Tap the steps in order');
    const pool = d.steps.map((s, i) => i).sort(() => Math.random() - .5); let k = 0;
    el.innerHTML = `<div class="order"><div class="slots" id="sl"><span style="background:none;color:#9aa3b5">Your order appears here…</span></div><div class="pool">${pool.map(i => `<button data-i="${i}">${E(d.steps[i])}</button>`).join('')}</div></div>`;
    el.querySelectorAll('.pool button').forEach(b => b.onclick = () => {
      if (+b.dataset.i === k) { if (!k) $('#sl').innerHTML = ''; $('#sl').insertAdjacentHTML('beforeend', `<span>${k + 1}. ${E(d.steps[k])}</span>`); b.remove(); k++; if (k === d.steps.length) { burst(24); x.open(); toast('Perfect order!'); } }
      else { b.classList.remove('shake'); void b.offsetWidth; b.classList.add('shake'); }
    });
  },
  tat(el, d) {
    el.innerHTML = `<svg class="scale" viewBox="0 0 440 260"><rect x="212" y="70" width="16" height="160" fill="#c9cfdd"/><rect x="150" y="226" width="140" height="14" rx="7" fill="#c9cfdd"/>
      <g class="beam"><rect x="60" y="64" width="320" height="12" rx="6" fill="var(--c)"/><line x1="90" y1="76" x2="90" y2="130" stroke="#5b6478"/><line x1="350" y1="76" x2="350" y2="130" stroke="#5b6478"/>
      <rect x="40" y="130" width="100" height="40" rx="10" fill="#fff4dc" stroke="#e5b65a"/><text x="90" y="155" text-anchor="middle" font-size="13" font-weight="700">⏱ ${E(d.a)}</text>
      <rect x="290" y="130" width="120" height="50" rx="10" fill="#e7f5ee" stroke="#1d7a4a"/><text x="350" y="160" text-anchor="middle" font-size="13" font-weight="700">✅ ${E(d.b)}</text></g></svg>`;
  },
  kit(el, d) { el.innerHTML = `<div class="kit">${d.items.map((t, i) => `<div style="animation-delay:${i * .35}s"><span class="em">${t[0]}</span>${E(t[1])}</div>`).join('')}</div>`; },
  swipe(el, d, x) {
    x.gate('Answer every card'); let i = 0, right = 0;
    const show = () => {
      if (i >= d.cards.length) { el.innerHTML = `<div class="sw"><div style="font-size:64px">🎉</div><h2>${right} of ${d.cards.length} right</h2></div>`; burst(24); x.open(); return; }
      const c = d.cards[i];
      el.innerHTML = `<div class="sw"><div class="hint">${i + 1} / ${d.cards.length}</div><div class="swc" id="c">${E(c[0])}</div><div class="swb"><button class="no" id="n" title="Wrong">✗</button><button class="yes" id="y" title="Right">✓</button></div><div class="fb" id="fb"></div></div>`;
      speak(c[0]);
      const ans = ok => { const good = ok === c[1]; if (good) right++; $('#c').classList.add(ok ? 'r' : 'l'); $('#fb').className = 'fb ' + (good ? 'ok' : 'bad'); $('#fb').textContent = (good ? '✔ ' : '✘ ') + c[2]; speak(c[2]);
        el.querySelectorAll('.swb button').forEach(b => b.disabled = true); setTimeout(() => { i++; show(); }, 2300); };
      $('#n').onclick = () => ans(false); $('#y').onclick = () => ans(true);
      let x0 = null; const card = $('#c');
      card.addEventListener('pointerdown', e => { x0 = e.clientX; card.setPointerCapture(e.pointerId); card.style.transition = 'none'; });
      card.addEventListener('pointermove', e => { if (x0 !== null) card.style.transform = `translateX(${e.clientX - x0}px) rotate(${(e.clientX - x0) / 12}deg)`; });
      card.addEventListener('pointerup', e => { const dx = e.clientX - (x0 ?? e.clientX); x0 = null; card.style.transition = ''; card.style.transform = ''; if (Math.abs(dx) > 80) ans(dx > 0); });
    };
    show();
  },
  shield(el, d) {
    el.innerHTML = `<div class="sh"><div class="g"><b>✅ Always</b><ul>${d.good.map((t, i) => `<li style="animation-delay:${.3 + i * .3}s">${E(t)}</li>`).join('')}</ul></div><div class="x"><b>⛔ Never</b><ul>${d.bad.map((t, i) => `<li style="animation-delay:${1.2 + i * .3}s">${E(t)}</li>`).join('')}</ul></div></div>`;
  },
  breach(el, d) {
    el.innerHTML = `<div style="text-align:center"><div class="phone">📱</div><div class="chip" id="ml">✉ ${E(d.mail)}</div><p style="color:#5b6478;margin-top:14px">${E(d.note)}</p></div>`;
    $('#ml').onclick = async () => { try { await navigator.clipboard.writeText(d.mail); toast('Copied'); } catch (e) {} };
  },
  facts(el, d) {
    el.innerHTML = `<div class="facts">${d.facts.map((f, i) => `<div style="animation-delay:${i * .25}s"><b data-n="${E(f[0])}">${E(f[0])}</b><span>${E(f[1])}</span></div>`).join('')}</div>`;
    el.querySelectorAll('b[data-n]').forEach((b, i) => { const m = b.dataset.n.match(/^(\d+)(.*)$/); if (!m) return; const to = +m[1]; let v = 0; setTimeout(() => { const t = setInterval(() => { v = Math.min(to, v + Math.max(1, Math.ceil(to / 18))); b.textContent = v + m[2]; if (v >= to) clearInterval(t); }, 45); }, i * 250); });
  },
  notice(el, d) {
    const mx = Math.max(...d.rows.map(r => r[1]));
    el.innerHTML = `<div class="bars">${d.rows.map((r, i) => `<div class="r"><span>${E(r[0])}</span><i style="width:${Math.max(18, r[1] / mx * 100)}%;animation-delay:${i * .3}s">${r[1]} days</i></div>`).join('')}</div>`;
  },
  rights(el, d, x) { flips(el, d.items, x, 'g3', 'Tap each right'); },
  route(el, d, x) {
    x.gate('Sort every case'); let i = 0;
    const show = () => {
      if (i >= d.cases.length) { el.innerHTML = `<div class="route"><div style="font-size:64px">🚪✨</div><h2>You know where to go.</h2><div class="doors">${d.doors.map(o => `<button class="ok" disabled>${E(o[0])}<small>${E(o[1])}</small></button>`).join('')}</div></div>`; burst(24); x.open(); return; }
      const c = d.cases[i];
      el.innerHTML = `<div class="route"><div class="hint">${i + 1} / ${d.cases.length}</div><div class="case">“${E(c[0])}”</div><div class="doors">${d.doors.map((o, j) => `<button data-j="${j}">${E(o[0])}<small>${E(o[1])}</small></button>`).join('')}</div></div>`;
      speak(c[0]);
      el.querySelectorAll('.doors button').forEach(b => b.onclick = () => {
        const ok = +b.dataset.j === c[1];
        b.classList.add(ok ? 'ok' : 'bad'); if (!ok) { b.classList.add('shake'); speak('Try another door.'); return; }
        speak(d.doors[c[1]].join('. ')); el.querySelectorAll('.doors button').forEach(z => z.disabled = true); setTimeout(() => { i++; show(); }, 1600);
      });
    };
    show();
  },
};
function flips(el, items, x, cls, hint) {
  const seen = new Set(); x.gate(hint);
  el.innerHTML = `<span class="count" id="cnt">0/${items.length}</span><div class="grid ${cls}">${items.map((t, i) => `<button class="flip" data-i="${i}" style="animation:rise .5s ${i * .12}s ease both"><div class="in"><div class="f"><span class="em">${t[0]}</span><b>${E(t[1])}</b><small>tap</small></div><div class="b">${E(t[2])}</div></div></button>`).join('')}</div>`;
  el.querySelectorAll('.flip').forEach(b => b.onclick = () => {
    b.classList.toggle('on'); const i = +b.dataset.i; speak(items[i][1] + '. ' + items[i][2]);
    seen.add(i); $('#cnt').textContent = `${seen.size}/${items.length}`; if (seen.size === items.length) x.open();
  });
}
function burst(n = 40) {
  const c = document.createElement('canvas'); c.className = 'confetti'; c.width = innerWidth; c.height = innerHeight; document.body.appendChild(c);
  const g = c.getContext('2d'), cols = ['#c8102e', '#1f3b73', '#2fbf71', '#f2b632', '#7a3fb0', '#2f5bb7'];
  const P = Array.from({ length: n }, () => ({ x: innerWidth / 2, y: innerHeight / 2.4, vx: (Math.random() - .5) * 14, vy: -Math.random() * 12 - 4, r: Math.random() * 6 + 4, c: cols[Math.random() * cols.length | 0], a: Math.random() * 6 }));
  let f = 0; (function step() { g.clearRect(0, 0, c.width, c.height); P.forEach(p => { p.vy += .45; p.x += p.vx; p.y += p.vy; p.a += .2; g.save(); g.translate(p.x, p.y); g.rotate(p.a); g.fillStyle = p.c; g.fillRect(-p.r / 2, -p.r / 4, p.r, p.r / 2); g.restore(); }); if (++f < 70) requestAnimationFrame(step); else c.remove(); })();
}

/* ---------------- certificate ---------------- */
/* ---------------- final assessment (courses with a pass mark) ---------------- */
function finalTest() {
  const F = T.C.final, qs = F.qs.map((q, i) => ({ q, i })).sort(() => Math.random() - .5); let n = 0, right = 0;
  const step = () => {
    if (n >= qs.length) {
      const pct = Math.round(right / qs.length * 100), passed = pct >= F.pass, prev = store.get('final', null) || { tries: 0 };
      store.set('final', { right, total: qs.length, pct, passed, tries: prev.tries + 1, best: Math.max(prev.best || 0, pct) });
      if (passed) { burst(60); return cert(); }
      const run = store.get('run', null), pf = store.get('profile', null);
      if (run && pf) rpc('gq_training_done', { p_code: T.code || null, p_k: T.k || null, p_name: pf.name, p_branch: pf.branch, p_score: right, p_total: qs.length, p_course: T.cid, p_passed: false, p_run: run }).catch(() => {});
      app().innerHTML = `<div class="center"><div class="cert"><div style="font-size:40px">📘</div><h1>${right} of ${qs.length} – ${pct}%</h1><p>You need ${F.pass}% to pass. Look again at the explanations and try once more – there is no limit on attempts.</p>
        <div style="display:flex;gap:10px;justify-content:center"><button class="btn light" id="h">Chapters</button><button class="btn" id="re">Retry the assessment</button></div></div></div>`;
      $('#h').onclick = home; $('#re').onclick = finalTest; return;
    }
    const { q } = qs[n];
    app().innerHTML = `<div class="player" style="--c:#1f3b73"><div class="ph"><button id="home" title="All chapters">✕</button><b>🎯 Final assessment · ${n + 1} of ${qs.length}</b><span></span></div>
      <div class="stage"><div class="art" id="art"></div><div class="nav"><span class="sp hint" id="hint"></span><button class="btn" id="next" disabled>Next →</button></div></div></div>`;
    $('#home').onclick = home;
    const next = $('#next');
    quiz(q, { next, hint: t => $('#hint').textContent = t, gate: t => { next.disabled = true; $('#hint').textContent = t || ''; }, open: () => { next.disabled = false; $('#hint').textContent = ''; } }, ok => { if (ok) right++; });
    next.onclick = () => { n++; step(); };
  };
  step();
}
function cert() {
  const all = T.C.chapters.every(c => T.prog[c.id]); if (!all) return home();
  const fin = store.get('final', null);
  if (T.C.final && !(fin && fin.passed)) {
    app().innerHTML = `<div class="center"><div class="cert"><div style="font-size:40px">🎯</div><h1>Final assessment</h1><p>${T.C.final.qs.length} questions. You need ${T.C.final.pass}% to pass and can retry as often as you need.</p>${fin ? `<p class="mut">Last attempt: ${fin.pct}% (${fin.tries} attempt${fin.tries > 1 ? 's' : ''})</p>` : ''}
      <div style="display:flex;gap:10px;justify-content:center"><button class="btn light" id="h">Back</button><button class="btn" id="go">Start</button></div></div></div>`;
    $('#h').onclick = home; $('#go').onclick = finalTest; return;
  }
  const [sc, tt] = fin && T.C.final ? [fin.right, fin.total] : store.get('score', [T.score, T.total]), name = T.me?.name || store.get('name', '');
  let rec = store.get('recorded', null); const run = store.get('run', null), pf = store.get('profile', null);
  if (!rec && run && pf) {
    app().innerHTML = '<div class="center"><div class="cert"><div style="font-size:40px">⏳</div><p>Recording your completion…</p></div></div>';
    rpc('gq_training_done', { p_code: T.code || null, p_k: T.k || null, p_name: pf.name, p_branch: pf.branch, p_score: sc, p_total: tt, p_course: T.cid, p_passed: true, p_run: run })
      .then(r => { store.set('recorded', { name: pf.name, branch: pf.branch, at: r.at }); cert(); })
      .catch(e => { toast(e.message); store.set('run', null); app().innerHTML = `<div class="center"><div class="cert"><p>${E(e.message)}</p><button class="btn" onclick="location.reload()">Try again</button></div></div>`; });
    return;
  }
  app().innerHTML = `<div class="center"><div class="cert"><img src="logo.png" class="brandlogo" alt="CRUX"><div style="font-size:40px">🎓</div><div style="letter-spacing:2px;font-size:11.5px;color:#5b6478">CRUX RISK MANAGEMENT PRIVATE LIMITED · CIN U74999MH2015PTC271164</div><h1>Certificate of completion</h1>
    ${rec ? `<p>This is to certify that</p><div class="nm">${E(rec.name)}</div><p>has completed <b>${E(T.C.title)}</b><br>${E(rec.branch || '')}</p><p style="color:#5b6478;font-size:14px">${T.C.final ? 'Final assessment' : 'Quick checks'}: ${sc} of ${tt} right${T.C.final ? '' : ' first time'} · ${new Date(rec.at).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}</p>
      <p style="font-size:13px;color:#5b6478">${E(T.C.outro)}</p><div class="noprint" style="display:flex;gap:10px;justify-content:center;margin-top:14px"><button class="btn light" id="h">Back</button><button class="btn" onclick="print()">Print / save PDF</button>${T.sign ? `<a class="btn" style="--c:#2fbf71" href="../sign/#t=${E(T.sign)}">Continue to sign-off →</a>` : ''}</div>`
    : `<p>Well done – all ${T.C.chapters.length} chapters complete${T.C.final ? ' and the final assessment passed' : ''}. Enter your details for your certificate. HR receives a record that you finished.</p>
      <input id="nm" placeholder="Your full name" value="${E(name)}"><input id="br" placeholder="Branch / department">
      <div style="display:flex;gap:10px;justify-content:center;margin-top:10px"><button class="btn light" id="h">Back</button><button class="btn" id="sv">Get certificate</button></div>`}
    <p style="font-size:11px;color:#9aa3b5;margin-top:14px">Based on ${E(T.C.sources)}</p></div></div>`;
  burst(60); speak(rec ? 'Congratulations, ' + rec.name : 'Well done. All chapters complete.');
  $('#h').onclick = home;
  const sv = $('#sv'); if (sv) sv.onclick = async () => {
    const n = $('#nm').value.trim(), b = $('#br').value.trim(); if (n.length < 2) return toast('Enter your name');
    sv.disabled = true;
    try { const r = await rpc('gq_training_done', { p_code: T.code || null, p_k: T.k || null, p_name: n, p_branch: b, p_score: sc, p_total: tt, p_course: T.cid, p_passed: true }); store.set('name', n); store.set('recorded', { name: n, branch: b, at: r.at }); cert(); }
    catch (e) { toast(e.message); sv.disabled = false; }
  };
}
boot();
