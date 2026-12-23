/* One Crux – interactive training (induction, Business Associates, field executives). Content is fetched from CRUX Policy
   (Supabase) with the training code or a personal link; nothing company-internal is stored in this public repository.
   23-Dec-2026: twelve languages, natural pre-recorded narration (no robotic browser voice), role-plays, real situations,
   spot-the-mistake, and a signed undertaking for field executives. */
'use strict';
const SUPA = 'https://pahzxpileudulljgaciw.supabase.co', PUB = 'sb_publishable_L2ykSIC91lAxg1Verk-8yQ_rP9-p80F';
const T = { code: '', k: '', base0: null, base: null, C: null, cid: 'induction', me: null, prog: {}, score: 0, total: 0, voice: true, sign: '', lang: 'en', pack: null, langs: ['en'] };
const $ = (s, el = document) => el.querySelector(s);
const E = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const app = () => $('#app');
const NS = k => 'crux_tr_' + (['prog', 'score', 'recorded', 'final', 'run', 'undertaken'].includes(k) && T.cid !== 'induction' ? T.cid + '_' : '') + (T.sign && ['prog', 'score', 'recorded', 'final', 'run', 'undertaken'].includes(k) ? T.sign.slice(0, 8) + '_' : '') + k;
const store = { get(k, d) { try { return JSON.parse(localStorage.getItem(NS(k))) ?? d; } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem(NS(k), JSON.stringify(v)); } catch (e) {} } };
function toast(m) { const t = $('#toast'); t.textContent = m; t.classList.add('show'); clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove('show'), 2600); }
async function rpc(fn, body) {
  const r = await fetch(`${SUPA}/rest/v1/rpc/${fn}`, { method: 'POST', headers: { apikey: PUB, 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const j = await r.json().catch(() => null); if (!r.ok) throw new Error((j && j.message) || 'Error ' + r.status); return j;
}
const auth = () => ({ p_code: T.code || null, p_k: T.k || null });

/* ---------------- languages ---------------- */
const LANGS = { en: ['English', 'English'], hi: ['हिन्दी', 'Hindi'], mr: ['मराठी', 'Marathi'], gu: ['ગુજરાતી', 'Gujarati'], bn: ['বাংলা', 'Bengali'], or: ['ଓଡ଼ିଆ', 'Odia'], as: ['অসমীয়া', 'Assamese'],
  ta: ['தமிழ்', 'Tamil'], te: ['తెలుగు', 'Telugu'], kn: ['ಕನ್ನಡ', 'Kannada'], ml: ['മലയാളം', 'Malayalam'], pa: ['ਪੰਜਾਬੀ', 'Punjabi'] };
/* The words of the player itself. Kept as strict JSON between the markers: the translation pipeline reads it from here. */
const UI_EN = /*UI*/{
 "gate_title": "One Crux", "gate_sub": "Crux training – watch, tap, try it out.", "code_ph": "TRAINING CODE", "start": "Start", "gate_note": "HR gives you the training code.",
 "pick_lang": "Choose your language", "language": "Language", "courses_title": "Crux training", "choose_course": "Choose a course.", "n_chapters": "{n} chapters", "with_final": "final check",
 "before": "Before you start", "reg_roster": "Enter your employee ID and mobile number – the rest fills in from HR records. Check it and tap Start.", "reg_plain": "So HR knows you've completed it. It only takes a few seconds.",
 "emp_id": "Employee ID (as in HRMS)", "emp_id_ba": "Your ID at your firm (or your mobile number)", "mobile": "Mobile number", "mobile_ph": "10 digits", "full_name": "Full name", "designation": "Designation", "branch": "Location / branch",
 "doj": "Date of joining", "manager": "Reporting manager", "type_pick": "Type or pick", "clients": "Client(s) you work for", "scopes": "Scope of work", "tap_all": "– tap all that apply", "choose": "Choose…", "other": "Other…", "add_other": "+ other", "type_it": "Type it",
 "where_work": "Where do you work?", "w_crux": "A Crux branch", "w_ba": "A Business Associate", "ba_firm": "Name of your firm (the Business Associate)",
 "not_found": "Not found in HR records – please fill in the details below.", "found": "✓ Found you in HR records, {name}. Check the details and tap Start.",
 "start_as": "Start as {name} ▶", "not_you": "Not you, or details changed?",
 "err_emp": "Enter your employee ID", "err_mob": "Enter a 10-digit mobile number", "err_name": "Enter your full name", "err_des": "Choose your designation", "err_br": "Choose your location / branch", "err_scope": "Tap at least one scope of work", "err_work": "Tell us where you work", "err_firm": "Type the name of your firm",
 "already": "You've already passed this course – you're welcome to take it again", "cont": "Continue", "get_cert": "🎓 Get my certificate", "voice_on": "🔊 Narration on", "voice_off": "🔈 Narration off",
 "start_over": "↺ Start over", "press_again": "Press again to start over", "courses_btn": "☰ Courses", "scenes_checks": "{n} scenes · {m} quick question(s)", "all_chapters": "All chapters",
 "quick_check": "Quick question", "next": "Next →", "check": "Check", "pick_answer": "Pick an answer", "right": "Right!", "not_quite": "Not quite.",
 "done_ch": "{t} – done!", "next_up": "Next: {t}", "next_ch": "Next chapter ▶",
 "tap_cards": "Tap each card", "tap_six": "Tap all six", "tap_card": "Tap the card", "tap_level": "Tap a level to see what it does", "tap_order": "Tap the steps in order", "answer_all": "Answer every card", "sort_all": "Sort every one",
 "myth_q": "MYTH OR FACT?", "tap_reveal": "Tap to reveal", "myth": "MYTH", "tap": "tap", "order_here": "Your order appears here…", "perfect": "Perfect order!", "n_right": "{r} of {n} right", "wrong_btn": "Wrong", "right_btn": "Right",
 "always": "✅ Always", "never": "⛔ Never", "know_where": "You know where to go.", "copied": "Copied", "days": "{n} days", "vision": "Vision", "mission": "Mission",
 "since": "serving India’s lenders since", "ho": "Thane HO", "locations": "{n} locations · Crux branches & Business Associates", "higher_wins": "▲ the higher rule always wins",
 "maker": "Maker", "checker": "Checker", "never_same": "🚫 The same person on both sides? Never.", "one_standard": "One Crux standard",
 "c_credit": "Approved bank credit (GST included)", "c_share": "Your share %", "c_fixed": "Fixed amount set off", "c_gst": "GST removed ({p}%)", "c_elig": "Eligible collection", "c_gross": "Gross share ({p}%)", "c_less": "Less fixed amount", "c_inc": "Indicative incentive", "c_none": "No incentive this month", "c_short": "shortfall {v}",
 "chat_play": "▶ Play the conversation", "chat_next": "Next line ▶", "chat_hint": "Play the whole conversation", "situation": "Choose what you'd do", "try_again": "Try another answer.", "next_sit": "Next ▶",
 "spot_hint": "Tap the wrong lines, then press Check", "spot_count": "{n} selected", "spot_res": "You found {f} of {m}.", "spot_miss": "Missed", "spot_wrong": "This one was fine",
 "final_title": "Final check", "final_intro": "{n} questions. You need {p}% to pass, and you can try again as many times as you like.", "last_try": "Last attempt: {p}% ({t} attempt(s))", "back": "Back",
 "final_n": "🎯 Final check · {n} of {m}", "final_fail": "You need {p}% to pass. Read the explanations once more and try again – there's no limit.", "retry": "Try the final check again", "chapters": "Chapters",
 "recording": "Recording that you've finished…", "try_again_btn": "Try again", "company": "CRUX RISK MANAGEMENT PRIVATE LIMITED · CIN U74999MH2015PTC271164", "cert_title": "Certificate of completion",
 "certify": "This is to certify that", "has_completed": "has completed", "final_score": "Final check: {s} of {t} right", "quick_score": "Quick questions: {s} of {t} right first time",
 "print": "Print / save PDF", "to_sign": "Continue to sign-off →", "well_done": "Well done – all {n} chapters are complete. Enter your details for your certificate. HR gets a record that you finished.",
 "name_ph": "Your full name", "branch_ph": "Branch / department", "get_certificate": "Get my certificate", "based_on": "Based on {s}", "enter_name": "Enter your name", "congrats": "Congratulations, {name}!",
 "u_step": "One last step – your undertaking", "u_tick": "Tick each point to confirm", "u_show_en": "Show the English text too", "u_name": "Type your full name", "u_sign": "Sign here with your finger or mouse", "u_clear": "Clear",
 "u_submit": "Sign my undertaking", "u_need_ticks": "Please tick every point", "u_need_sig": "Please sign in the box", "u_done": "Undertaking signed on {d} · reference U-{id}", "u_print": "Print my undertaking",
 "u_doc": "Undertaking", "u_signed_by": "Signed by {name} · {d}", "u_ref": "Reference U-{id} · fingerprint {h}", "u_version": "Version {v}", "u_lang": "Language shown: {l}"
}/*UI*/;
const u = (k, v) => { let s = (T.pack && T.pack.ui && T.pack.ui[k]) || UI_EN[k] || k; if (v) for (const [a, b] of Object.entries(v)) s = s.split('{' + a + '}').join(b); return s; };
const fnv = s => { const b = new TextEncoder().encode(s); let h = 0x811c9dc5; for (const x of b) { h ^= x; h = Math.imul(h, 16777619) >>> 0; } return h.toString(16).padStart(8, '0') + b.length.toString(36); };
const SKIP = new Set(['art', 'id', 'icon', 'color', 'src', 'sources', 'undertaking', 'cities', 'version', 'date', 'mail', 'doc']);
const tl = s => /[A-Za-z]{2}/.test(s) && !/^[a-z]{1,3}$/.test(s);
function localize(o, k) {
  if (!T.pack || !T.pack.s) return o;
  if (typeof o === 'string') return tl(o) ? (T.pack.s[fnv(o)] ?? o) : o;
  if (Array.isArray(o)) return o.map(x => localize(x, k));
  if (o && typeof o === 'object') { const r = {}; for (const [kk, v] of Object.entries(o)) r[kk] = SKIP.has(kk) ? v : localize(v, kk); return r; }
  return o;
}
async function setLang(l) {
  if (!LANGS[l]) l = 'en';
  if (l !== 'en') { try { T.pack = await rpc('gq_training_lang', Object.assign(auth(), { p_lang: l })); } catch (e) { T.pack = null; } if (!T.pack) { toast('This language is not ready yet'); l = 'en'; } }
  if (l === 'en') T.pack = null;
  T.lang = l; store.set('lang', l); document.documentElement.lang = l; AU.cache.clear(); AU.miss.clear();
  T.base = localize(T.base0); if (T.C) T.C = courses().find(c => c.id === T.cid) || T.C;
}
function langPick(after) {
  app().innerHTML = `<div class="center"><div class="gate langs"><img src="logo.png" class="brandlogo" alt="CRUX"><h1>${E(u('pick_lang'))}</h1><p class="mut">Choose your language · अपनी भाषा चुनें</p>
    <div class="lgrid">${T.langs.map(l => `<button class="lg${l === T.lang ? ' on' : ''}" data-l="${l}" lang="${l}"><b>${LANGS[l][0]}</b><small>${LANGS[l][1]}</small></button>`).join('')}</div></div></div>`;
  app().querySelectorAll('.lg').forEach(b => b.onclick = async () => { app().querySelectorAll('.lg').forEach(x => x.disabled = true); b.classList.add('on'); await setLang(b.dataset.l); after(); });
}

/* ---------------- natural narration: pre-recorded clips per language, never the browser's robotic voice ---------------- */
const VOICE = { nar: 'Sulafat', fe: 'Achird', ap: 'Vindemiatrix' };   // must match the recording pipeline
const AU = { cache: new Map(), miss: new Set(), el: null, want: '' };
const aid = (text, who) => fnv(T.lang + '|' + (VOICE[who] || VOICE.nar) + '|' + text);
async function fetchClips(pairs) {
  const ids = [...new Set(pairs.filter(p => p[0]).map(([t, w]) => aid(t, w)))].filter(id => !AU.cache.has(id) && !AU.miss.has(id));
  for (let i = 0; i < ids.length; i += 25) {
    const part = ids.slice(i, i + 25);
    try { const r = await rpc('gq_training_audio_get', Object.assign(auth(), { p_ids: part }));
      for (const id of part) { const a = r && r[id]; if (a) { const bin = Uint8Array.from(atob(a.d), c => c.charCodeAt(0)); AU.cache.set(id, URL.createObjectURL(new Blob([bin], { type: a.m }))); } else AU.miss.add(id); } }
    catch (e) { /* offline – the text is always on screen */ }
  }
}
/* Everything the narrator can say in a scene, in the order it is said: the opening line, the content on screen, and what each click explains.
   The recording pipeline (gem/training/tts.py spoken()) lists exactly these texts, so every one has a recorded clip. */
const R_ = k => u(k);
function sceneVox(sc) {
  const d = sc.data || {}, L = [sc.say], add = (...t) => L.push(...t.filter(x => typeof x === 'string' && x));
  switch (sc.art) {
    case 'services': case 'values': case 'rights': (d.items || []).forEach(t => add(t[1], t[2])); break;
    case 'myth': add(R_('myth_q'), d.myth, R_('myth'), d.fact); break;
    case 'network': add(d.a && d.a[0], d.a && d.a[1], R_('one_standard'), d.b && d.b[0], d.b && d.b[1]); break;
    case 'vision': add(R_('vision'), d.vision, R_('mission'), d.mission); break;
    case 'pyramid': add(...(d.levels || []), R_('higher_wins')); break;
    case 'golden': add(...(d.items || [])); break;
    case 'org': (d.levels || []).forEach(l => add(l[0], l[1])); break;
    case 'noself': add(R_('maker'), d.maker, R_('checker'), d.checker, R_('never_same')); break;
    case 'doa': add(...(d.steps || []), d.note); break;
    case 'flow': (d.steps || []).forEach(t => add(t[1])); break;
    case 'order': add(...(d.steps || []), R_('perfect')); break;
    case 'tat': add(d.a, d.b); break;
    case 'kit': (d.items || []).forEach(t => add(t[1])); break;
    case 'swipe': (d.cards || []).forEach(c => add(c[0], c[2])); add(R_('right'), R_('not_quite')); break;
    case 'shield': add(R_('always'), ...(d.good || []), R_('never'), ...(d.bad || [])); break;
    case 'breach': add(d.note); break;
    case 'facts': (d.facts || []).forEach(f => add(f[0], f[1])); break;
    case 'route': (d.cases || []).forEach(c => add(c[0])); (d.doors || []).forEach(o => add(o[0])); add(R_('know_where')); break;
    case 'chat': add(d.tip); break;
    case 'scenario': add(d.setup); (d.steps || []).forEach(st => { add(st.q); st.options.forEach(o => add(o[2])); }); add(R_('try_again')); break;
    case 'spot': (d.lines || []).forEach(l => { if (l[1]) add(l[2]); }); break;
  }
  add(sc.teach);          // the trainer's note, said once the scene has been seen or done
  return L.filter(Boolean);
}
// what is said when a scene opens: the line on top, then the content that needs no click
function sayFor(sc) {
  const d = sc.data || {};
  const M = { myth: [R_('myth_q'), d.myth], network: [d.a && d.a[0], d.a && d.a[1], R_('one_standard'), d.b && d.b[0], d.b && d.b[1]], vision: [R_('vision'), d.vision, R_('mission'), d.mission],
    pyramid: [...(d.levels || []), R_('higher_wins')], golden: d.items || [], noself: [R_('maker'), d.maker, R_('checker'), d.checker, R_('never_same')], doa: [...(d.steps || []), d.note],
    flow: (d.steps || []).map(t => t[1]), tat: [d.a, d.b], kit: (d.items || []).map(t => t[1]), shield: [R_('always'), ...(d.good || []), R_('never'), ...(d.bad || [])], breach: [d.note],
    facts: (d.facts || []).flatMap(f => [f[0], f[1]]) };
  return [sc.say, ...(M[sc.art] || [])].filter(x => typeof x === 'string' && x);
}
const quizVox = q => [q.q, ...q.options, q.why, R_('right'), R_('not_quite')];
function chapterClips(c) {
  const p = [];
  for (const s of c.scenes) { for (const t of sceneVox(s)) p.push([t, 'nar']); if (s.art === 'chat') for (const [w, t] of (s.data.lines || [])) p.push([t, VOICE[w] ? w : 'ap']); }
  for (const q of c.check || []) for (const t of quizVox(q)) p.push([t, 'nar']);
  return p;
}
const NV = { q: [], token: 0, active: -1, done: [], log: null };
const wait = ms => new Promise(r => setTimeout(r, ms));
function stopVoice() { NV.token++; NV.q = []; AU.want = ''; if (AU.el) { try { AU.el.pause(); } catch (e) {} } try { if (AU.syn) speechSynthesis.cancel(); } catch (e) {} AU.syn = false; NV.done.splice(0).forEach(f => f()); }
// narrate(lines): a click explains at once (stops what was being said); {queue: true} adds to what is already being said
function narrate(lines, opt) {
  opt = opt || {};
  const items = (lines || []).map(x => Array.isArray(x) ? x : [x, opt.who || 'nar']).filter(x => x && typeof x[0] === 'string' && x[0]);
  if (NV.log) for (const x of items) NV.log.push(x[0]);
  if (!opt.queue) stopVoice();
  if (!T.voice || !items.length) return Promise.resolve();
  NV.q.push(...items); fetchClips(items);
  const p = new Promise(r => NV.done.push(r));
  if (NV.active !== NV.token) pump(NV.token);
  return p;
}
async function pump(tok) {
  NV.active = tok;
  while (NV.q.length && tok === NV.token) { const [t, w] = NV.q.shift(); await sayOne(t, w, tok); }
  if (tok === NV.token) { NV.active = -1; NV.done.splice(0).forEach(f => f()); }
}
const cleanSpeech = t => String(t).replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B00}-\u{2BFF}\u{FE0F}\u{200D}▲▼►▶◀✔✘✓✗→←↑↓•·]/gu, ' ').replace(/\s+/g, ' ').trim();
async function sayOne(text, who, tok) {
  if (!T.voice) return;
  const id = aid(text, who); AU.want = id;
  if (!AU.cache.has(id) && !AU.miss.has(id)) await fetchClips([[text, who]]);
  if (tok !== NV.token) return;
  const url = AU.cache.get(id);
  if (url) {
    AU.el = AU.el || new Audio(); const el = AU.el;
    await new Promise(res => { let done = false, tm = 0; const fin = () => { if (done) return; done = true; el.onended = el.onpause = el.onerror = null; clearTimeout(tm); res(); };
      el.onended = fin; el.onpause = fin; el.onerror = fin; el.src = url; tm = setTimeout(fin, 45000); const pr = el.play(); if (pr) pr.catch(fin); });
    return;
  }
  const v = naturalVoice(T.lang, who); if (!v) return;
  await new Promise(res => { const tm = setTimeout(res, 30000); try { const ut = new SpeechSynthesisUtterance(cleanSpeech(text)); ut.voice = v; ut.lang = v.lang; ut.rate = 0.97; ut.onend = ut.onerror = () => { clearTimeout(tm); res(); }; AU.syn = true; speechSynthesis.speak(ut); } catch (e) { clearTimeout(tm); res(); } });
}
/* While a clip is still being recorded, only a genuinely natural voice on this device may read it (Edge "Natural", Apple "Enhanced/Premium");
   the old robotic system voices are never used – no voice is better than a robotic one. */
