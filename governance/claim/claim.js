/* CRUX – interactive explainer of the Business Associate claim cycle. All figures are entered here; nothing is stored or sent.
   The calculation itself is engine.js (tested on scenarios A–F). Rules decided on 19-Dec-2026 (invoice-date clock, bank credit with GST removed, claim by the 5th / pay on the 15th, fixed amount through payroll) are defaults; the rest are marked "decision pending". */
'use strict';
const $ = (s, el = document) => el.querySelector(s);
const E = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const R = n => '₹' + CLAIM.fmt(n);
const clone = o => JSON.parse(JSON.stringify(o));
const ST = { unmapped: 'Not mapped yet', submitted: 'Mapped – with Accounts', approved: 'Approved by Accounts' };
const STEPS = [
  ['Invoice raised', 'Crux raises the invoice on the bank (GST shown on it)', 'Crux / BA prepares'],
  ['Payment received', 'The bank pays into Crux’s account – often less TDS', 'Bank'],
  ['Bank statement shared', 'Accounts shares the daily bank statement', 'Accounts'],
  ['Payment mapped', 'The BA matches each credit to its invoice(s) in Sanchai Book', 'BA'],
  ['Reconciliation submitted', 'The BA submits the mapping', 'BA'],
  ['Accounts verifies', 'Accounts approves or raises a discrepancy', 'Accounts'],
  ['Eligible for claim', 'Only approved, reconciled collection counts', 'System'],
  ['Share and adjustments', 'Revenue share, fixed cost, GST adjustment / release', 'System'],
  ['Finance approves', 'Finance reviews the settlement statement', 'Finance'],
  ['Payment', 'The approved claim is paid', 'Finance']];
let S = { k: 'A', st: clone(CLAIM.SCENARIOS.A), p: clone(CLAIM.DEFAULTS) };

const BASIS = { taxable: 'Taxable value of reconciled receipts (GST removed, client TDS counted as collected)', credit_net: 'Bank credit with GST removed (client TDS not counted)', credit_gross: 'Bank credit as received (GST included)' };
const CLOCK = { invoice: 'Invoice date', due: 'Invoice due date', submission: 'Date the invoice was submitted to the bank' };
const SCEN_NOTE = {
  A: 'A ₹1,00,000 invoice (₹1,18,000 with GST) is paid in full and approved by Accounts. 80% of ₹1,00,000 is ₹80,000; after the ₹50,000 fixed cost the indicative incentive is ₹30,000.',
  B: 'The bank deducts 2% TDS and pays ₹1,16,000. The invoice is still settled in full: ₹2,000 is TDS that Crux claims as a tax credit, not an unpaid balance. On the decided basis (bank credit with GST removed) the share is worked out on ₹98,305, not ₹1,00,000, so the indicative incentive is ₹28,644 – the BA does not share in the ₹2,000 TDS credit. Switch the basis to see the difference.',
  C: 'Nothing is collected and the 60-day window ends on 3 Feb. The GST on the unpaid amount (₹18,000) is recorded as a GST adjustment – kept separately, reversible, not income and not a penalty.',
  D: 'In March the bank pays the full ₹1,18,000 and Accounts approves the mapping. The ₹18,000 GST adjustment recovered in February is released back to the BA – and is not recovered again.',
  E: 'In March only half (₹59,000) is collected and approved. Only half the GST adjustment (₹9,000) is released; ₹9,000 stays held until the rest is collected.',
  F: 'The money is in Crux’s bank account but the BA has not mapped it. It is not part of the claim until it is mapped and approved by Accounts.' };

