function renderAnalyticsDashboardHtml() {
  return `<!DOCTYPE html>
<html lang="en" class="dark">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>FrameVault — First-Party Analytics</title>
  <link rel="icon" type="image/svg+xml" href="/favicon.svg">
  <style>
    :root {
      --bg: #09090b;
      --panel: #111114;
      --panel-2: #18181c;
      --border: rgba(255, 255, 255, 0.08);
      --border-strong: rgba(255, 255, 255, 0.14);
      --text: #fafafa;
      --muted: #a1a1aa;
      --accent: #3b82f6;
      --accent-soft: rgba(59, 130, 246, 0.16);
      --green: #22c55e;
      --amber: #f59e0b;
    }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      font-family: Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      background: var(--bg);
      color: var(--text);
      line-height: 1.5;
      min-height: 100vh;
    }
    .wrap { max-width: 1180px; margin: 0 auto; padding: 28px 20px 64px; }
    header {
      display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between;
      gap: 16px; padding-bottom: 20px; border-bottom: 1px solid var(--border); margin-bottom: 24px;
    }
    .brand { display: flex; align-items: center; gap: 10px; }
    .brand h1 { font-size: 19px; font-weight: 600; letter-spacing: -0.02em; }
    .pill {
      font-size: 11px; font-weight: 600; padding: 3px 9px; border-radius: 999px;
      background: var(--accent-soft); color: #93c5fd; letter-spacing: 0.03em;
    }
    .controls { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
    .seg { display: inline-flex; background: var(--panel); border: 1px solid var(--border); border-radius: 10px; padding: 3px; }
    .seg button {
      background: transparent; border: none; color: var(--muted); font-size: 12.5px; font-weight: 500;
      padding: 6px 11px; border-radius: 7px; cursor: pointer;
    }
    .seg button.active { background: var(--panel-2); color: var(--text); }
    .btn {
      background: var(--panel); border: 1px solid var(--border-strong); color: var(--text);
      font-size: 12.5px; font-weight: 500; padding: 8px 12px; border-radius: 9px; cursor: pointer;
      text-decoration: none; display: inline-flex; align-items: center; gap: 6px;
    }
    .btn:hover { background: var(--panel-2); }
    .btn-primary { background: var(--accent); border-color: var(--accent); color: #fff; }
    .btn-primary:hover { filter: brightness(1.08); }

    .auth-card {
      max-width: 420px; margin: 80px auto; background: var(--panel); border: 1px solid var(--border);
      border-radius: 16px; padding: 28px;
    }
    .auth-card h2 { font-size: 18px; margin-bottom: 6px; }
    .auth-card p { font-size: 13.5px; color: var(--muted); margin-bottom: 18px; }
    .auth-card input {
      width: 100%; background: var(--bg); border: 1px solid var(--border-strong); color: var(--text);
      padding: 10px 12px; border-radius: 9px; font-size: 14px; margin-bottom: 12px; outline: none;
    }
    .auth-card input:focus { border-color: var(--accent); }
    .auth-err { color: #f87171; font-size: 12.5px; margin-top: 8px; min-height: 18px; }

    .kpi-grid {
      display: grid; grid-template-columns: repeat(auto-fit, minmax(175px, 1fr));
      gap: 12px; margin-bottom: 20px;
    }
    .kpi {
      background: var(--panel); border: 1px solid var(--border); border-radius: 14px; padding: 16px 18px;
    }
    .kpi-label {
      font-size: 12px; color: var(--muted); display: flex; align-items: center; gap: 7px; margin-bottom: 6px;
    }
    .dot-live {
      width: 8px; height: 8px; border-radius: 50%; background: var(--green);
      box-shadow: 0 0 0 4px rgba(34, 197, 94, 0.2);
    }
    .kpi-val { font-size: 26px; font-weight: 700; letter-spacing: -0.03em; }
    .kpi-sub { font-size: 11.5px; color: var(--muted); margin-top: 2px; }

    .card {
      background: var(--panel); border: 1px solid var(--border); border-radius: 14px; padding: 18px 20px;
      margin-bottom: 16px;
    }
    .card-head {
      display: flex; align-items: center; justify-content: space-between; margin-bottom: 14px;
    }
    .card-title { font-size: 14px; font-weight: 600; }
    .card-meta { font-size: 12px; color: var(--muted); }

    .chart {
      display: flex; align-items: flex-end; gap: 4px; height: 180px; padding-top: 12px;
      border-bottom: 1px solid var(--border);
    }
    .bar-col {
      flex: 1; min-width: 4px; height: 100%; display: flex; flex-direction: column;
      justify-content: flex-end; align-items: center; position: relative;
    }
    .bar-pv {
      width: 100%; background: linear-gradient(180deg, #60a5fa, #2563eb);
      border-radius: 4px 4px 0 0; min-height: 2px; transition: height 0.25s ease;
    }
    .bar-col:hover .bar-pv { filter: brightness(1.2); }
    .chart-axis {
      display: flex; justify-content: space-between; font-size: 11px; color: var(--muted); margin-top: 8px;
    }

    .grid-2 { display: grid; grid-template-columns: repeat(auto-fit, minmax(320px, 1fr)); gap: 16px; }
    .list { list-style: none; display: flex; flex-direction: column; gap: 8px; }
    .list li {
      display: flex; align-items: center; justify-content: space-between; gap: 12px;
      font-size: 13px; padding: 7px 10px; border-radius: 8px; background: var(--panel-2);
    }
    .list .label { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .list .count { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 12px; color: #93c5fd; font-weight: 600; }

    table { width: 100%; border-collapse: collapse; font-size: 12.5px; }
    th, td { text-align: left; padding: 8px 10px; border-bottom: 1px solid var(--border); }
    th { color: var(--muted); font-weight: 500; font-size: 11.5px; text-transform: uppercase; letter-spacing: 0.04em; }
    .tag {
      display: inline-block; padding: 2px 7px; border-radius: 6px; font-size: 11px; font-weight: 600;
      background: var(--panel-2); color: var(--text);
    }
    .tag-pageview { background: rgba(59, 130, 246, 0.16); color: #93c5fd; }
    .tag-component_view { background: rgba(168, 85, 247, 0.16); color: #d8b4fe; }
    .tag-checkout_open { background: rgba(34, 197, 94, 0.16); color: #86efac; }
    .tag-canvas_open { background: rgba(245, 158, 11, 0.16); color: #fcd34d; }
    .tag-pending { background: rgba(255, 255, 255, 0.08); color: #e4e4e7; border: 1px solid var(--border-strong); }
    .tag-paid { background: #fafafa; color: #09090b; }
    .tag-refunded { background: rgba(239, 68, 68, 0.16); color: #fca5a5; }
    .btn-sm { padding: 5px 10px; font-size: 11.5px; border-radius: 7px; }
    .btn-mark-paid { background: #fafafa; color: #09090b; border-color: #fafafa; font-weight: 600; }
    .btn-mark-paid:hover { opacity: 0.88; background: #fafafa; }
    .btn-mark-paid:disabled { opacity: 0.5; cursor: not-allowed; }
    .mono { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; }
    .hidden { display: none !important; }
    .empty { color: var(--muted); font-size: 13px; padding: 12px 0; }
  </style>
</head>
<body>
  <div class="wrap">
    <header>
      <div class="brand">
        <h1>FrameVault Owner Console</h1>
        <span class="pill">Owner Only · Private</span>
      </div>
      <div class="controls">
        <div class="seg" id="sectionTabs">
          <button type="button" data-section="analytics" class="active">Analytics</button>
          <button type="button" data-section="affiliates">Affiliate Payouts</button>
        </div>
        <div class="seg" id="rangeTabs">
          <button type="button" data-days="7">7d</button>
          <button type="button" data-days="30" class="active">30d</button>
          <button type="button" data-days="90">90d</button>
        </div>
        <button type="button" class="btn" id="btnRefresh">Refresh</button>
        <a href="/" class="btn">Back to Site</a>
      </div>
    </header>

    <section id="authGate" class="auth-card hidden">
      <h2>Owner Access Required</h2>
      <p>Enter your <code>OWNER_LICENSE_KEY</code> (from <code>.env</code> or Render Environment Variables) to view private analytics and affiliate payouts.</p>
      <form id="authForm">
        <input type="password" id="ownerKeyInput" placeholder="Enter OWNER_LICENSE_KEY" autocomplete="current-password" required>
        <button type="submit" class="btn btn-primary" style="width:100%; justify-content:center;">Unlock Owner Console</button>
      </form>
      <div class="auth-err" id="authErr"></div>
    </section>

    <main id="dashboard" class="hidden">
      <div id="analyticsSection">
      <div class="kpi-grid">
        <div class="kpi">
          <div class="kpi-label"><span class="dot-live"></span>Live Now (5m)</div>
          <div class="kpi-val" id="kLive">0</div>
          <div class="kpi-sub">active visitors</div>
        </div>
        <div class="kpi">
          <div class="kpi-label">Today (24h)</div>
          <div class="kpi-val" id="kTodayPv">0</div>
          <div class="kpi-sub" id="kTodayUv">0 unique visitors</div>
        </div>
        <div class="kpi">
          <div class="kpi-label" id="kRangeLabel">Pageviews (30d)</div>
          <div class="kpi-val" id="kPv">0</div>
          <div class="kpi-sub" id="kUv">0 unique visitors</div>
        </div>
        <div class="kpi">
          <div class="kpi-label">Component Views</div>
          <div class="kpi-val" id="kComp">0</div>
          <div class="kpi-sub" id="kCanvas">0 canvas opens</div>
        </div>
        <div class="kpi">
          <div class="kpi-label">Checkout Clicks</div>
          <div class="kpi-val" id="kCheckout">0</div>
          <div class="kpi-sub" id="kLicenses">0 active licenses</div>
        </div>
        <div class="kpi">
          <div class="kpi-label">Code Exports</div>
          <div class="kpi-val" id="kExports">0</div>
          <div class="kpi-sub">all-time exports</div>
        </div>
      </div>

      <div class="card">
        <div class="card-head">
          <div class="card-title">Daily Pageviews</div>
          <div class="card-meta" id="chartMeta">Hover any bar for details</div>
        </div>
        <div class="chart" id="dailyChart"></div>
        <div class="chart-axis"><span id="axisStart"></span><span id="axisEnd"></span></div>
      </div>

      <div class="grid-2">
        <div class="card">
          <div class="card-head"><div class="card-title">Top Viewed Components</div></div>
          <ul class="list" id="topComponents"></ul>
        </div>
        <div class="card">
          <div class="card-head"><div class="card-title">Top Referrers &amp; Devices</div></div>
          <ul class="list" id="topReferrers"></ul>
          <div style="margin-top:14px; padding-top:12px; border-top:1px solid var(--border); display:flex; gap:14px; font-size:12.5px; color:var(--muted);" id="deviceSummary"></div>
        </div>
      </div>

      <div class="card">
        <div class="card-head">
          <div class="card-title">Recent Activity</div>
          <div class="card-meta" id="updatedAt"></div>
        </div>
        <div style="overflow-x:auto;">
          <table>
            <thead>
              <tr><th>Event</th><th>Target / Path</th><th>Referrer</th><th>Device</th><th>Time</th></tr>
            </thead>
            <tbody id="recentBody"></tbody>
          </table>
        </div>
      </div>
      </div>

      <!-- OWNER-ONLY AFFILIATE PAYOUTS PANEL -->
      <div id="affiliatesSection" class="hidden">
        <div class="kpi-grid">
          <div class="kpi">
            <div class="kpi-label">Pending Payouts (40% Owed)</div>
            <div class="kpi-val mono" id="affPending">$0.00</div>
            <div class="kpi-sub">ready to send to creators</div>
          </div>
          <div class="kpi">
            <div class="kpi-label">Total Paid Out</div>
            <div class="kpi-val mono" id="affPaid">$0.00</div>
            <div class="kpi-sub" id="affTotalComm">All-time 40%: $0.00</div>
          </div>
          <div class="kpi">
            <div class="kpi-label">Paid Referrals</div>
            <div class="kpi-val mono" id="affConversions">0</div>
            <div class="kpi-sub" id="affClicks">0 total referral clicks</div>
          </div>
          <div class="kpi">
            <div class="kpi-label">Active Creators</div>
            <div class="kpi-val mono" id="affCreatorsCount">0</div>
            <div class="kpi-sub" id="affLinksCount">0 active random links</div>
          </div>
        </div>

        <div class="card">
          <div class="card-head">
            <div class="card-title">Creators &amp; Saved Payout Destinations</div>
            <div class="card-meta">Owner-only view · Copy UPI / PayPal / Bank details to pay creators</div>
          </div>
          <div style="overflow-x:auto;">
            <table>
              <thead>
                <tr>
                  <th>Creator Email</th>
                  <th>Payout Method</th>
                  <th>Payout Details</th>
                  <th>Links / Clicks</th>
                  <th>Paid Sales</th>
                  <th>Pending (40%)</th>
                  <th>Paid Out</th>
                </tr>
              </thead>
              <tbody id="affCreatorsBody"></tbody>
            </table>
          </div>
        </div>

        <div class="card">
          <div class="card-head">
            <div class="card-title">Referral Commissions Ledger</div>
            <div class="card-meta">Click "Mark Paid" after transferring the 40% payout to the creator</div>
          </div>
          <div style="overflow-x:auto;">
            <table>
              <thead>
                <tr>
                  <th>Creator</th>
                  <th>Customer</th>
                  <th>Code</th>
                  <th>Order Fee</th>
                  <th>40% Cut</th>
                  <th>Status</th>
                  <th>Date</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody id="affReferralsBody"></tbody>
            </table>
          </div>
        </div>
      </div>
    </main>
  </div>

  <script>
    (function () {
      const qs = new URLSearchParams(window.location.search);
      let ownerKey = qs.get('key') || sessionStorage.getItem('fv_analytics_key') || '';
      let activeSection = qs.get('tab') === 'affiliates' ? 'affiliates' : 'analytics';
      if (qs.get('key')) {
        sessionStorage.setItem('fv_analytics_key', qs.get('key'));
        history.replaceState(null, '', window.location.pathname);
      }
      let days = 30;

      const authGate = document.getElementById('authGate');
      const dashboard = document.getElementById('dashboard');
      const authErr = document.getElementById('authErr');
      const analyticsSection = document.getElementById('analyticsSection');
      const affiliatesSection = document.getElementById('affiliatesSection');
      const rangeTabs = document.getElementById('rangeTabs');

      function esc(s) {
        return String(s ?? '').replace(/[&<>"']/g, c => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c]));
      }

      function fmtMoney(cents, currency) {
        const curr = String(currency || 'USD').toUpperCase();
        const sym = curr === 'INR' ? '₹' : curr === 'EUR' ? '€' : curr === 'GBP' ? '£' : '$';
        return sym + (Number(cents || 0) / 100).toFixed(2);
      }

      function applySectionTab() {
        const isAff = activeSection === 'affiliates';
        analyticsSection.classList.toggle('hidden', isAff);
        affiliatesSection.classList.toggle('hidden', !isAff);
        rangeTabs.classList.toggle('hidden', isAff);
        document.querySelectorAll('#sectionTabs button').forEach(b => {
          b.classList.toggle('active', b.dataset.section === activeSection);
        });
      }

      function authHeaders() {
        const headers = {};
        if (ownerKey) headers['x-owner-key'] = ownerKey;
        return headers;
      }

      async function loadData() {
        applySectionTab();
        const headers = authHeaders();
        const [analyticsRes, affRes] = await Promise.all([
          fetch('/api/admin/analytics?days=' + days, { headers, credentials: 'same-origin' }),
          fetch('/api/admin/affiliates', { headers, credentials: 'same-origin' })
        ]);
        if (analyticsRes.status === 401 || analyticsRes.status === 403 || affRes.status === 401 || affRes.status === 403) {
          dashboard.classList.add('hidden');
          authGate.classList.remove('hidden');
          if (ownerKey) authErr.textContent = 'Invalid OWNER_LICENSE_KEY.';
          return;
        }
        if (!analyticsRes.ok) {
          authErr.textContent = 'Error loading analytics (' + analyticsRes.status + ')';
          return;
        }
        const data = await analyticsRes.json();
        const affData = affRes.ok ? await affRes.json() : null;
        authGate.classList.add('hidden');
        dashboard.classList.remove('hidden');
        render(data);
        if (affData) renderAffiliates(affData);
      }

      function renderAffiliates(aff) {
        const s = aff.summary || {};
        const defaultCurr = (aff.referrals && aff.referrals[0] && aff.referrals[0].currency) || 'usd';
        document.getElementById('affPending').textContent = fmtMoney(s.pendingCents || 0, defaultCurr);
        document.getElementById('affPaid').textContent = fmtMoney(s.paidCents || 0, defaultCurr);
        document.getElementById('affTotalComm').textContent = 'All-time 40%: ' + fmtMoney(s.totalCommissionCents || 0, defaultCurr);
        document.getElementById('affConversions').textContent = s.totalConversions ?? 0;
        document.getElementById('affClicks').textContent = (s.totalClicks ?? 0) + ' total referral clicks';
        document.getElementById('affCreatorsCount').textContent = s.totalCreators ?? 0;
        document.getElementById('affLinksCount').textContent = (s.totalLinks ?? 0) + ' active random links';

        const creatorsBody = document.getElementById('affCreatorsBody');
        const creators = aff.creators || [];
        creatorsBody.innerHTML = creators.length
          ? creators.map(c => {
              const detailsCell = c.payoutDetails
                ? '<span class="mono">' + esc(c.payoutDetails) + '</span> <button type="button" class="btn btn-sm" data-copy="' + esc(c.payoutDetails) + '">Copy</button>'
                : '<span style="color:var(--muted);">Not set yet</span>';
              return '<tr>' +
                '<td>' + esc(c.creatorEmail) + '</td>' +
                '<td>' + esc((c.payoutMethod || '—').toUpperCase()) + '</td>' +
                '<td>' + detailsCell + '</td>' +
                '<td class="mono">' + Number(c.linksCount || 0) + ' / ' + Number(c.clicks || 0) + '</td>' +
                '<td class="mono">' + Number(c.conversions || 0) + '</td>' +
                '<td class="mono" style="font-weight:600;">' + fmtMoney(c.pendingCents || 0, defaultCurr) + '</td>' +
                '<td class="mono">' + fmtMoney(c.paidCents || 0, defaultCurr) + '</td>' +
                '</tr>';
            }).join('')
          : '<tr><td colspan="7" class="empty">No affiliate creators yet.</td></tr>';

        const refsBody = document.getElementById('affReferralsBody');
        const refs = aff.referrals || [];
        refsBody.innerHTML = refs.length
          ? refs.map(r => {
              const statusCls = r.status === 'paid' ? 'tag tag-paid' : r.status === 'refunded' ? 'tag tag-refunded' : 'tag tag-pending';
              const actionBtn = r.status === 'pending'
                ? '<button type="button" class="btn btn-sm btn-mark-paid" data-mark-paid="' + esc(r.referralId) + '">Mark Paid</button>'
                : '<span style="color:var(--muted);">—</span>';
              const when = r.createdAt ? new Date(r.createdAt).toLocaleDateString() : '—';
              return '<tr>' +
                '<td>' + esc(r.creatorEmail) + '</td>' +
                '<td>' + esc(r.customerEmail) + '</td>' +
                '<td class="mono">' + esc(r.affiliateCode) + '</td>' +
                '<td class="mono">' + fmtMoney(r.orderAmountCents, r.currency) + '</td>' +
                '<td class="mono" style="font-weight:600;">' + fmtMoney(r.commissionCents, r.currency) + '</td>' +
                '<td><span class="' + statusCls + '">' + esc(r.status) + '</span></td>' +
                '<td style="color:var(--muted);">' + esc(when) + '</td>' +
                '<td>' + actionBtn + '</td>' +
                '</tr>';
            }).join('')
          : '<tr><td colspan="8" class="empty">No paid affiliate referrals yet.</td></tr>';
      }

      function render(data) {
        const t = data.totals || {};
        const ppvToday = t.pagesPerVisitToday ? ' · ' + Number(t.pagesPerVisitToday).toFixed(2) + ' pages/visit' : '';
        const ppvRange = t.pagesPerVisit ? ' · ' + Number(t.pagesPerVisit).toFixed(2) + ' pages/visit' : '';
        document.getElementById('kLive').textContent = t.liveNow ?? 0;
        document.getElementById('kTodayPv').textContent = t.pageviewsToday ?? 0;
        document.getElementById('kTodayUv').textContent = (t.uniqueToday ?? 0) + ' unique' + ppvToday;
        document.getElementById('kRangeLabel').textContent = 'Pageviews (' + data.rangeDays + 'd)';
        document.getElementById('kPv').textContent = t.pageviews ?? 0;
        document.getElementById('kUv').textContent = (t.uniqueVisitors ?? 0) + ' unique' + ppvRange;
        document.getElementById('kComp').textContent = t.componentViews ?? 0;
        document.getElementById('kCanvas').textContent = (t.canvasOpens ?? 0) + ' canvas opens';
        document.getElementById('kCheckout').textContent = t.checkoutClicks ?? 0;
        document.getElementById('kLicenses').textContent = (t.activeLicenses ?? 0) + ' active licenses';
        document.getElementById('kExports').textContent = t.totalExports ?? 0;
        document.getElementById('updatedAt').textContent = 'Updated ' + new Date(data.generatedAt).toLocaleTimeString();

        const daily = data.daily || [];
        const maxPv = Math.max(1, ...daily.map(d => d.pageviews));
        const chartEl = document.getElementById('dailyChart');
        chartEl.innerHTML = daily.map(d => {
          const h = Math.max(2, Math.round((d.pageviews / maxPv) * 100));
          const title = d.date + ': ' + d.pageviews + ' pageviews, ' + d.uniqueVisitors + ' unique';
          return '<div class="bar-col" title="' + esc(title) + '"><div class="bar-pv" style="height:' + h + '%"></div></div>';
        }).join('');
        document.getElementById('axisStart').textContent = daily[0]?.date || '';
        document.getElementById('axisEnd').textContent = daily[daily.length - 1]?.date || '';

        const compEl = document.getElementById('topComponents');
        compEl.innerHTML = (data.topComponents || []).length
          ? data.topComponents.map(c => '<li><span class="label">' + esc(c.componentId) + '</span><span class="count">' + c.count + '</span></li>').join('')
          : '<li class="empty">No component views recorded yet.</li>';

        const refEl = document.getElementById('topReferrers');
        refEl.innerHTML = (data.topReferrers || []).length
          ? data.topReferrers.map(r => '<li><span class="label">' + esc(r.referrer) + '</span><span class="count">' + r.count + '</span></li>').join('')
          : '<li class="empty">No pageviews recorded yet.</li>';

        const dev = data.devices || { desktop: 0, mobile: 0, tablet: 0 };
        document.getElementById('deviceSummary').innerHTML =
          '<span>Desktop: <strong>' + dev.desktop + '</strong></span>' +
          '<span>Mobile: <strong>' + dev.mobile + '</strong></span>' +
          '<span>Tablet: <strong>' + dev.tablet + '</strong></span>';

        const body = document.getElementById('recentBody');
        body.innerHTML = (data.recentEvents || []).length
          ? data.recentEvents.map(ev => {
              const cls = 'tag tag-' + String(ev.eventType || '').replace(/[^a-z_]/g, '');
              const when = new Date(ev.createdAt).toLocaleString();
              return '<tr><td><span class="' + cls + '">' + esc(ev.eventType) + '</span></td><td>' +
                esc(ev.target || ev.path || '/') + '</td><td>' + esc(ev.referrer || 'direct') +
                '</td><td>' + esc(ev.device || 'desktop') + '</td><td>' + esc(when) + '</td></tr>';
            }).join('')
          : '<tr><td colspan="5" class="empty">No events yet — visit the homepage to generate your first pageview.</td></tr>';
      }

      document.getElementById('authForm').addEventListener('submit', (e) => {
        e.preventDefault();
        ownerKey = document.getElementById('ownerKeyInput').value.trim();
        sessionStorage.setItem('fv_analytics_key', ownerKey);
        authErr.textContent = '';
        loadData();
      });

      document.getElementById('sectionTabs').addEventListener('click', (e) => {
        const btn = e.target.closest('button[data-section]');
        if (!btn) return;
        activeSection = btn.dataset.section || 'analytics';
        applySectionTab();
      });

      document.getElementById('rangeTabs').addEventListener('click', (e) => {
        const btn = e.target.closest('button[data-days]');
        if (!btn) return;
        days = Number(btn.dataset.days) || 30;
        document.querySelectorAll('#rangeTabs button').forEach(b => b.classList.toggle('active', b === btn));
        loadData();
      });

      document.getElementById('affCreatorsBody').addEventListener('click', async (e) => {
        const btn = e.target.closest('button[data-copy]');
        if (!btn) return;
        try {
          await navigator.clipboard.writeText(btn.dataset.copy);
          const orig = btn.textContent;
          btn.textContent = 'Copied';
          setTimeout(() => { btn.textContent = orig; }, 1400);
        } catch (_) {}
      });

      document.getElementById('affReferralsBody').addEventListener('click', async (e) => {
        const btn = e.target.closest('button[data-mark-paid]');
        if (!btn) return;
        const referralId = btn.dataset.markPaid;
        btn.disabled = true;
        btn.textContent = 'Saving...';
        try {
          const res = await fetch('/api/admin/affiliates/mark-paid', {
            method: 'POST',
            headers: { ...authHeaders(), 'Content-Type': 'application/json' },
            credentials: 'same-origin',
            body: JSON.stringify({ referralId })
          });
          if (res.ok) {
            await loadData();
          } else {
            btn.disabled = false;
            btn.textContent = 'Mark Paid';
          }
        } catch (_) {
          btn.disabled = false;
          btn.textContent = 'Mark Paid';
        }
      });

      document.getElementById('btnRefresh').addEventListener('click', loadData);
      loadData();
    })();
  </script>
</body>
</html>`;
}

module.exports = { renderAnalyticsDashboardHtml };