const LOCALE = { en: 'en-IN', hi: 'hi-IN', mr: 'mr-IN', gu: 'gu-IN', bn: 'bn-IN', or: 'or-IN', as: 'as-IN', ta: 'ta-IN', te: 'te-IN', kn: 'kn-IN', ml: 'ml-IN', pa: 'pa-IN' };
function naturalVoice(lang, who) {
  try {
    if (!('speechSynthesis' in window)) return null;
    const loc = (LOCALE[lang] || 'en-IN').toLowerCase();
    const vs = speechSynthesis.getVoices().filter(v => /natural|neural|premium|enhanced/i.test(v.name) && (v.lang || '').replace('_', '-').toLowerCase() === loc);
    return vs.length ? vs[who === 'fe' && vs.length > 1 ? 1 : 0] : null;
  } catch (e) { return null; }
}
try { if ('speechSynthesis' in window) { speechSynthesis.getVoices(); speechSynthesis.onvoiceschanged = () => speechSynthesis.getVoices(); } } catch (e) {}
function speak(text, who) { return narrate([[text, who || 'nar']]); }

/* ---------------- boot ---------------- */
async function boot() {
  const q = new URL(location.href);
  T.k = q.searchParams.get('k') || (() => { try { return localStorage.getItem('crux_k') || ''; } catch (e) { return ''; } })();
  T.code = q.searchParams.get('code') || store.get('code', '');
  T.want = q.searchParams.get('course') || '';
  const wl = q.searchParams.get('lang');
  if (q.searchParams.get('s')) { T.sign = q.searchParams.get('s'); T.k = T.sign; T.code = ''; }   // opened from a sign-off link: that link is the key
  if (q.searchParams.has('k') || q.searchParams.has('code') || q.searchParams.has('s')) { if (q.searchParams.get('k')) try { localStorage.setItem('crux_k', T.k); } catch (e) {} history.replaceState(null, '', q.pathname + (wl ? '?lang=' + wl : '')); }
  T.voice = store.get('voice', true);
  if (T.k || T.code) { try { await load(); return afterLoad(wl); } catch (e) { return gate(e.message); } }
  gate();
}
async function load() {
  const r = await rpc('gq_training', auth());
  if (!r || !r.content) throw new Error('The training is not available yet.');
  T.base0 = r.content; T.base = r.content; T.me = r.me; T.langs = ['en'].concat((r.langs || []).filter(l => LANGS[l] && l !== 'en'));
  if (T.code && !T.sign) store.set('code', T.code);
}
async function afterLoad(wl) {
  const saved = wl || store.get('lang', '');
  if (saved && T.langs.includes(saved)) { await setLang(saved); return start(); }
  if (T.langs.length > 1) return langPick(start);
  await setLang('en'); start();
}
function courses() { const b = T.base; return [Object.assign({ id: 'induction', short: 'Induction' }, b, { courses: undefined, undertakings: undefined })].concat(b.courses || []); }
function pick(id) { const c = courses().find(x => x.id === id) || courses()[0]; T.cid = c.id; T.C = c; T.prog = store.get('prog', {}); const sc = store.get('score', [0, 0]); T.score = sc[0]; T.total = sc[1]; return store.get('run', null) ? home() : register(); }