function render() {
  const r = CLAIM.claim({ ...S.st, p: S.p });
  const step = journeyStep(r);
  $('#app').innerHTML = `
  <h1>How a Business Associate claim is settled</h1>
  <p class="mut">Follow one invoice from the bank's payment to the BA's incentive. Pick a worked example or enter your own figures – every number below is recalculated, with the full working shown. Nothing you type is saved or sent.</p>
  <div class="journey">${STEPS.map((s, i) => `<div class="${i < step ? 'done' : i === step ? (r.pendingCash > 0 && i === 3 ? 'wait' : 'now') : ''}"><b>${i + 1}</b>${E(s[0])}<span class="mut" style="display:block;font-size:11px;margin-top:2px">${E(s[1])}</span><span class="who">${E(s[2])}</span></div>`).join('')}</div>
  <div class="chips noprint">${Object.entries(CLAIM.SCENARIOS).map(([k, v]) => `<button class="chip${S.k === k ? ' on' : ''}" data-s="${k}">${E(v.title)}</button>`).join('')}<button class="chip${S.k === 'own' ? ' on' : ''}" data-s="own">My own figures</button></div>
  ${SCEN_NOTE[S.k] ? `<div class="note">${E(SCEN_NOTE[S.k])}</div>` : ''}
  <div class="two">
    <div>
      <h2>1 · The BA's agreement <span class="tag">per BA</span></h2>
      <div class="card edit"><div class="grid">
        ${num('share', 'Revenue share to the BA (%)')}${num('gst', 'GST on Crux’s invoice (%)')}${num('tds', 'TDS deducted by the bank (%)')}${num('windowDays', 'Recovery window (days)')}
        <label class="f">60 days counted from <span class="tag">decided 19-Dec · ratification pending</span><select data-p="clock">${Object.entries(CLOCK).map(([k, v]) => `<option value="${k}"${S.p.clock === k ? ' selected' : ''}>${v}</option>`).join('')}</select></label>
        ${S.p.clock === 'due' ? num('dueDays', 'Due after (days)') : ''}
        <label class="f" style="grid-column:1/-1">Share is worked out on <span class="tag">decided 19-Dec · ratification pending</span><select data-p="basis">${Object.entries(BASIS).map(([k, v]) => `<option value="${k}"${S.p.basis === k ? ' selected' : ''}>${v}</option>`).join('')}</select></label></div>
        <h3 style="margin-top:14px">Monthly fixed cost deducted from the share <span class="tag warn">confirm the components</span></h3>
        <table class="t">${S.p.fixed.map((x, i) => `<tr><td><input data-fx="${i}" data-k="label" value="${E(x.label)}"></td><td style="width:120px"><input data-fx="${i}" data-k="amt" inputmode="numeric" value="${E(x.amt)}"></td><td style="width:110px" class="small"><label><input type="checkbox" data-fx="${i}" data-k="inc" ${x.inc ? 'checked' : ''} style="width:auto"> deduct</label></td><td style="width:30px"><button class="btn link" data-fxdel="${i}">✕</button></td></tr>`).join('')}</table>
        <button class="btn link" id="fxadd">+ component</button>
        <p class="small mut">Untick anything already counted elsewhere so it is never deducted twice. Employee PF, professional tax and salary TDS are deductions from the BA's own salary through payroll – not deducted again here.</p>
        <h3 style="margin-top:10px">Other permitted adjustments</h3>
        <table class="t">${S.p.other.map((x, i) => `<tr><td><input data-ot="${i}" data-k="label" value="${E(x.label)}"></td><td style="width:120px"><input data-ot="${i}" data-k="amt" inputmode="numeric" value="${E(x.amt)}"></td><td style="width:30px"><button class="btn link" data-otdel="${i}">✕</button></td></tr>`).join('')}</table>
        <button class="btn link" id="otadd">+ adjustment (e.g. document verification charges)</button>
        <div class="grid" style="margin-top:8px">${num('incTds', 'Illustrative TDS on the incentive (%) – in payroll this is worked out with salary under s.192')}</div>
      </div>
      <h2>2 · Invoices and bank credits</h2>
      <div class="card edit">
        <div class="grid"><label class="f">Claim period from<input type="date" data-st="from" value="${E(S.st.from)}"></label><label class="f">to<input type="date" data-st="to" value="${E(S.st.to)}"></label></div>
        ${S.st.invoices.map((v, i) => `<div class="inv"><div class="grid">
          <label class="f">Invoice no.<input data-iv="${i}" data-k="no" value="${E(v.no)}"></label><label class="f">Bank / client<input data-iv="${i}" data-k="client" value="${E(v.client || '')}"></label>
          <label class="f">Invoice date<input type="date" data-iv="${i}" data-k="date" value="${E(v.date)}"></label><label class="f">Value before GST (₹)<input data-iv="${i}" data-k="taxable" inputmode="numeric" value="${E(v.taxable)}"></label>
          ${S.p.clock === 'submission' ? `<label class="f">Submitted to the bank<input type="date" data-iv="${i}" data-k="submitted" value="${E(v.submitted || '')}"></label>` : ''}
          <label class="f">Bank deducts TDS?<select data-iv="${i}" data-k="noTds"><option value="0"${!v.noTds ? ' selected' : ''}>Yes</option><option value="1"${v.noTds ? ' selected' : ''}>No</option></select></label></div>
          <table class="t" style="margin-top:8px"><tr><th>Bank credit date</th><th class="n">Amount (₹)</th><th>Status in Sanchai Book</th><th></th></tr>
          ${(v.receipts || []).map((x, j) => `<tr><td><input type="date" data-rc="${i}.${j}" data-k="date" value="${E(x.date)}"></td><td><input data-rc="${i}.${j}" data-k="amt" inputmode="numeric" value="${E(x.amt)}"></td><td><select data-rc="${i}.${j}" data-k="status">${Object.entries(ST).map(([k, l]) => `<option value="${k}"${x.status === k ? ' selected' : ''}>${l}</option>`).join('')}</select></td><td><button class="btn link" data-rcdel="${i}.${j}">✕</button></td></tr>`).join('')}</table>
          <button class="btn link" data-rcadd="${i}">+ bank credit</button> <button class="btn link" data-ivdel="${i}" style="float:right">Remove invoice</button></div>`).join('')}
        <button class="btn ghost sm" id="ivadd">+ invoice</button>
      </div>
    </div>
    <div>
      <h2>3 · Each invoice as at ${E(fmtD(S.st.to))}</h2>
      ${r.inv.map(v => `<div class="inv"><div class="head"><b>${E(v.no)}</b><span class="mut small">${E(v.client || '')} · ${E(fmtD(v.date))}</span><span class="tag ${/full/.test(v.status) ? 'ok' : /over/.test(v.status) ? 'bad' : 'warn'}">${E(v.status)}</span></div>
        <div class="kv"><div>Invoice (with GST)<b>${R(v.gross)}</b></div><div>of which GST<b>${R(v.gstAmt)}</b></div><div>TDS by the bank<b>${R(v.tds)}</b></div><div>Expected in the bank<b>${R(v.netDue)}</b></div>
        <div>Settled (approved)<b>${R(v.settled)}</b></div><div>Outstanding<b>${R(v.outstanding)}</b></div><div>60-day window ${v.inWindow ? 'ends' : 'ended'}<b>${E(fmtD(v.windowEnds))}</b><span class="small">${v.inWindow ? `${Math.max(0, S.p.windowDays - v.age)} days left` : `${v.age - S.p.windowDays} days ago`}</span></div>
        <div>GST adjustment held<b>${R(v.heldNow)}</b></div></div>
        ${v.pendingCash ? `<div class="ev">₹${CLAIM.fmt(v.pendingCash)} has reached the bank but is ${v.unmapped ? 'not mapped yet' : 'with Accounts for approval'} – it is not counted until Accounts approves the mapping.</div>` : ''}
        ${v.events.map(e => `<div class="ev ${e.type === 'gst_released' ? 'rel' : ''}"><b>${E(fmtD(e.date))} · ${e.type === 'gst_recovered' ? 'GST adjustment recovered' : 'GST adjustment released'}: ${R(e.amt)}</b><br>${E(e.note)}</div>`).join('')}
      </div>`).join('')}
      <h2>4 · Settlement statement for ${E(fmtD(S.st.from))} – ${E(fmtD(S.st.to))}</h2>
      <div class="card"><table class="t stmt">
        <tr><td>Bank credits approved in this period<span class="why">Cash that reached Crux's account and was mapped by the BA and approved by Accounts</span></td><td class="n">${R(r.cashIn)}</td></tr>
        <tr class="sub"><td>+ client TDS on those receipts (tax credit to Crux)</td><td class="n">${R(r.tdsIn)}</td></tr>
        <tr class="sub"><td>– GST inside those receipts (payable to the government)</td><td class="n">${R(r.gstIn)}</td></tr>
        <tr><td><b>Eligible reconciled collection</b><span class="why">${E(BASIS[S.p.basis])}</span></td><td class="n"><b>${R(r.eligibleBase)}</b></td></tr>
        <tr><td>BA share at ${E(S.p.share)}%</td><td class="n">${R(r.share)}</td></tr>
        ${r.fixedUsed.map(x => `<tr class="sub"><td>– ${E(x.label)}</td><td class="n">${R(x.amt)}</td></tr>`).join('')}
        <tr><td>– Monthly fixed cost (total)</td><td class="n">${R(r.fixed)}</td></tr>
        ${S.p.other.length ? `<tr><td>– Other permitted adjustments</td><td class="n">${R(r.other)}</td></tr>` : ''}
        <tr><td>– GST adjustments recovered this period<span class="why">Invoices unpaid at the end of their 60-day window</span></td><td class="n">${R(r.gstRec)}</td></tr>
        <tr><td>+ GST adjustments released this period<span class="why">Earlier recoveries on invoices now collected and approved</span></td><td class="n">${R(r.gstRel)}</td></tr>
        <tr class="tot"><td>${r.net >= 0 ? 'Indicative incentive' : 'Shortfall for the period'}</td><td class="n">${R(Math.abs(r.net))}</td></tr>
        ${r.net > 0 ? `<tr><td>– TDS on the incentive (${E(S.p.incTds)}%)</td><td class="n">${R(r.incTds)}</td></tr><tr class="tot"><td>Payable after Finance approval</td><td class="n">${R(r.payable)}</td></tr>` : ''}
      </table>
      ${r.net < 0 ? '<div class="note warn">The fixed cost and adjustments are more than the share this period. Whether a shortfall is carried forward to next month or written off is a <b>decision pending</b>.</div>' : ''}
      ${r.pendingCash ? `<div class="note warn"><b>Not in this claim:</b> ₹${CLAIM.fmt(r.pendingCash)} of bank credits on ${E(r.pendingInv.join(', '))} are not yet approved by Accounts.</div>` : ''}
      <p class="small mut">Totals across these invoices: outstanding ${R(r.totals.outstanding)} (of which past the 60-day window ${R(r.totals.overdue)}), GST adjustments held ${R(r.totals.gstHeld)}.</p></div>
      <h2>Keep in mind</h2>
      <div class="card small">
        <p><b>Four different things.</b> TDS the bank deducts from Crux's invoice is a tax credit to Crux. TDS on the BA's incentive is a separate deduction on a separate payment. GST is the government's money that Crux pays when it raises the invoice. Salary deductions (PF, PT, salary TDS) belong to payroll. They are never netted against each other.</p>
        <p><b>The GST adjustment is reversible.</b> It covers the GST Crux has already paid on an invoice that is still unpaid after the window. It is recorded per invoice, released when that invoice is collected and approved, and never recovered twice or above the GST actually unpaid.</p>
        <p><b>Collection is not reconciliation.</b> Money in the bank counts only after the BA maps it in Sanchai Book and Accounts approves the mapping.</p>
        <p class="mut">Figures are illustrative. The rules marked “decision pending” and the GST adjustment itself are to be confirmed by management, Finance / the CA and the Legal Consultant before the policy is issued.</p></div>
    </div>
  </div>`;
  wire();
}
function num(k, label) { return `<label class="f">${E(label)}<input data-p="${k}" inputmode="decimal" value="${E(S.p[k])}"></label>`; }
function fmtD(s) { const t = Date.parse(s); return isNaN(t) ? '' : new Date(t).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }); }
function journeyStep(r) {
  if (!r.inv.length) return 0;
  const anyRec = r.inv.some(v => (S.st.invoices.find(x => x.no === v.no)?.receipts || []).length);
  if (!anyRec) return 1;
  if (r.inv.some(v => v.unmapped)) return 3;
  if (r.inv.some(v => v.submitted)) return 5;
  return r.net > 0 ? 8 : 7;
}
function wire() {
  document.querySelectorAll('[data-s]').forEach(b => b.onclick = () => { const k = b.dataset.s; S.k = k; if (k !== 'own') { S.st = clone(CLAIM.SCENARIOS[k]); S.p = clone(CLAIM.DEFAULTS); } else S.k = 'own'; render(); });
  const own = () => { S.k = 'own'; };
  const numv = v => (v === '' ? '' : isNaN(+v) ? v : +v);
  document.querySelectorAll('[data-p]').forEach(el => el.onchange = () => { own(); S.p[el.dataset.p] = el.tagName === 'SELECT' ? el.value : numv(el.value); render(); });
  document.querySelectorAll('[data-st]').forEach(el => el.onchange = () => { own(); S.st[el.dataset.st] = el.value; render(); });
  document.querySelectorAll('[data-fx]').forEach(el => el.onchange = () => { own(); const x = S.p.fixed[+el.dataset.fx]; x[el.dataset.k] = el.type === 'checkbox' ? el.checked : el.dataset.k === 'amt' ? numv(el.value) : el.value; render(); });
  document.querySelectorAll('[data-fxdel]').forEach(b => b.onclick = () => { own(); S.p.fixed.splice(+b.dataset.fxdel, 1); render(); });
  $('#fxadd').onclick = () => { own(); S.p.fixed.push({ label: 'Other employment cost', amt: 0, inc: true }); render(); };
  document.querySelectorAll('[data-ot]').forEach(el => el.onchange = () => { own(); const x = S.p.other[+el.dataset.ot]; x[el.dataset.k] = el.dataset.k === 'amt' ? numv(el.value) : el.value; render(); });
  document.querySelectorAll('[data-otdel]').forEach(b => b.onclick = () => { own(); S.p.other.splice(+b.dataset.otdel, 1); render(); });
  $('#otadd').onclick = () => { own(); S.p.other.push({ label: 'Document verification charges', amt: 0 }); render(); };
  document.querySelectorAll('[data-iv]').forEach(el => el.onchange = () => { own(); const v = S.st.invoices[+el.dataset.iv], k = el.dataset.k; v[k] = k === 'taxable' ? numv(el.value) : k === 'noTds' ? el.value === '1' : el.value; render(); });
  document.querySelectorAll('[data-ivdel]').forEach(b => b.onclick = () => { own(); S.st.invoices.splice(+b.dataset.ivdel, 1); render(); });
  $('#ivadd').onclick = () => { own(); S.st.invoices.push({ no: 'INV-' + (200 + S.st.invoices.length), client: '', date: S.st.from, taxable: 50000, receipts: [] }); render(); };
  document.querySelectorAll('[data-rc]').forEach(el => el.onchange = () => { own(); const [i, j] = el.dataset.rc.split('.').map(Number); const x = S.st.invoices[i].receipts[j]; x[el.dataset.k] = el.dataset.k === 'amt' ? numv(el.value) : el.value; render(); });
  document.querySelectorAll('[data-rcdel]').forEach(b => b.onclick = () => { own(); const [i, j] = b.dataset.rcdel.split('.').map(Number); S.st.invoices[i].receipts.splice(j, 1); render(); });
  document.querySelectorAll('[data-rcadd]').forEach(b => b.onclick = () => { own(); const v = S.st.invoices[+b.dataset.rcadd]; (v.receipts = v.receipts || []).push({ date: S.st.to, amt: 0, status: 'unmapped' }); render(); });
}
render();
