/* ==========================================================================
   FRAMEVAULT — SHARED LANDING PAGE INTERACTIONS
   Handles theme toggle, live /api/preview/:id stage switcher, code/CLI tabs,
   clipboard copy, and agency ROI calculator.
   ========================================================================== */

(function () {
  'use strict';

  // 1. Theme toggle synced with main app (localStorage.fv_theme)
  const themeBtn = document.getElementById('btnThemeToggle');
  if (themeBtn) {
    themeBtn.addEventListener('click', () => {
      const isDark = document.documentElement.classList.toggle('dark');
      try {
        localStorage.setItem('fv_theme', isDark ? 'dark' : 'light');
      } catch (e) {}
    });
  }

  // 2. Live Component Stage Switcher (uses safe same-origin /api/preview/:id)
  document.querySelectorAll('[data-stage-root]').forEach((root) => {
    const iframe = root.querySelector('.lp-stage-iframe');
    const codeLabel = root.querySelector('[data-stage-id]');
    const titleLabel = root.querySelector('[data-stage-title]');
    const tabs = root.querySelectorAll('.lp-stage-tab');

    tabs.forEach((btn) => {
      btn.addEventListener('click', () => {
        tabs.forEach((t) => t.classList.remove('active'));
        btn.classList.add('active');
        const compId = btn.getAttribute('data-comp-id');
        const compTitle = btn.getAttribute('data-comp-title');
        if (iframe && compId) {
          iframe.src = '/api/preview/' + encodeURIComponent(compId);
        }
        if (codeLabel && compId) codeLabel.textContent = compId;
        if (titleLabel && compTitle) titleLabel.textContent = compTitle;
      });
    });
  });

  // 3. Tabbed Code / Config / CLI Switcher + Copy Button
  document.querySelectorAll('[data-code-tabs]').forEach((shell) => {
    const tabs = shell.querySelectorAll('.lp-code-tab');
    const pre = shell.querySelector('.lp-pre');
    const copyBtn = shell.querySelector('.lp-copy-btn');
    const panels = shell.querySelectorAll('template[data-tab-panel]');

    function activate(key) {
      tabs.forEach((t) => t.classList.toggle('active', t.getAttribute('data-tab') === key));
      const match = Array.from(panels).find((p) => p.getAttribute('data-tab-panel') === key);
      if (match && pre) {
        pre.textContent = match.content.textContent.trim();
      }
    }

    tabs.forEach((t) => {
      t.addEventListener('click', () => activate(t.getAttribute('data-tab')));
    });

    if (tabs.length) {
      activate(tabs[0].getAttribute('data-tab'));
    }

    if (copyBtn && pre) {
      copyBtn.addEventListener('click', async () => {
        try {
          await navigator.clipboard.writeText(pre.textContent || '');
          const orig = copyBtn.textContent;
          copyBtn.textContent = 'Copied!';
          setTimeout(() => {
            copyBtn.textContent = orig;
          }, 1600);
        } catch (e) {}
      });
    }
  });

  // 4. Agency ROI Calculator (if present on page)
  const sitesInput = document.getElementById('calcClientSites');
  const rateInput = document.getElementById('calcHourlyRate');
  if (sitesInput && rateInput) {
    const sitesVal = document.getElementById('calcClientSitesVal');
    const rateVal = document.getElementById('calcHourlyRateVal');
    const savingsOut = document.getElementById('calcSavingsOut');
    const hoursOut = document.getElementById('calcHoursOut');

    function updateCalc() {
      const sites = Number(sitesInput.value) || 1;
      const rate = Number(rateInput.value) || 75;
      const hoursSaved = sites * 14; // ~14 hrs saved per client project on custom 3D/shaders
      const dollarsSaved = Math.max(0, hoursSaved * rate - 4.99);
      if (sitesVal) sitesVal.textContent = sites + (sites === 1 ? ' site/yr' : ' sites/yr');
      if (rateVal) rateVal.textContent = '$' + rate + '/hr';
      if (hoursOut) hoursOut.textContent = hoursSaved.toLocaleString() + ' hrs saved / year';
      if (savingsOut) savingsOut.textContent = '$' + Math.round(dollarsSaved).toLocaleString();
    }

    sitesInput.addEventListener('input', updateCalc);
    rateInput.addEventListener('input', updateCalc);
    updateCalc();
  }
})();