/* ---------------- who is taking the course (about 5 seconds with HRMS prefill) ---------------- */
async function register(edit) {
  const pf = store.get('profile', null), needWork = !!T.C.undertaking;
  if (!T.form) { try { T.form = await rpc('gq_training_form', auth()); } catch (e) { T.form = { scopes: [], clients: [], designations: [], branches: [], managers: [] }; } }
  const F = T.form;
  if (pf && !edit && (!needWork || pf.employer)) {
    app().innerHTML = `<div class="center"><div class="reg"><img src="logo.png" class="brandlogo" alt="CRUX"><h1>${E(T.C.title)}</h1>
      <div class="who"><b style="font-size:17px">${E(pf.name)}</b><br><span class="mut">${E(pf.emp_id)} · ${E(pf.designation)} · ${E(pf.branch)}</span></div>
      <button class="btn" id="go" style="width:100%">${E(u('start_as', { name: pf.name.split(' ')[0] }))}</button><button class="btn light" id="ed" style="width:100%;margin-top:8px">${E(u('not_you'))}</button><div class="err" id="err"></div></div></div>`;
    $('#go').onclick = () => begin(pf); $('#ed').onclick = () => register(true); return;
  }
  const v = Object.assign({ emp_id: '', mobile: '', name: T.me?.name || '', doj: '', designation: '', branch: '', manager: '', clients: [], scopes: [], employer: '' }, pf || {});
  let ba = /^BA:/.test(v.employer || ''), work = v.employer ? (ba ? 'ba' : 'crux') : '';
  const opt = (list, cur, ph) => `<option value="">${E(ph)}</option>` + [...new Set([...(list || []), ...(cur ? [cur] : [])])].map(x => `<option${x === cur ? ' selected' : ''}>${E(x)}</option>`).join('') + `<option value="__other">${E(u('other'))}</option>`;
  const chips = (k, list) => `<div class="chips" data-chips="${k}">${[...new Set([...(list || []), ...v[k]])].map(x => `<button type="button" class="chip${v[k].includes(x) ? ' on' : ''}" data-v="${E(x)}">${E(x)}</button>`).join('')}<button type="button" class="chip add" data-add="${k}">${E(u('add_other'))}</button></div>`;
  app().innerHTML = `<div class="center"><div class="reg"><h1>${E(u('before'))}</h1><p class="mut" style="margin:0">${E(F.roster ? u('reg_roster') : u('reg_plain'))}</p>
    ${needWork ? `<label>${E(u('where_work'))}</label><div class="chips" id="work"><button type="button" class="chip${work === 'crux' ? ' on' : ''}" data-w="crux">${E(u('w_crux'))}</button><button type="button" class="chip${work === 'ba' ? ' on' : ''}" data-w="ba">${E(u('w_ba'))}</button></div>
      <div id="firmbox"${work === 'ba' ? '' : ' hidden'}><label>${E(u('ba_firm'))}</label><input id="firm" value="${E(ba ? v.employer.slice(3).trim() : '')}"></div>` : ''}
    <div class="g2"><div><label id="empl">${E(work === 'ba' ? u('emp_id_ba') : u('emp_id'))}</label><input id="emp" autocomplete="off" value="${E(String(v.emp_id).replace(/^BA-/, ''))}" placeholder="e.g. CRX1234" style="text-transform:uppercase"></div>
      <div><label>${E(u('mobile'))}</label><input id="mob" type="tel" inputmode="numeric" maxlength="14" autocomplete="tel" value="${E(v.mobile)}" placeholder="${E(u('mobile_ph'))}"></div></div>
    <div id="fnd"></div>
    <label>${E(u('full_name'))}</label><input id="nm" autocomplete="name" value="${E(v.name)}">
    <div class="g2"><div><label>${E(u('designation'))}</label><select id="des">${opt(F.designations, v.designation, u('choose'))}</select></div>
      <div><label>${E(u('branch'))}</label><select id="br">${opt(F.branches, v.branch, u('choose'))}</select></div></div>
    <div class="g2"><div><label>${E(u('doj'))}</label><input id="doj" type="date" value="${E(v.doj || '')}" max="${new Date().toISOString().slice(0, 10)}"></div>
      <div><label>${E(u('manager'))}</label><input id="mgr" list="mgrs" value="${E(v.manager)}" placeholder="${E(u('type_pick'))}"><datalist id="mgrs">${(F.managers || []).map(m => `<option value="${E(m)}">`).join('')}</datalist></div></div>
    <label>${E(u('clients'))} <span style="font-weight:400">${E(u('tap_all'))}</span></label>${chips('clients', F.clients)}
    <label>${E(u('scopes'))} <span style="font-weight:400">${E(u('tap_all'))}</span></label>${chips('scopes', F.scopes)}
    <div class="err" id="err"></div><button class="btn" id="go" style="width:100%;margin-top:6px">${E(u('start'))} ▶</button></div></div>`;
  const R = app();
  const wk = $('#work'); if (wk) wk.onclick = e => { const b = e.target.closest('[data-w]'); if (!b) return; work = b.dataset.w; wk.querySelectorAll('.chip').forEach(c => c.classList.toggle('on', c === b)); $('#firmbox').hidden = work !== 'ba'; $('#empl').textContent = work === 'ba' ? u('emp_id_ba') : u('emp_id'); };
  R.querySelectorAll('select').forEach(sel => sel.onchange = () => { if (sel.value === '__other') { const t = (prompt(u('type_it')) || '').trim(); if (t) { const o = document.createElement('option'); o.textContent = t; sel.insertBefore(o, sel.lastElementChild); sel.value = t; } else sel.value = ''; } });
  R.querySelectorAll('[data-chips]').forEach(box => box.onclick = e => { const b = e.target.closest('.chip'); if (!b) return; const k = box.dataset.chips;
    if (b.dataset.add) { const t = (prompt(u('type_it')) || '').trim(); if (t && !v[k].includes(t)) { v[k].push(t); const n = document.createElement('button'); n.type = 'button'; n.className = 'chip on'; n.dataset.v = t; n.textContent = t; box.insertBefore(n, b); } return; }
    const x = b.dataset.v; if (v[k].includes(x)) v[k] = v[k].filter(y => y !== x); else v[k].push(x); b.classList.toggle('on'); });
  let lk = '';
  const look = async () => { const id = $('#emp').value.trim(), m = $('#mob').value.replace(/\D/g, '').slice(-10); if (!F.roster || work === 'ba' || id.length < 2 || m.length !== 10 || lk === id + m) return; lk = id + m;
    try { const r = await rpc('gq_training_lookup', Object.assign(auth(), { p_emp: id, p_mobile: m }));
      if (!r.found) { $('#fnd').innerHTML = `<div class="mut" style="margin-top:8px">${E(u('not_found'))}</div>`; return; }
      const set = (sel, val) => { const el = $(sel); if (!val) return; if (el.tagName === 'SELECT' && ![...el.options].some(o => o.value === val || o.textContent === val)) { const o = document.createElement('option'); o.textContent = val; el.insertBefore(o, el.lastElementChild); } el.value = val; el.classList.add('ok'); };
      set('#nm', r.name); set('#des', r.designation); set('#br', r.branch); set('#doj', r.doj); set('#mgr', r.manager);
      ['clients', 'scopes'].forEach(k => (r[k] || []).forEach(x => { if (!v[k].includes(x)) v[k].push(x); const box = R.querySelector(`[data-chips="${k}"]`); let b = [...box.querySelectorAll('.chip')].find(c => c.dataset.v === x);
        if (!b) { b = document.createElement('button'); b.type = 'button'; b.className = 'chip'; b.dataset.v = x; b.textContent = x; box.insertBefore(b, box.lastElementChild); } b.classList.add('on'); }));
      $('#fnd').innerHTML = `<div class="found">${E(u('found', { name: r.name.split(' ')[0] }))}</div>`;
    } catch (e) { $('#fnd').innerHTML = `<div class="mut" style="margin-top:8px">${E(e.message)}</div>`; } };
  $('#emp').onblur = look; $('#mob').oninput = () => { if ($('#mob').value.replace(/\D/g, '').length >= 10) look(); }; $('#emp').oninput = () => { lk = ''; };
  $('#go').onclick = () => {
    const err = t => { $('#err').textContent = t; };
    if (needWork && !work) return err(u('err_work'));
    const firm = work === 'ba' ? ($('#firm').value || '').trim() : '';
    if (work === 'ba' && firm.length < 2) return err(u('err_firm'));
    let emp = $('#emp').value.trim().toUpperCase(); const mob = $('#mob').value.replace(/\D/g, '').slice(-10);
    if (work === 'ba') emp = 'BA-' + (emp || mob);
    begin({ emp_id: emp, mobile: mob, name: $('#nm').value.trim(), designation: $('#des').value, branch: $('#br').value, doj: $('#doj').value, manager: $('#mgr').value.trim(),
      clients: v.clients, scopes: v.scopes, employer: needWork ? (work === 'ba' ? 'BA: ' + firm : 'Crux') : (v.employer || ''), lang: T.lang });
  };
}
async function begin(pf) {
  const err = t => { const el = $('#err'); if (el) el.textContent = t; };
  if (!pf.emp_id || pf.emp_id === 'BA-') return err(u('err_emp')); if (!/^\d{10}$/.test(pf.mobile)) return err(u('err_mob')); if (pf.name.length < 2) return err(u('err_name'));
  if (!pf.designation || pf.designation === '__other') return err(u('err_des')); if (!pf.branch || pf.branch === '__other') return err(u('err_br')); if (!pf.scopes.length) return err(u('err_scope'));
  const b = $('#go'); if (b) b.disabled = true;
  try { const r = await rpc('gq_training_start', Object.assign(auth(), { p_profile: Object.assign({}, pf, { lang: T.lang }), p_course: T.cid }));
    store.set('profile', pf); store.set('run', r.run); if (r.already) toast(u('already')); home(); }
  catch (e) { err(e.message); if (b) b.disabled = false; }
}
function start() {
  const all = courses();
  if (T.want && all.some(c => c.id === T.want)) return pick(T.want);
  if (all.length === 1) return pick(all[0].id);
  app().innerHTML = `<div class="center"><div class="gate" style="max-width:520px"><img src="logo.png" class="brandlogo" alt="CRUX"><h1>${E(u('courses_title'))}</h1><p style="color:#5b6478;margin:0 0 10px">${E(u('choose_course'))}</p>
    ${all.map(c => `<button class="btn${c.id === 'induction' ? '' : ' ghost'} course" data-c="${E(c.id)}" style="width:100%;margin:6px 0;text-align:left;${c.id === 'induction' ? '' : 'color:#1f3b73;border:1.5px solid #1f3b73'}"><b>${E(c.title)}</b><br><small style="font-weight:400">${E(u('n_chapters', { n: c.chapters.length }))}${c.final ? ' · ' + E(u('with_final')) : ''}</small></button>`).join('')}
    ${T.langs.length > 1 ? `<button class="btn light" id="lng" style="margin-top:8px">🌐 ${E(LANGS[T.lang][0])}</button>` : ''}</div></div>`;
  app().querySelectorAll('.course').forEach(b => b.onclick = () => pick(b.dataset.c));
  const lg = $('#lng'); if (lg) lg.onclick = () => langPick(start);
}
function gate(msg) {
  app().innerHTML = `<div class="center"><div class="gate"><img src="logo.png" class="brandlogo" alt="CRUX – You can bank on us"><h1>${E(u('gate_title'))}</h1><p style="color:#5b6478;margin:0">${E(u('gate_sub'))}</p>
    <input id="code" placeholder="${E(u('code_ph'))}" autocomplete="off" value="${E(T.code)}"><button class="btn" id="go" style="width:100%">${E(u('start'))}</button>
    <p style="font-size:13px;color:#a8322d;min-height:18px">${E(msg || '')}</p><p style="font-size:12.5px;color:#5b6478">${E(u('gate_note'))}</p></div></div>`;
  const go = async () => { T.code = $('#code').value.trim().toUpperCase(); if (!T.code) return; $('#go').disabled = true; try { await load(); afterLoad(); } catch (e) { gate(e.message); } };
  $('#go').onclick = go; $('#code').onkeydown = e => { if (e.key === 'Enter') go(); }; $('#code').focus();
}

