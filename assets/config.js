/* config.js — loads data/site-config.json and applies it to every page.
   Set window.SITE_BASE = '../' on pages that live one folder deep (e.g. posts/)
   before including this script. Root-level pages don't need to set it. */
(function () {
  var BASE = window.SITE_BASE || '';

  function applyConfig(cfg) {
    // Logo / brand name wherever it appears
    document.querySelectorAll('[data-site="name"]').forEach(function (el) {
      el.textContent = cfg.siteName;
    });
    document.querySelectorAll('[data-site="tagline"]').forEach(function (el) {
      el.textContent = cfg.tagline;
    });
    document.querySelectorAll('[data-site="logo"]').forEach(function (el) {
      el.textContent = cfg.logoText;
    });
    document.querySelectorAll('[data-site="copyright-year-name"]').forEach(function (el) {
      var year = new Date().getFullYear();
      el.textContent = '© ' + year + ' ' + cfg.siteName + '. All rights reserved.';
    });

    // <title> tags: title element carries the page-specific part in
    // data-title-base, we append " | siteName" dynamically.
    var titleEl = document.querySelector('title');
    if (titleEl && titleEl.hasAttribute('data-title-base')) {
      titleEl.textContent = titleEl.getAttribute('data-title-base') + ' | ' + cfg.siteName;
    }

    document.dispatchEvent(new CustomEvent('siteconfig:ready', { detail: cfg }));
  }

  window.SnugConfig = {
    get: function () {
      return fetch(BASE + 'data/site-config.json').then(function (r) {
        if (!r.ok) throw new Error('site-config.json not found');
        return r.json();
      });
    },
    base: BASE
  };

  window.SnugConfig.get()
    .then(applyConfig)
    .catch(function (err) {
      console.warn('SnugNest: could not load site-config.json, using page defaults.', err);
    });
})();
