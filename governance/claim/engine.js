/* CRUX – Business Associate claim-cycle engine (pure functions, no I/O; used by the calculator page and the tests).
   Keeps separate, never merged: invoice value, GST, client TDS, bank credit, reconciliation status, GST adjustment after the
   recovery window, its release on later collection, the BA's revenue share, the fixed-cost adjustment and incentive TDS.
   Every rule that management has not yet fixed is a setting (see DEFAULTS) – the calculator shows which one is in use. */
(function (root) {
  const DEFAULTS = {
    share: 80,              // BA revenue share, % – from the individual BA's approved agreement
    gst: 18,                // GST rate on Crux's invoice, %
    tds: 2,                 // TDS the client / bank deducts, % of taxable value (as actually deducted; 0 if none)
    windowDays: 60,         // recovery window
    clock: 'invoice',       // when the window starts: invoice | due | submission   (DECIDED 19-Dec-2026: invoice date; ratification pending)
    dueDays: 0,             // days after invoice date when 'due' is used
    basis: 'credit_net',    // what the share is applied on: taxable | credit_net | credit_gross   (DECIDED 19-Dec-2026: bank credit with GST removed; ratification pending)
    gstMethod: 'proportion',// GST exposure on the unpaid part: proportion of invoice GST (Finance to confirm)
    fixed: [{ label: 'Gross monthly salary / remuneration', amt: 45000, inc: true }, { label: 'Employer PF contribution', amt: 5000, inc: true }],
    other: [],              // other contractually permitted adjustments [{label, amt}]
    incTds: 0               // incentive paid through payroll (decided 19-Dec-2026): TDS is worked out with salary under s.192 – not a flat %; field kept for illustration only
  };
  const DAY = 86400000;
  const d = s => { const t = Date.parse(s); return isNaN(t) ? null : t; };
  const r2 = n => Math.round((n + Number.EPSILON) * 100) / 100;
  const sum = (a, f) => a.reduce((s, x) => s + (f ? f(x) : x), 0);

  function clockStart(inv, p) {
    const base = inv.clock || p.clock;
    if (base === 'submission' && inv.submitted) return d(inv.submitted);
    if (base === 'due') return d(inv.date) + (Number(inv.dueDays ?? p.dueDays) || 0) * DAY;
    return d(inv.date);
  }

  // one invoice, as at a date
  function invoice(inv, p, asOf) {
    const taxable = Number(inv.taxable) || 0, gstAmt = r2(taxable * p.gst / 100), gross = r2(taxable + gstAmt);
    const tds = inv.noTds ? 0 : r2(taxable * p.tds / 100), netDue = r2(gross - tds);      // what should reach the bank
    const cashToGross = netDue ? gross / netDue : 1;                                         // a rupee received settles this much of the invoice (TDS credited pro rata)
    const start = clockStart(inv, p), end = start + p.windowDays * DAY, now = d(asOf);
    const rec = (inv.receipts || []).filter(x => d(x.date) <= now).map(x => ({ ...x, amt: Number(x.amt) || 0, t: d(x.date) }));
    const approved = rec.filter(x => x.status === 'approved'), notYet = rec.filter(x => x.status !== 'approved');
    const settledBy = t => Math.min(gross, sum(approved.filter(x => x.t <= t), x => x.amt) * cashToGross);
    const settled = settledBy(now), outstanding = r2(Math.max(0, gross - settled));
    // GST adjustment: recorded once, when the window ends, on what is still unpaid (approved receipts only)
    let recovered = 0, released = 0, recoveredOn = null;
    const events = [];
    if (now >= end) {
      const unpaidAtEnd = Math.max(0, gross - settledBy(end));
      recovered = r2(gstAmt * unpaidAtEnd / gross); recoveredOn = new Date(end).toISOString().slice(0, 10);
      if (recovered > 0) {
        events.push({ type: 'gst_recovered', date: recoveredOn, amt: recovered, note: `Window ended with ₹${fmt(unpaidAtEnd)} of the invoice unpaid` });
        // releases: each approved receipt after the window releases the same share of the recovery that it settles of the unpaid amount
        let left = unpaidAtEnd, rel = 0;
        approved.filter(x => x.t > end).sort((a, b) => a.t - b.t).forEach(x => {
          const part = Math.min(left, x.amt * cashToGross); if (part <= 0) return;
          const r = r2(Math.min(recovered - rel, recovered * part / unpaidAtEnd)); left -= part; rel = r2(rel + r);
          events.push({ type: 'gst_released', date: x.date, amt: r, note: `₹${fmt(x.amt)} received and approved after the window` });
        });
        released = rel;
      }
    }
    const age = Math.floor((now - start) / DAY);
    const status = outstanding <= 0.5 ? 'Collected in full'
      : approved.length ? (now >= end ? 'Part collected – window over' : 'Part collected')
      : now >= end ? 'Unpaid – window over' : 'Pending collection';
    return { no: inv.no, client: inv.client, date: inv.date, taxable, gstAmt, gross, tds, netDue, cashToGross, start: new Date(start).toISOString().slice(0, 10),
      windowEnds: new Date(end).toISOString().slice(0, 10), age, inWindow: now < end, settled: r2(settled), outstanding,
      gstExposure: r2(gstAmt * outstanding / gross), recovered, released, heldNow: r2(recovered - released), recoveredOn,
      pendingCash: r2(sum(notYet, x => x.amt)), unmapped: notYet.filter(x => x.status === 'unmapped').length, submitted: notYet.filter(x => x.status === 'submitted').length,
      approved, status, events };
  }

  // a claim period: what is eligible, the share, adjustments and the indicative incentive
  function claim(state) {
    const p = Object.assign({}, DEFAULTS, state.p || {});
    const from = d(state.from), to = d(state.to);
    const inv = (state.invoices || []).map(x => invoice(x, p, state.to));
    const lines = [];
    let base = 0, cashIn = 0, tdsIn = 0, gstIn = 0;
    inv.forEach(v => v.approved.filter(x => x.t >= from && x.t <= to).forEach(x => {
      const settles = x.amt * v.cashToGross, taxPart = settles * v.taxable / v.gross, tdsPart = settles - x.amt, gstPart = settles * v.gstAmt / v.gross;
      const b = p.basis === 'credit_gross' ? x.amt : p.basis === 'credit_net' ? x.amt * v.taxable / v.gross : taxPart;
      base += b; cashIn += x.amt; tdsIn += tdsPart; gstIn += gstPart;
      lines.push({ inv: v.no, client: v.client, date: x.date, cash: x.amt, tds: r2(tdsPart), gst: r2(gstPart), taxable: r2(taxPart), base: r2(b) });
    }));
    const inPeriod = e => d(e.date) >= from && d(e.date) <= to;
    const gstRec = r2(sum(inv, v => sum(v.events.filter(e => e.type === 'gst_recovered' && inPeriod(e)), e => e.amt)));
    const gstRel = r2(sum(inv, v => sum(v.events.filter(e => e.type === 'gst_released' && inPeriod(e)), e => e.amt)));
    const fixedUsed = (p.fixed || []).filter(x => x.inc), fixed = r2(sum(fixedUsed, x => Number(x.amt) || 0));
    const other = r2(sum(p.other || [], x => Number(x.amt) || 0));
    const share = r2(base * p.share / 100);
    const net = r2(share - fixed - other - gstRec + gstRel);
    const incTds = net > 0 ? r2(net * p.incTds / 100) : 0;
    const pending = inv.filter(v => v.pendingCash > 0);
    return { p, inv, lines, eligibleBase: r2(base), cashIn: r2(cashIn), tdsIn: r2(tdsIn), gstIn: r2(gstIn), share, fixed, fixedUsed, other, gstRec, gstRel, net,
      incTds, payable: net > 0 ? r2(net - incTds) : 0, shortfall: net < 0 ? r2(-net) : 0,
      pendingCash: r2(sum(pending, v => v.pendingCash)), pendingInv: pending.map(v => v.no),
      totals: { gross: r2(sum(inv, v => v.gross)), outstanding: r2(sum(inv, v => v.outstanding)), overdue: r2(sum(inv.filter(v => !v.inWindow), v => v.outstanding)),
        gstHeld: r2(sum(inv, v => v.heldNow)), exposure: r2(sum(inv, v => v.gstExposure)) } };
  }
  function fmt(n) { n = Math.round(Number(n) || 0); const s = String(Math.abs(n)), l = s.slice(-3), r = s.slice(0, -3); return (n < 0 ? '-' : '') + (r ? r.replace(/\B(?=(\d{2})+(?!\d))/g, ',') + ',' : '') + l; }

  // the six worked scenarios of the brief (A–F); the same data drives the tests
  const SCENARIOS = {
    A: { title: 'A · Normal collection', from: '2027-01-01', to: '2027-01-31', invoices: [{ no: 'INV-101', client: 'Bank A', date: '2026-12-05', taxable: 100000, noTds: true, receipts: [{ date: '2027-01-12', amt: 118000, status: 'approved' }] }] },
    B: { title: 'B · Client deducts TDS', from: '2027-01-01', to: '2027-01-31', invoices: [{ no: 'INV-102', client: 'Bank B', date: '2026-12-05', taxable: 100000, receipts: [{ date: '2027-01-12', amt: 116000, status: 'approved' }] }] },
    C: { title: 'C · Unpaid after 60 days', from: '2027-02-01', to: '2027-02-28', invoices: [{ no: 'INV-103', client: 'Bank C', date: '2026-12-05', taxable: 100000, noTds: true, receipts: [] }] },
    D: { title: 'D · Collected later in full', from: '2027-03-01', to: '2027-03-31', invoices: [{ no: 'INV-103', client: 'Bank C', date: '2026-12-05', taxable: 100000, noTds: true, receipts: [{ date: '2027-03-10', amt: 118000, status: 'approved' }] }] },
    E: { title: 'E · Collected later, half', from: '2027-03-01', to: '2027-03-31', invoices: [{ no: 'INV-103', client: 'Bank C', date: '2026-12-05', taxable: 100000, noTds: true, receipts: [{ date: '2027-03-10', amt: 59000, status: 'approved' }] }] },
    F: { title: 'F · Money in the bank, not mapped', from: '2027-01-01', to: '2027-01-31', invoices: [{ no: 'INV-104', client: 'Bank D', date: '2026-12-05', taxable: 100000, noTds: true, receipts: [{ date: '2027-01-12', amt: 118000, status: 'unmapped' }] }] }
  };
  const api = { DEFAULTS, invoice, claim, fmt, SCENARIOS };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.CLAIM = api;
})(typeof window !== 'undefined' ? window : globalThis);