/* ---------------- home ---------------- */
function home() {
  stopVoice();
  const ch = T.C.chapters, done = ch.filter(c => T.prog[c.id]).length, pct = done / ch.length, R = 32, L = 2 * Math.PI * R;
  const next = ch.findIndex(c => !T.prog[c.id]);
  app().innerHTML = `<div class="home"><header><span class="logowhite"><img src="logo.png" alt="CRUX"></span><div><h1>${E(T.C.title)}</h1><p>${E(T.C.intro)}</p></div>
    <div class="ring"><svg width="74" height="74"><circle cx="37" cy="37" r="${R}" stroke="#ffffff26" stroke-width="7" fill="none"/><circle cx="37" cy="37" r="${R}" stroke="#2fbf71" stroke-width="7" fill="none" stroke-linecap="round" stroke-dasharray="${L}" stroke-dashoffset="${L * (1 - pct)}" style="transition:stroke-dashoffset 1s"/></svg><b>${done}/${ch.length}</b></div></header>
    <div class="top-actions">${next >= 0 ? `<button class="btn" style="--c:#c8102e" id="cont">${E(done ? u('cont') : u('start'))} ▶</button>` : `<button class="btn" style="--c:#2fbf71" id="cert">${E(u('get_cert'))}</button>`}
      <button class="btn ghost" id="voice">${E(T.voice ? u('voice_on') : u('voice_off'))}</button>${T.langs.length > 1 ? `<button class="btn ghost" id="lng">🌐 ${E(LANGS[T.lang][0])}</button>` : ''}${done ? `<button class="btn ghost" id="reset">${E(u('start_over'))}</button>` : ''}${courses().length > 1 && !T.sign ? `<button class="btn ghost" id="sw">${E(u('courses_btn'))}</button>` : ''}</div>
    <div class="path">${ch.map((c, i) => `<button class="tile${T.prog[c.id] ? ' done' : ''}${i > 0 && !T.prog[ch[i - 1].id] && !T.prog[c.id] && i !== next ? ' lock' : ''}" data-i="${i}" style="animation-delay:${i * 60}ms"><span class="st">${T.prog[c.id] ? '✓' : i + 1}</span><span class="ic">${c.icon}</span><b>${E(c.title)}</b><small>${E(u('scenes_checks', { n: c.scenes.length, m: c.check.length }))}</small></button>`).join('')}</div></div>`;
  app().querySelectorAll('.tile').forEach(b => b.onclick = () => play(+b.dataset.i, 0));
  const c = $('#cont'); if (c) c.onclick = () => play(next, 0);
  const ce = $('#cert'); if (ce) ce.onclick = cert;
  $('#voice').onclick = () => { T.voice = !T.voice; store.set('voice', T.voice); home(); };
  const lg = $('#lng'); if (lg) lg.onclick = () => langPick(home);
  const sw = $('#sw'); if (sw) sw.onclick = () => { T.want = ''; start(); };
  const rs = $('#reset'); if (rs) rs.onclick = () => { if (rs.dataset.s !== '1') { rs.dataset.s = '1'; rs.textContent = u('press_again'); return; } T.prog = {}; store.set('prog', {}); store.set('score', [0, 0]); store.set('final', null); store.set('recorded', null); T.score = 0; T.total = 0; home(); };
  if (next >= 0 && T.voice) fetchClips(chapterClips(ch[next]));
}

