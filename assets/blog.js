/* blog.js — shared helpers for the JSON-driven blog listing.
   The 3 original posts stay as real static HTML files (untouched); this
   just reads their metadata from blog-posts.json so they appear in the
   same list as anything added later from the dashboard. */
(function () {
  var BASE = window.SITE_BASE || '';

  function fetchPosts() {
    return fetch(BASE + 'data/blog-posts.json').then(function (r) {
      if (!r.ok) throw new Error('blog-posts.json not found');
      return r.json();
    });
  }

  function sortByDateDesc(posts) {
    return posts.slice().sort(function (a, b) {
      return new Date(b.date) - new Date(a.date);
    });
  }

  function postHref(post) {
    if (post.external) return BASE + post.url;
    return BASE + 'blog-post.html?slug=' + encodeURIComponent(post.slug);
  }

  function escapeHTML(str) {
    var div = document.createElement('div');
    div.textContent = String(str == null ? '' : str);
    return div.innerHTML;
  }

  // Attribute-safe escaping (escapeHTML above doesn't escape quotes, which
  // is fine for text nodes but not safe to drop straight into src="..."/href="...").
  function escapeAttr(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  // Blocks unsafe schemes (javascript:, data:, vbscript:) and auto-adds
  // https:// to bare domains (e.g. "amzn.to/xyz") so pasted affiliate
  // links work without the owner having to remember the scheme. Relative
  // links ("store.html", "/product.html?id=1") and anchors pass through.
  function safeHref(url) {
    var u = (url || '').trim();
    if (!u) return '';
    if (/^(javascript|vbscript|data):/i.test(u)) return '#';
    if (/^[a-z][a-z0-9+.\-]*:/i.test(u)) return u;
    if (/^[\/#]/.test(u)) return u;
    return 'https://' + u;
  }

  // Minimal, safe inline formatting for body text: **bold**, *italic*,
  // and [link text](url). Escapes HTML first so this can never inject
  // arbitrary markup — only the three patterns above turn into tags.
  function formatInline(raw) {
    var s = escapeHTML(raw);
    s = s.replace(/\[([^\[\]]+)\]\(([^\s()]+)\)/g, function (match, text, url) {
      var href = safeHref(url);
      if (!href || href === '#') return text;
      return '<a href="' + escapeAttr(href) + '" target="_blank" rel="noopener noreferrer">' + text + '</a>';
    });
    s = s.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
    s = s.replace(/\*([^*]+)\*/g, '<em>$1</em>');
    return s;
  }

  // Upgrades legacy plain-string paragraphs (the old body format) into
  // block objects, so old and new posts both work through renderBodyHTML.
  function normalizeBody(body) {
    return (body || []).map(function (item) {
      if (typeof item === 'string') return { type: 'paragraph', text: item };
      return item || { type: 'paragraph', text: '' };
    });
  }

  // Renders a post body (array of blocks: paragraph/heading/image/quote/list)
  // into HTML. Shared by blog-post.html (public) and dashboard.js (preview),
  // so both always render a post identically.
  function renderBodyHTML(body) {
    return normalizeBody(body).map(function (b) {
      if (b.type === 'heading') {
        return b.text ? '<h2>' + formatInline(b.text) + '</h2>' : '';
      }
      if (b.type === 'image') {
        if (!b.src) return '';
        var img = '<img src="' + escapeAttr(b.src) + '" alt="' + escapeAttr(b.alt || '') + '" loading="lazy">';
        var href = safeHref(b.link);
        if (href && href !== '#') {
          img = '<a href="' + escapeAttr(href) + '" target="_blank" rel="noopener noreferrer">' + img + '</a>';
        }
        var caption = b.caption ? '<figcaption>' + formatInline(b.caption) + '</figcaption>' : '';
        return '<figure>' + img + caption + '</figure>';
      }
      if (b.type === 'quote') {
        return b.text ? '<blockquote>' + formatInline(b.text) + '</blockquote>' : '';
      }
      if (b.type === 'list') {
        var items = b.items || [];
        if (!items.length) return '';
        var tag = b.style === 'number' ? 'ol' : 'ul';
        return '<' + tag + '>' + items.map(function (i) { return '<li>' + formatInline(i) + '</li>'; }).join('') + '</' + tag + '>';
      }
      // 'paragraph' and any unrecognized type fall back to a plain paragraph.
      return b.text ? '<p>' + formatInline(b.text) + '</p>' : '';
    }).join('');
  }

  function cardHTML(post) {
    return (
      '<div class="post-card">' +
        '<a class="card-link" href="' + postHref(post) + '">' +
          '<div class="thumb">' + escapeHTML(post.title.split(' ').slice(0, 3).join(' ')) + '</div>' +
          '<div class="body">' +
            '<span class="cat">' + escapeHTML(post.category || 'Guide') + '</span>' +
            '<h3>' + escapeHTML(post.title) + '</h3>' +
            '<p>' + escapeHTML(post.excerpt || '') + '</p>' +
          '</div>' +
        '</a>' +
      '</div>'
    );
  }

  window.SnugBlog = {
    fetchPosts: fetchPosts,
    sortByDateDesc: sortByDateDesc,
    postHref: postHref,
    cardHTML: cardHTML,
    escapeHTML: escapeHTML,
    normalizeBody: normalizeBody,
    renderBodyHTML: renderBodyHTML
  };
})();