/* ---------------- player ---------------- */
function play(ci, si) {
  const c = T.C.chapters[ci]; if (!c) return home();
  const steps = c.scenes.length + c.check.length;
  if (si >= steps) { T.prog[c.id] = true; store.set('prog', T.prog); burst(); return ci + 1 < T.C.chapters.length ? interlude(ci) : cert(); }
  if (si === 0 && T.voice) { fetchClips(chapterClips(c)); const n = T.C.chapters[ci + 1]; if (n) setTimeout(() => fetchClips(chapterClips(n)), 4000); }
  const isQ = si >= c.scenes.length, sc = isQ ? null : c.scenes[si];
  app().innerHTML = `<div class="player" style="--c:${c.color}"><div class="ph"><button id="home" title="${E(u('all_chapters'))}">✕</button><b>${c.icon} ${E(c.title)}</b><button id="vc" title="Narration">${T.voice ? '🔊' : '🔈'}</button></div>
    <div class="bar">${Array.from({ length: steps }, (_, i) => `<i class="${i < si ? 'd' : i === si ? 'o' : ''}"></i>`).join('')}</div>
    <div class="stage"><div class="say" id="say">${isQ ? E(u('quick_check')) : E(sc.say)}</div><div class="art" id="art"></div><div class="teach" id="teach" hidden><i>💡</i><span></span></div>
    <div class="nav"><button class="btn light" id="back"${si ? '' : ' disabled'}>←</button><span class="sp hint" id="hint"></span><button class="btn" id="next">${E(isQ ? u('check') : u('next'))}</button></div></div></div>`;
  $('#home').onclick = home; $('#vc').onclick = () => { T.voice = !T.voice; store.set('voice', T.voice); $('#vc').textContent = T.voice ? '🔊' : '🔈'; if (T.voice && sc) { fetchClips(chapterClips(c)); narrate(sayFor(sc)); } else stopVoice(); };
  $('#back').onclick = () => play(ci, si - 1);
  const next = $('#next'); next.onclick = () => play(ci, si + 1);
  const ctx = { next, hint: t => $('#hint').textContent = t, gate: (t) => { next.disabled = true; $('#hint').textContent = t || ''; }, open: () => { next.disabled = false; $('#hint').textContent = ''; next.classList.add('pulse'); } };
  if (isQ) { stopVoice(); quiz(c.check[si - c.scenes.length], ctx); }
  else {
    narrate(sayFor(sc));
    // the trainer's note: shown and said when the scene is done (at once for scenes with nothing to do), after whatever is still being said
    const me = T.scene = (T.scene || 0) + 1; let taught = false;
    const teach = () => {
      if (taught || !sc.teach) return; taught = true;
      const b = $('#teach'); if (b) { b.querySelector('span').textContent = sc.teach; b.hidden = false; }
      const go = () => { if (T.scene !== me) return; if (NV.active === NV.token || NV.q.length) return setTimeout(go, 300); narrate([sc.teach], { queue: true }); };
      setTimeout(go, 400);
    };
    const open0 = ctx.open; ctx.open = (...a) => { const r = open0(...a); teach(); return r; };
    (ART[sc.art] || ART.none)($('#art'), sc.data || {}, ctx);
    if (!next.disabled) teach();
  }
  let x0 = null; const st = $('.stage');
  st.addEventListener('touchstart', e => { if (!e.target.closest('.swc,.pool,.doors,.quiz,.chat,.scn,.spot,canvas')) x0 = e.touches[0].clientX; }, { passive: true });
  st.addEventListener('touchend', e => { if (x0 === null) return; const dx = e.changedTouches[0].clientX - x0; x0 = null; if (dx < -70 && !next.disabled) next.click(); else if (dx > 70 && si) play(ci, si - 1); });
}
function interlude(ci) {
  stopVoice();
  const c = T.C.chapters[ci], n = T.C.chapters[ci + 1];
  app().innerHTML = `<div class="center"><div class="gate"><div style="font-size:64px;animation:spinY 1s ease">🏅</div><h1>${E(u('done_ch', { t: c.title }))}</h1><p style="color:#5b6478">${E(u('next_up', { t: n.icon + ' ' + n.title }))}</p>
    <div style="display:flex;gap:10px;justify-content:center;margin-top:16px;flex-wrap:wrap"><button class="btn light" id="h">${E(u('all_chapters'))}</button><button class="btn" style="--c:${n.color}" id="n">${E(u('next_ch'))}</button></div></div></div>`;
  $('#h').onclick = home; $('#n').onclick = () => play(ci + 1, 0);
}
function quiz(q, ctx, cb) {
  ctx.gate(u('pick_answer')); ctx.next.textContent = u('next');
  const order = q.options.map((o, i) => i);
  $('#art').innerHTML = `<div class="quiz"><h2>${E(q.q)}</h2>${order.map(i => `<button class="o" data-i="${i}">${E(q.options[i])}</button>`).join('')}<div id="why"></div></div>`;
  let first = true; narrate([q.q, ...q.options]);
  $('#art').querySelectorAll('.o').forEach(b => b.onclick = () => {
    const ok = +b.dataset.i === q.a; if (first) narrate([ok ? u('right') : u('not_quite'), q.why]);
    if (first) { if (cb) cb(ok); else { T.total++; if (ok) T.score++; store.set('score', [T.score, T.total]); } first = false; }
    b.classList.add(ok ? 'ok' : 'bad'); if (!ok) { b.classList.add('shake'); } else { burst(18); }
    $('#art').querySelectorAll('.o').forEach(x => { if (+x.dataset.i === q.a) x.classList.add('ok'); x.disabled = true; });
    $('#why').innerHTML = `<div class="why"><b>${E(ok ? u('right') : u('not_quite'))}</b> ${E(q.why)}</div>`; ctx.open();
  });
}

/* ---------------- scenes ---------------- */
const ART = {
  none(el) { el.innerHTML = ''; },
  claim(el, d) {   // interactive: approved bank credit → share → indicative incentive (same rule as the claim calculator)
    const v = { credit: d.credit, share: d.share, fixed: d.fixed }, R = n => '₹' + Math.round(n).toLocaleString('en-IN');
    const sl = (k, lab, min, max, st) => `<label style="display:block;margin:6px 0;font-size:14px">${E(lab)} <b id="v_${k}"></b><input type="range" min="${min}" max="${max}" step="${st}" value="${v[k]}" data-k="${k}" style="width:100%"></label>`;
    el.innerHTML = `<div style="max-width:440px;margin:auto;text-align:left">${sl('credit', u('c_credit'), 0, 400000, 1000)}${sl('share', u('c_share'), 40, 90, 1)}${sl('fixed', u('c_fixed'), 0, 150000, 1000)}<table id="ct" style="width:100%;border-collapse:collapse;margin-top:8px;font-size:15px"></table></div>`;
    const draw = () => {
      const base = v.credit * 100 / (100 + d.gst), gs = base * v.share / 100, net = gs - v.fixed;
      $('#v_credit', el).textContent = R(v.credit); $('#v_share', el).textContent = v.share + '%'; $('#v_fixed', el).textContent = R(v.fixed);
      $('#ct', el).innerHTML = [[u('c_gst', { p: d.gst }), '– ' + R(v.credit - base)], [u('c_elig'), R(base)], [u('c_gross', { p: v.share }), R(gs)], [u('c_less'), '– ' + R(v.fixed)], [net >= 0 ? u('c_inc') : u('c_none'), net >= 0 ? R(net) : u('c_short', { v: R(-net) })]]
        .map((r, i) => `<tr style="${i === 4 ? 'font-weight:700;border-top:2px solid var(--c)' : ''}"><td style="padding:5px 0">${E(r[0])}</td><td style="text-align:right">${E(r[1])}</td></tr>`).join('');
    };
    el.querySelectorAll('input').forEach(i => i.oninput = () => { v[i.dataset.k] = +i.value; draw(); }); draw();
  },
  india(el, d) {
    const X = lon => (lon - 68) / 29 * 400 + 20, Y = lat => (37 - lat) / 29 * 440 + 10, ho = d.cities.find(c => c[3]);
    el.innerHTML = `<div class="big-year">2005<small>${E(u('since'))}</small></div><svg class="india" viewBox="0 0 440 460">
      ${d.cities.filter(c => !c[3]).map((c, i) => `<line x1="${X(ho[1])}" y1="${Y(ho[2])}" x2="${X(c[1])}" y2="${Y(c[2])}" stroke="var(--c)" stroke-opacity=".25" stroke-width="1.5" style="animation-delay:${.3 + i * .07}s"/>`).join('')}
      ${d.cities.map((c, i) => `<g><circle class="dot${c[3] ? ' ho' : ''}" cx="${X(c[1])}" cy="${Y(c[2])}" r="${c[3] ? 9 : 5.5}" fill="${c[3] ? '#c8102e' : 'var(--c)'}" style="animation-delay:${i * .07}s"><title>${E(c[0])}</title></circle>${c[3] ? `<text x="${X(c[1]) - 14}" y="${Y(c[2]) + 4}" text-anchor="end" font-size="13" font-weight="700" fill="#c8102e">${E(u('ho'))}</text>` : ''}</g>`).join('')}
      <text x="430" y="450" text-anchor="end" font-size="12" fill="#5b6478">${E(u('locations', { n: d.cities.length }))}</text></svg>`;
  },
  services(el, d, x) { flips(el, d.items, x, 'g2', u('tap_cards')); },
  values(el, d, x) { flips(el, d.items, x, 'g3', u('tap_six')); },
  myth(el, d, x) {
    x.gate(u('tap_card'));
    el.innerHTML = `<button class="flip myth" id="m"><div class="in"><div class="f"><span class="stamp" style="color:#b26a00">${E(u('myth_q'))}</span><b>“${E(d.myth)}”</b><small>${E(u('tap_reveal'))}</small></div><div class="b"><span class="stamp">${E(u('myth'))}</span>${E(d.fact)}</div></div></button>`;
    $('#m').onclick = () => { $('#m').classList.add('on'); x.open(); narrate([u('myth'), d.fact]); };
  },
  network(el, d) {
    el.innerHTML = `<div class="net"><div class="side"><span class="em">🏢</span><b>${E(d.a[0])}</b><p style="color:#5b6478;font-size:14px">${E(d.a[1])}</p></div>
      <div class="mid">🤝<br>${E(u('one_standard'))}</div><div class="side"><span class="em">🏬</span><b>${E(d.b[0])}</b><p style="color:#5b6478;font-size:14px">${E(d.b[1])}</p></div></div>`;
  },
  vision(el, d) {
    el.innerHTML = `<div class="vis"><div><span class="em">🔭</span><span><b>${E(u('vision'))}</b><br>${E(d.vision)}</span></div><div style="animation-delay:.6s"><span class="em">🧭</span><span><b>${E(u('mission'))}</b><br>${E(d.mission)}</span></div></div>`;
  },
  pyramid(el, d) {
    const n = d.levels.length;
    el.innerHTML = `<div class="pyr">${d.levels.map((l, i) => `<div style="width:${40 + i * 60 / (n - 1)}%;background:hsl(${222 - i * 8} ${55 - i * 4}% ${26 + i * 7}%);animation-delay:${i * .38}s">${i === 0 ? '⚖️ ' : ''}${E(l)}</div>`).join('')}<div class="arrow">${E(u('higher_wins'))}</div></div>`;
  },
  golden(el, d) { el.innerHTML = `<div class="gold">${d.items.map((t, i) => `<div style="animation-delay:${i * .5}s"><span style="animation-delay:${i * .5}s">🏅</span>${E(t)}</div>`).join('')}</div>`; },
  org(el, d, x) {
    x.hint(u('tap_level'));
    el.innerHTML = `<div class="org">${d.levels.map((l, i) => `${i ? `<i style="animation-delay:${i * .25}s"></i>` : ''}<button data-i="${i}" style="animation-delay:${i * .25}s;width:${58 + i * 7}%">${E(l[0])}<small>${E(l[1])}</small></button>`).join('')}</div>`;
    el.querySelectorAll('button').forEach(b => b.onclick = () => { el.querySelectorAll('button').forEach(z => z.classList.toggle('on', z === b && !b.classList.contains('on'))); if (b.classList.contains('on')) { const l = d.levels[+b.dataset.i]; narrate([l[0], l[1]]); } });
  },
  noself(el, d) {
    el.innerHTML = `<div><div class="ms"><div class="person"><span class="em">🧑‍💼</span>${E(u('maker'))}<br><small style="color:#5b6478">${E(d.maker)}</small></div><div class="doc">📄</div><div class="person"><span class="em">👩‍💼</span>${E(u('checker'))}<br><small style="color:#5b6478">${E(d.checker)}</small></div></div>
      <div class="selfx">${E(u('never_same'))}</div></div>`;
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
    x.gate(u('tap_order'));
    const pool = d.steps.map((s, i) => i).sort(() => Math.random() - .5); let k = 0;
    el.innerHTML = `<div class="order"><div class="slots" id="sl"><span style="background:none;color:#9aa3b5">${E(u('order_here'))}</span></div><div class="pool">${pool.map(i => `<button data-i="${i}">${E(d.steps[i])}</button>`).join('')}</div></div>`;
    el.querySelectorAll('.pool button').forEach(b => b.onclick = () => {
      if (+b.dataset.i === k) { if (!k) $('#sl').innerHTML = ''; $('#sl').insertAdjacentHTML('beforeend', `<span>${k + 1}. ${E(d.steps[k])}</span>`); b.remove(); narrate([d.steps[k]]); k++; if (k === d.steps.length) { burst(24); x.open(); toast(u('perfect')); narrate([u('perfect')], { queue: true }); } }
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
    x.gate(u('answer_all')); let i = 0, right = 0;
    const show = () => {
      if (i >= d.cards.length) { el.innerHTML = `<div class="sw"><div style="font-size:64px">🎉</div><h2>${E(u('n_right', { r: right, n: d.cards.length }))}</h2></div>`; burst(24); x.open(); return; }
      const c = d.cards[i];
      el.innerHTML = `<div class="sw"><div class="hint">${i + 1} / ${d.cards.length}</div><div class="swc" id="c">${E(c[0])}</div><div class="swb"><button class="no" id="n" title="${E(u('wrong_btn'))}">✗</button><button class="yes" id="y" title="${E(u('right_btn'))}">✓</button></div><div class="fb" id="fb"></div></div>`;
      narrate([c[0]], { queue: i === 0 });
      const ans = ok => { const good = ok === c[1]; if (good) right++; $('#c').classList.add(ok ? 'r' : 'l'); $('#fb').className = 'fb ' + (good ? 'ok' : 'bad'); $('#fb').textContent = (good ? '✔ ' : '✘ ') + c[2];
        el.querySelectorAll('.swb button').forEach(b => b.disabled = true); const me = i; Promise.all([narrate([good ? u('right') : u('not_quite'), c[2]]), wait(2600)]).then(() => { if (me === i && el.isConnected) { i++; show(); } }); };
      $('#n').onclick = () => ans(false); $('#y').onclick = () => ans(true);
      let x0 = null; const card = $('#c');
      card.addEventListener('pointerdown', e => { x0 = e.clientX; card.setPointerCapture(e.pointerId); card.style.transition = 'none'; });
      card.addEventListener('pointermove', e => { if (x0 !== null) card.style.transform = `translateX(${e.clientX - x0}px) rotate(${(e.clientX - x0) / 12}deg)`; });
      card.addEventListener('pointerup', e => { const dx = e.clientX - (x0 ?? e.clientX); x0 = null; card.style.transition = ''; card.style.transform = ''; if (Math.abs(dx) > 80) ans(dx > 0); });
    };
    show();
  },
  shield(el, d) {
    el.innerHTML = `<div class="sh"><div class="g"><b>${E(u('always'))}</b><ul>${d.good.map((t, i) => `<li style="animation-delay:${.3 + i * .3}s">${E(t)}</li>`).join('')}</ul></div><div class="x"><b>${E(u('never'))}</b><ul>${d.bad.map((t, i) => `<li style="animation-delay:${1.2 + i * .3}s">${E(t)}</li>`).join('')}</ul></div></div>`;
  },
  breach(el, d) {
    el.innerHTML = `<div style="text-align:center"><div class="phone">📱</div><div class="chip" id="ml">✉ ${E(d.mail)}</div><p style="color:#5b6478;margin-top:14px">${E(d.note)}</p></div>`;
    $('#ml').onclick = async () => { try { await navigator.clipboard.writeText(d.mail); toast(u('copied')); } catch (e) {} };
  },
  facts(el, d) {
    el.innerHTML = `<div class="facts">${d.facts.map((f, i) => `<div style="animation-delay:${i * .25}s"><b data-n="${E(f[0])}">${E(f[0])}</b><span>${E(f[1])}</span></div>`).join('')}</div>`;
    el.querySelectorAll('b[data-n]').forEach((b, i) => { const m = b.dataset.n.match(/^(\d+)(.*)$/); if (!m) return; const to = +m[1]; let v = 0; setTimeout(() => { const t = setInterval(() => { v = Math.min(to, v + Math.max(1, Math.ceil(to / 18))); b.textContent = v + m[2]; if (v >= to) clearInterval(t); }, 45); }, i * 250); });
  },
  notice(el, d) {
    const mx = Math.max(...d.rows.map(r => r[1]));
    el.innerHTML = `<div class="bars">${d.rows.map((r, i) => `<div class="r"><span>${E(r[0])}</span><i style="width:${Math.max(18, r[1] / mx * 100)}%;animation-delay:${i * .3}s">${E(u('days', { n: r[1] }))}</i></div>`).join('')}</div>`;
  },
  rights(el, d, x) { flips(el, d.items, x, 'g3', u('tap_cards')); },
  route(el, d, x) {
    x.gate(u('sort_all')); let i = 0;
    const show = () => {
      if (i >= d.cases.length) { el.innerHTML = `<div class="route"><div style="font-size:64px">🚪✨</div><h2>${E(u('know_where'))}</h2><div class="doors">${d.doors.map(o => `<button class="ok" disabled>${E(o[0])}<small>${E(o[1])}</small></button>`).join('')}</div></div>`; burst(24); x.open(); narrate([u('know_where')], { queue: true }); return; }
      const c = d.cases[i];
      narrate([c[0]], { queue: i === 0 });
      el.innerHTML = `<div class="route"><div class="hint">${i + 1} / ${d.cases.length}</div><div class="case">“${E(c[0])}”</div><div class="doors">${d.doors.map((o, j) => `<button data-j="${j}">${E(o[0])}<small>${E(o[1])}</small></button>`).join('')}</div></div>`;
      el.querySelectorAll('.doors button').forEach(b => b.onclick = () => {
        const ok = +b.dataset.j === c[1];
        b.classList.add(ok ? 'ok' : 'bad'); if (!ok) { b.classList.add('shake'); return; }
        el.querySelectorAll('.doors button').forEach(z => z.disabled = true); const me = i; Promise.all([narrate([d.doors[c[1]][0]]), wait(1500)]).then(() => { if (me === i && el.isConnected) { i++; show(); } });
      });
    };
    show();
  },
  chat(el, d, x) {   // an example conversation, one line at a time, in natural voices
    x.gate(u('chat_hint')); let i = 0; const cast = d.cast || {}, me = Object.keys(cast)[0];
    el.innerHTML = `<div class="chatbox"><div class="chat" id="chat"></div><button class="btn chatnext" id="cn">${E(u('chat_play'))}</button>${d.tip ? `<div class="tip" id="tip" hidden>💡 ${E(d.tip)}</div>` : ''}</div>`;
    const add = () => {
      const [w, t] = d.lines[i], c = cast[w] || ['🙂', w], box = $('#chat', el);
      box.insertAdjacentHTML('beforeend', `<div class="bub ${w === me ? 'me' : 'them'}"><span class="av">${c[0]}</span><div><small>${E(c[1])}</small><p>${E(t)}</p></div></div>`);
      box.scrollTop = box.scrollHeight; speak(t, VOICE[w] ? w : 'ap'); i++;
      const b = $('#cn', el); b.textContent = u('chat_next');
      if (i >= d.lines.length) { b.hidden = true; const tp = $('#tip', el); if (tp) tp.hidden = false; x.open(); if (d.tip) narrate([d.tip], { queue: true }); }
    };
    $('#cn', el).onclick = add;
  },
  scenario(el, d, x) {   // a real situation: choose what you would do, see what happens
    x.gate(u('situation')); let k = 0;
    const step = () => {
      const s = d.steps[k];
      el.innerHTML = `<div class="scn"><div class="setup"><span class="who">${d.who || '🙂'}</span><p>${E(d.setup)}</p></div>${d.steps.length > 1 ? `<div class="hint">${k + 1} / ${d.steps.length}</div>` : ''}
        <h2>${E(s.q)}</h2><div class="opts">${s.options.map((o, j) => `<button class="o" data-j="${j}">${E(o[0])}</button>`).join('')}</div><div id="sfb"></div></div>`;
      narrate(k === 0 ? [d.setup, s.q] : [s.q], { queue: k === 0 });
      el.querySelectorAll('.o').forEach(b => b.onclick = () => {
        const o = s.options[+b.dataset.j];
        if (!o[1]) { b.classList.add('bad', 'shake'); b.disabled = true; $('#sfb', el).innerHTML = `<div class="why bad">✘ ${E(o[2])} <b>${E(u('try_again'))}</b></div>`; narrate([o[2], u('try_again')]); return; }
        narrate([o[2]]);
        b.classList.add('ok'); el.querySelectorAll('.o').forEach(z => z.disabled = true); burst(14);
        $('#sfb', el).innerHTML = `<div class="why">✔ ${E(o[2])}</div>${k + 1 < d.steps.length ? `<button class="btn light" id="sn" style="margin-top:8px">${E(u('next_sit'))}</button>` : ''}`;
        if (k + 1 < d.steps.length) $('#sn', el).onclick = () => { k++; step(); }; else x.open();
      });
    };
    step();
  },
  spot(el, d, x) {   // spot the mistakes in a field note
    x.gate(u('spot_hint')); const sel = new Set(), m = d.lines.filter(l => l[1]).length;
    el.innerHTML = `<div class="spot"><div class="sph">📝 ${E(d.title)}</div>${d.lines.map((l, i) => `<button class="sl" data-i="${i}">${E(l[0])}</button>`).join('')}
      <div class="sprow"><span class="hint" id="spc">${E(u('spot_count', { n: 0 }))}</span><button class="btn" id="spk">${E(u('check'))}</button></div><div id="spf"></div></div>`;
    el.querySelectorAll('.sl').forEach(b => b.onclick = () => { const i = +b.dataset.i; if (sel.has(i)) sel.delete(i); else sel.add(i); b.classList.toggle('on'); $('#spc', el).textContent = u('spot_count', { n: sel.size }); });
    $('#spk', el).onclick = () => {
      let f = 0;
      el.querySelectorAll('.sl').forEach(b => { const i = +b.dataset.i, l = d.lines[i], s = sel.has(i); b.disabled = true;
        if (l[1] && s) { b.classList.add('ok'); f++; } else if (l[1]) b.classList.add('miss'); else if (s) b.classList.add('bad');
        if (l[1] || s) b.insertAdjacentHTML('beforeend', `<small>${l[1] && !s ? E(u('spot_miss')) + ' – ' : !l[1] ? E(u('spot_wrong')) + ' – ' : ''}${E(l[2])}</small>`); });
      $('#spk', el).hidden = true; $('#spf', el).innerHTML = `<div class="why${f === m ? '' : ' bad'}">${E(u('spot_res', { f, m }))}</div>`; if (f === m) burst(20); x.open();
      narrate(d.lines.filter(l => l[1]).map(l => l[2]));
    };
  },
};
function flips(el, items, x, cls, hint) {
  const seen = new Set(); x.gate(hint);
  el.innerHTML = `<span class="count" id="cnt">0/${items.length}</span><div class="grid ${cls}">${items.map((t, i) => `<button class="flip" data-i="${i}" style="animation:rise .5s ${i * .12}s ease both"><div class="in"><div class="f"><span class="em">${t[0]}</span><b>${E(t[1])}</b><small>${E(u('tap'))}</small></div><div class="b">${E(t[2])}</div></div></button>`).join('')}</div>`;
  el.querySelectorAll('.flip').forEach(b => b.onclick = () => {
    b.classList.toggle('on'); seen.add(+b.dataset.i); $('#cnt').textContent = `${seen.size}/${items.length}`; if (seen.size === items.length) x.open();
    if (b.classList.contains('on')) { const t = items[+b.dataset.i]; narrate([t[1], t[2]]); } else stopVoice();
  });
}
function burst(n = 40) {
  const c = document.createElement('canvas'); c.className = 'confetti'; c.width = innerWidth; c.height = innerHeight; document.body.appendChild(c);
  const g = c.getContext('2d'), cols = ['#c8102e', '#1f3b73', '#2fbf71', '#f2b632', '#7a3fb0', '#2f5bb7'];
  const P = Array.from({ length: n }, () => ({ x: innerWidth / 2, y: innerHeight / 2.4, vx: (Math.random() - .5) * 14, vy: -Math.random() * 12 - 4, r: Math.random() * 6 + 4, c: cols[Math.random() * cols.length | 0], a: Math.random() * 6 }));
  let f = 0; (function step() { g.clearRect(0, 0, c.width, c.height); P.forEach(p => { p.vy += .45; p.x += p.vx; p.y += p.vy; p.a += .2; g.save(); g.translate(p.x, p.y); g.rotate(p.a); g.fillStyle = p.c; g.fillRect(-p.r / 2, -p.r / 4, p.r, p.r / 2); g.restore(); }); if (++f < 70) requestAnimationFrame(step); else c.remove(); })();
}

/* ---------------- final check (courses with a pass mark) ---------------- */
function finalTest() {
  stopVoice();
  const F = T.C.final, qs = F.qs.map((q, i) => ({ q, i })).sort(() => Math.random() - .5); let n = 0, right = 0;
  const step = () => {
    if (n >= qs.length) {
      const pct = Math.round(right / qs.length * 100), passed = pct >= F.pass, prev = store.get('final', null) || { tries: 0 };
      store.set('final', { right, total: qs.length, pct, passed, tries: prev.tries + 1, best: Math.max(prev.best || 0, pct) });
      if (passed) { burst(60); return cert(); }
      const run = store.get('run', null), pf = store.get('profile', null);
      if (run && pf) rpc('gq_training_done', Object.assign(auth(), { p_name: pf.name, p_branch: pf.branch, p_score: right, p_total: qs.length, p_course: T.cid, p_passed: false, p_run: run })).catch(() => {});
      app().innerHTML = `<div class="center"><div class="cert"><div style="font-size:40px">📘</div><h1>${right} / ${qs.length} – ${pct}%</h1><p>${E(u('final_fail', { p: F.pass }))}</p>
        <div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap"><button class="btn light" id="h">${E(u('chapters'))}</button><button class="btn" id="re">${E(u('retry'))}</button></div></div></div>`;
      $('#h').onclick = home; $('#re').onclick = finalTest; return;
    }
    const { q } = qs[n];
    app().innerHTML = `<div class="player" style="--c:#1f3b73"><div class="ph"><button id="home" title="${E(u('all_chapters'))}">✕</button><b>${E(u('final_n', { n: n + 1, m: qs.length }))}</b><span></span></div>
      <div class="stage"><div class="art" id="art"></div><div class="nav"><span class="sp hint" id="hint"></span><button class="btn" id="next" disabled>${E(u('next'))}</button></div></div></div>`;
    $('#home').onclick = home;
    const next = $('#next');
    quiz(q, { next, hint: t => $('#hint').textContent = t, gate: t => { next.disabled = true; $('#hint').textContent = t || ''; }, open: () => { next.disabled = false; $('#hint').textContent = ''; } }, ok => { if (ok) right++; });
    next.onclick = () => { n++; step(); };
  };
  step();
}

/* ---------------- undertaking (field executives): tick each point, sign, keep a copy ---------------- */
function undertakingTexts() {
  const id = T.C.undertaking, U0 = (T.base0.undertakings || {})[id], U1 = (T.base.undertakings || {})[id] || U0;
  const pf = store.get('profile', {}) || {}, ba = /^BA:/.test(pf.employer || ''), lname = LANGS[T.lang][0] + (T.lang === 'en' ? '' : ' (' + LANGS[T.lang][1] + ')');
  const pick = U => ({ title: U.title, intro: U.intro, points: U.points, consequence: U.consequence[ba ? 'ba' : 'crux'], declaration: U.declaration.split('{lang}').join(lname), law: U.law, prevails: U.prevails });
  return { U0, en: pick(U0), shown: pick(U1), lname, pf, ba };
}
function undertake() {
  stopVoice();
  const X = undertakingTexts(), S = X.shown, EN = X.en, run = store.get('run', null);
  const enLine = i => T.lang === 'en' ? '' : `<small class="en">${E(EN.points[i])}</small>`;
  app().innerHTML = `<div class="center"><div class="reg und"><img src="logo.png" class="brandlogo" alt="CRUX"><div class="kick">${E(u('u_step'))}</div><h1>${E(S.title)}</h1><p class="mut">${E(S.intro)}</p>
    ${T.lang === 'en' ? '' : `<label class="entog"><input type="checkbox" id="ent"> ${E(u('u_show_en'))}</label>`}
    <ol class="pts">${S.points.map((p, i) => `<li><label><input type="checkbox" class="ack" data-i="${i}"><span>${E(p)}${enLine(i)}</span></label></li>`).join('')}</ol>
    <p class="cons">${E(S.consequence)}${T.lang === 'en' ? '' : `<small class="en">${E(EN.consequence)}</small>`}</p>
    <p class="decl">${E(S.declaration)}</p>
    <p class="law">${E(S.law)}${T.lang === 'en' ? '' : ' ' + E(S.prevails)}</p><button type="button" class="btn light" id="uread" title="Read aloud" aria-label="Read aloud">🔊</button>
    <label>${E(u('u_name'))}</label><input id="un" value="${E(X.pf.name || '')}" autocomplete="name">
    <label>${E(u('u_sign'))}</label><div class="sigbox"><canvas id="sig" width="600" height="180"></canvas><button type="button" class="btn light" id="sclr">${E(u('u_clear'))}</button></div>
    <div class="err" id="err"></div><button class="btn" id="usub" style="width:100%;margin-top:8px;--c:#2fbf71">✍ ${E(u('u_submit'))}</button>
    <p class="mut small">${X.U0.doc ? E(X.U0.doc) + ' · ' : ''}${E(u('u_version', { v: X.U0.version }))} · ${E(X.U0.date)} · ${E(u('based_on', { s: X.U0.sources }))}</p></div></div>`;
  const ent = $('#ent'); if (ent) ent.onchange = () => app().querySelector('.und').classList.toggle('showen', ent.checked);
  narrate([S.title, S.intro]);
  app().querySelectorAll('.ack').forEach(c => c.onchange = () => { if (c.checked) narrate([S.points[+c.dataset.i]]); });
  $('#uread').onclick = () => narrate([S.consequence, S.declaration, S.law, T.lang === 'en' ? '' : S.prevails]);
  const cv = $('#sig'), g = cv.getContext('2d'); let strokes = 0, drawing = false, last = null;
  g.lineWidth = 2.6; g.lineCap = 'round'; g.strokeStyle = '#14213d';
  const pos = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * cv.width / r.width, (e.clientY - r.top) * cv.height / r.height]; };
  cv.addEventListener('pointerdown', e => { drawing = true; last = pos(e); cv.setPointerCapture(e.pointerId); strokes++; });
  cv.addEventListener('pointermove', e => { if (!drawing) return; const p = pos(e); g.beginPath(); g.moveTo(last[0], last[1]); g.lineTo(p[0], p[1]); g.stroke(); last = p; });
  const end = () => { drawing = false; }; cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end);
  $('#sclr').onclick = () => { g.clearRect(0, 0, cv.width, cv.height); strokes = 0; };
  $('#usub').onclick = async () => {
    const err = t => { $('#err').textContent = t; };
    const acks = [...app().querySelectorAll('.ack')].map(c => c.checked);
    if (acks.some(a => !a)) return err(u('u_need_ticks'));
    const name = $('#un').value.trim(); if (name.length < 2) return err(u('err_name'));
    if (strokes < 1) return err(u('u_need_sig'));
    const b = $('#usub'); b.disabled = true;
    try {
      const r = await rpc('gq_training_undertake', Object.assign(auth(), { p_run: run, p_data: { acks, name, lang: T.lang, employer: X.pf.employer || '', sig: { png: cv.toDataURL('image/png') }, shown: Object.assign({ lang: T.lang }, S) } }));
      store.set('undertaken', { id: r.id, at: r.at, hash: r.hash, name, lang: T.lang, sig: cv.toDataURL('image/png'), shown: S, en: EN }); burst(60); cert();
    } catch (e) { err(e.message); b.disabled = false; }
  };
}
function printUndertaking() {
  const d = store.get('undertaken', null); if (!d) return;
  const when = new Date(d.at).toLocaleString('en-IN', { dateStyle: 'long', timeStyle: 'short', timeZone: 'Asia/Kolkata' }) + ' IST';
  const w = document.createElement('div'); w.className = 'printonly';
  w.innerHTML = `<div class="pu"><img src="logo.png" alt="CRUX" style="height:40px"><div class="small">${E(u('company'))}</div><h1>${E(d.shown.title)}</h1>
    <ol>${d.shown.points.map((p, i) => `<li>${E(p)}${d.lang === 'en' ? '' : `<br><small>${E(d.en.points[i])}</small>`}</li>`).join('')}</ol>
    <p>${E(d.shown.consequence)}</p><p>${E(d.shown.declaration)}</p><p>${E(d.shown.law)}${d.lang === 'en' ? '' : ' ' + E(d.shown.prevails)}</p>
    <img src="${d.sig}" alt="signature" style="height:80px;border-bottom:1px solid #999"><p><b>${E(u('u_signed_by', { name: d.name, d: when }))}</b><br><span class="small">${E(u('u_ref', { id: d.id, h: String(d.hash || '').slice(0, 16) }))} · ${E(u('u_lang', { l: LANGS[d.lang][0] }))}</span></p></div>`;
  document.body.appendChild(w); document.body.classList.add('printing-u'); setTimeout(() => { print(); document.body.classList.remove('printing-u'); w.remove(); }, 150);
}

/* ---------------- certificate ---------------- */
function cert() {
  stopVoice();
  const all = T.C.chapters.every(c => T.prog[c.id]); if (!all) return home();
  const fin = store.get('final', null);
  if (T.C.final && !(fin && fin.passed)) {
    app().innerHTML = `<div class="center"><div class="cert"><div style="font-size:40px">🎯</div><h1>${E(u('final_title'))}</h1><p>${E(u('final_intro', { n: T.C.final.qs.length, p: T.C.final.pass }))}</p>${fin ? `<p class="mut">${E(u('last_try', { p: fin.pct, t: fin.tries }))}</p>` : ''}
      <div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap"><button class="btn light" id="h">${E(u('back'))}</button><button class="btn" id="go">${E(u('start'))}</button></div></div></div>`;
    $('#h').onclick = home; $('#go').onclick = finalTest; return;
  }
  const [sc, tt] = fin && T.C.final ? [fin.right, fin.total] : store.get('score', [T.score, T.total]), name = T.me?.name || store.get('name', '');
  let rec = store.get('recorded', null); const run = store.get('run', null), pf = store.get('profile', null);
  if (!rec && run && pf) {
    app().innerHTML = `<div class="center"><div class="cert"><div style="font-size:40px">⏳</div><p>${E(u('recording'))}</p></div></div>`;
    rpc('gq_training_done', Object.assign(auth(), { p_name: pf.name, p_branch: pf.branch, p_score: sc, p_total: tt, p_course: T.cid, p_passed: true, p_run: run }))
      .then(r => { store.set('recorded', { name: pf.name, branch: pf.branch, at: r.at }); cert(); })
      .catch(e => { toast(e.message); store.set('run', null); app().innerHTML = `<div class="center"><div class="cert"><p>${E(e.message)}</p><button class="btn" onclick="location.reload()">${E(u('try_again_btn'))}</button></div></div>`; });
    return;
  }
  if (rec && T.C.undertaking && run && !store.get('undertaken', null)) return undertake();
  const und = store.get('undertaken', null), dt = x => new Date(x).toLocaleDateString(T.lang === 'en' ? 'en-IN' : T.lang + '-IN', { day: 'numeric', month: 'long', year: 'numeric' });
  app().innerHTML = `<div class="center"><div class="cert"><img src="logo.png" class="brandlogo" alt="CRUX"><div style="font-size:40px">🎓</div><div style="letter-spacing:2px;font-size:11.5px;color:#5b6478">${E(u('company'))}</div><h1>${E(u('cert_title'))}</h1>
    ${rec ? `<p>${E(u('certify'))}</p><div class="nm">${E(rec.name)}</div><p>${E(u('has_completed'))} <b>${E(T.C.title)}</b><br>${E(rec.branch || '')}</p><p style="color:#5b6478;font-size:14px">${E(T.C.final ? u('final_score', { s: sc, t: tt }) : u('quick_score', { s: sc, t: tt }))} · ${E(dt(rec.at))}</p>
      ${und ? `<p class="usig">✍ ${E(u('u_done', { d: dt(und.at), id: und.id }))}</p>` : ''}
      <p style="font-size:13px;color:#5b6478">${E(T.C.outro)}</p><div class="noprint" style="display:flex;gap:10px;justify-content:center;margin-top:14px;flex-wrap:wrap"><button class="btn light" id="h">${E(u('back'))}</button><button class="btn" onclick="print()">${E(u('print'))}</button>${und ? `<button class="btn" id="pu" style="--c:#2fbf71">${E(u('u_print'))}</button>` : ''}${T.sign ? `<a class="btn" style="--c:#2fbf71" href="../sign/#t=${E(T.sign)}">${E(u('to_sign'))}</a>` : ''}</div>`
    : `<p>${E(u('well_done', { n: T.C.chapters.length }))}</p>
      <input id="nm" placeholder="${E(u('name_ph'))}" value="${E(name)}"><input id="br" placeholder="${E(u('branch_ph'))}">
      <div style="display:flex;gap:10px;justify-content:center;margin-top:10px;flex-wrap:wrap"><button class="btn light" id="h">${E(u('back'))}</button><button class="btn" id="sv">${E(u('get_certificate'))}</button></div>`}
    <p style="font-size:11px;color:#9aa3b5;margin-top:14px">${E(u('based_on', { s: T.C.sources }))}</p></div></div>`;
  burst(60);
  $('#h').onclick = home;
  const pb = $('#pu'); if (pb) pb.onclick = printUndertaking;
  const sv = $('#sv'); if (sv) sv.onclick = async () => {
    const n = $('#nm').value.trim(), b = $('#br').value.trim(); if (n.length < 2) return toast(u('enter_name'));
    sv.disabled = true;
    try { const r = await rpc('gq_training_done', Object.assign(auth(), { p_name: n, p_branch: b, p_score: sc, p_total: tt, p_course: T.cid, p_passed: true })); store.set('name', n); store.set('recorded', { name: n, branch: b, at: r.at }); cert(); }
    catch (e) { toast(e.message); sv.disabled = false; }
  };
}
boot();
