/* dashboard.js — everything the owner dashboard does.
   This is a static site with no server, so nothing here saves itself:
   every editor below works on an in-memory copy and ends with a
   "Download updated ___.json" button. The owner downloads the file
   and commits/re-uploads it to actually publish the change. */
(function () {
  var state = {
    config: null,
    products: [],
    posts: [],
    editingProductId: null,   // null = add mode
    editingPostSlug: null
  };

  // ---------- Gate ----------
  var gate = document.getElementById('gate');
  var dashRoot = document.getElementById('dash-root');
  var gateEmail = document.getElementById('gate-email');
  var gateError = document.getElementById('gate-error');

  function tryUnlock(email) {
    var expected = (window.OWNER_EMAIL || '').trim().toLowerCase();
    if (email.trim().toLowerCase() === expected && expected) {
      sessionStorage.setItem('snug_dash_ok', '1');
      gate.style.display = 'none';
      dashRoot.style.display = 'block';
      boot();
    } else {
      gateError.innerHTML = '<div class="banner error">That email doesn\'t match the owner email set in dashboard.html.</div>';
    }
  }

  document.getElementById('gate-submit').addEventListener('click', function () {
    tryUnlock(gateEmail.value || '');
  });
  gateEmail.addEventListener('keydown', function (e) {
    if (e.key === 'Enter') tryUnlock(gateEmail.value || '');
  });
  if (sessionStorage.getItem('snug_dash_ok') === '1') {
    gate.style.display = 'none';
    dashRoot.style.display = 'block';
    boot();
  }

  // ---------- Tabs ----------
  document.querySelectorAll('.dash-tab').forEach(function (tab) {
    tab.addEventListener('click', function () {
      document.querySelectorAll('.dash-tab').forEach(function (t) { t.classList.remove('active'); });
      document.querySelectorAll('.dash-panel').forEach(function (p) { p.classList.remove('active'); });
      tab.classList.add('active');
      document.getElementById('panel-' + tab.getAttribute('data-tab')).classList.add('active');
    });
  });

  // ---------- Shared helpers ----------
  function downloadJSON(filename, data) {
    var blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  function slugify(str) {
    return str.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
  }

  function publishBanner(filename) {
    return '<div class="banner">This page can\'t save files on its own. Click "Download ' + filename +
      '" below, then replace <code>data/' + filename + '</code> in your project and re-deploy to publish.</div>';
  }

  // ---------- Boot: fetch everything once unlocked ----------
  function boot() {
    Promise.all([
      fetch('data/site-config.json').then(function (r) { return r.json(); }),
      SnugStore.fetchProducts(),
      fetch('data/blog-posts.json').then(function (r) { return r.json(); })
    ]).then(function (results) {
      state.config = results[0];
      state.products = results[1];
      state.posts = results[2];
      renderSettings();
      renderItems();
      renderPosts();
      renderReviews();
      renderInsights();
    }).catch(function (err) {
      document.getElementById('panel-settings').innerHTML =
        '<div class="banner error">Couldn\'t load site data: ' + err.message + '</div>';
    });
  }

  // ==================================================================
  // SITE SETTINGS
  // ==================================================================
  function renderSettings() {
    var el = document.getElementById('panel-settings');
    el.innerHTML =
      publishBanner('site-config.json') +
      '<div class="dash-card">' +
        '<div class="field"><label for="cfg-name">Site name</label><input id="cfg-name" value="' + SnugStore.escapeHTML(state.config.siteName) + '"></div>' +
        '<div class="field"><label for="cfg-tagline">Tagline</label><input id="cfg-tagline" value="' + SnugStore.escapeHTML(state.config.tagline) + '"></div>' +
        '<div class="field"><label for="cfg-logo">Logo text</label><input id="cfg-logo" value="' + SnugStore.escapeHTML(state.config.logoText) + '"></div>' +
        '<button class="btn" id="cfg-download">Download updated site-config.json</button>' +
      '</div>' +
      '<div class="dash-card">' +
        '<div class="eyebrow" style="margin-bottom:10px;">Live preview</div>' +
        '<div class="logo" id="cfg-preview-logo" style="font-size:20px;"></div>' +
        '<div style="color:var(--ink-soft); font-size:14px; margin-top:4px;" id="cfg-preview-tagline"></div>' +
      '</div>';

    function preview() {
      document.getElementById('cfg-preview-logo').textContent = document.getElementById('cfg-logo').value || 'SnugNest';
      document.getElementById('cfg-preview-tagline').textContent = document.getElementById('cfg-tagline').value || '';
    }
    ['cfg-name', 'cfg-tagline', 'cfg-logo'].forEach(function (id) {
      document.getElementById(id).addEventListener('input', preview);
    });
    preview();

    document.getElementById('cfg-download').addEventListener('click', function () {
      var updated = {
        siteName: document.getElementById('cfg-name').value.trim() || 'SnugNest',
        tagline: document.getElementById('cfg-tagline').value.trim(),
        logoText: document.getElementById('cfg-logo').value.trim() || 'SnugNest'
      };
      state.config = updated;
      downloadJSON('site-config.json', updated);
    });
  }

  // ==================================================================
  // STORE ITEMS
  // ==================================================================
  function renderItems() {
    var el = document.getElementById('panel-items');
    el.innerHTML =
      publishBanner('products.json') +
      '<div class="dash-row" style="margin-bottom:16px;">' +
        '<h3 style="margin:0;">Items (' + state.products.length + ')</h3>' +
        '<button class="btn" id="item-add-btn">+ Add item</button>' +
      '</div>' +
      '<div class="dash-list" id="item-list"></div>' +
      '<div id="item-form-wrap"></div>' +
      '<button class="btn-outline" id="item-download" style="margin-top:16px;">Download updated products.json</button>';

    renderItemList();

    document.getElementById('item-add-btn').addEventListener('click', function () {
      state.editingProductId = null;
      renderItemForm();
    });
    document.getElementById('item-download').addEventListener('click', function () {
      downloadJSON('products.json', state.products);
    });
  }

  function renderItemList() {
    var listEl = document.getElementById('item-list');
    if (!state.products.length) {
      listEl.innerHTML = '<div class="empty-state">No items yet. Add one above.</div>';
      return;
    }
    listEl.innerHTML = state.products.map(function (p) {
      return (
        '<div class="dash-card dash-row">' +
          '<div class="dash-row-info">' +
            '<strong>' + SnugStore.escapeHTML(p.name) + '</strong><br>' +
            '<span class="price" style="font-size:14px;">' + SnugStore.formatPrice(p.price) + '</span> · ' +
            SnugStore.stockBadgeHTML(p.stock) +
          '</div>' +
          '<div class="dash-row-actions">' +
            '<button class="icon-btn" data-edit="' + SnugStore.escapeHTML(p.id) + '">Edit</button>' +
            '<button class="icon-btn danger" data-delete="' + SnugStore.escapeHTML(p.id) + '">Delete</button>' +
          '</div>' +
        '</div>'
      );
    }).join('');

    listEl.querySelectorAll('[data-edit]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        state.editingProductId = btn.getAttribute('data-edit');
        renderItemForm();
      });
    });
    listEl.querySelectorAll('[data-delete]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var id = btn.getAttribute('data-delete');
        var card = btn.closest('.dash-card');
        card.innerHTML = '<div class="dash-row-info">Delete this item for good?</div>' +
          '<div class="dash-row-actions">' +
            '<button class="icon-btn danger" id="confirm-yes">Yes, delete</button>' +
            '<button class="icon-btn" id="confirm-no">Cancel</button>' +
          '</div>';
        document.getElementById('confirm-yes').addEventListener('click', function () {
          state.products = state.products.filter(function (p) { return p.id !== id; });
          renderItemList();
          document.querySelector('#panel-items h3').textContent = 'Items (' + state.products.length + ')';
        });
        document.getElementById('confirm-no').addEventListener('click', renderItemList);
      });
    });
  }

  function renderItemForm() {
    var wrap = document.getElementById('item-form-wrap');
    var editing = state.editingProductId ? state.products.find(function (p) { return p.id === state.editingProductId; }) : null;
    var p = editing || { id: '', name: '', price: '', category: '', stock: 'in-stock', description: '', buyUrl: '', images: [] };

    wrap.innerHTML =
      '<div class="dash-card">' +
        '<h4 style="margin-bottom:14px;">' + (editing ? 'Edit item' : 'New item') + '</h4>' +
        '<div id="item-form-error"></div>' +
        '<div class="field"><label>Name</label><input id="f-name" value="' + SnugStore.escapeHTML(p.name) + '"></div>' +
        '<div class="field"><label>Price (₹)</label><input id="f-price" type="number" min="0" value="' + SnugStore.escapeHTML(p.price) + '"></div>' +
        '<div class="field"><label>Category</label><input id="f-category" value="' + SnugStore.escapeHTML(p.category) + '"></div>' +
        '<div class="field"><label>Stock status</label>' +
          '<select id="f-stock">' +
            ['in-stock', 'low-stock', 'out-of-stock'].map(function (s) {
              return '<option value="' + s + '"' + (p.stock === s ? ' selected' : '') + '>' + SnugStore.STOCK_LABELS[s] + '</option>';
            }).join('') +
          '</select>' +
        '</div>' +
        '<div class="field"><label>Description</label><textarea id="f-desc">' + SnugStore.escapeHTML(p.description) + '</textarea></div>' +
        '<div class="field"><label>Buy link (Amazon, payment link, WhatsApp order chat — wherever "Buy now" should go)</label><input id="f-buy" value="' + SnugStore.escapeHTML(p.buyUrl) + '"></div>' +
        '<div class="field"><label>Image URL (optional)</label><input id="f-image" value="' + SnugStore.escapeHTML((p.images && p.images[0]) || '') + '"></div>' +
        '<button class="btn" id="f-save">Save item</button> ' +
        '<button class="btn-outline" id="f-cancel">Cancel</button>' +
      '</div>';

    document.getElementById('f-cancel').addEventListener('click', function () { wrap.innerHTML = ''; });
    document.getElementById('f-save').addEventListener('click', function () {
      var name = document.getElementById('f-name').value.trim();
      var price = Number(document.getElementById('f-price').value);
      var errEl = document.getElementById('item-form-error');

      if (!name || !price || price <= 0) {
        errEl.innerHTML = '<div class="banner error">Add a name and a price greater than 0.</div>';
        return;
      }

      var image = document.getElementById('f-image').value.trim();
      var updated = {
        id: editing ? editing.id : (slugify(name) + '-' + Math.random().toString(36).slice(2, 6)),
        name: name,
        price: price,
        category: document.getElementById('f-category').value.trim(),
        stock: document.getElementById('f-stock').value,
        description: document.getElementById('f-desc').value.trim(),
        buyUrl: document.getElementById('f-buy').value.trim(),
        images: image ? [image] : []
      };

      if (editing) {
        state.products = state.products.map(function (item) { return item.id === editing.id ? updated : item; });
      } else {
        state.products.push(updated);
      }
      wrap.innerHTML = '';
      renderItemList();
      document.querySelector('#panel-items h3').textContent = 'Items (' + state.products.length + ')';
    });
  }

  // ==================================================================
  // BLOG POSTS
  // ==================================================================
  function renderPosts() {
    var el = document.getElementById('panel-posts');
    el.innerHTML =
      publishBanner('blog-posts.json') +
      '<div class="banner">Posts marked "Static file" are the site\'s original 3 guides — they\'re real HTML pages, so edit them directly in <code>posts/</code> rather than here. Anything added below is JSON-driven and fully editable.</div>' +
      '<div class="dash-row" style="margin-bottom:16px;">' +
        '<h3 style="margin:0;">Posts (' + state.posts.length + ')</h3>' +
        '<button class="btn" id="post-add-btn">+ New post</button>' +
      '</div>' +
      '<div class="dash-list" id="post-list"></div>' +
      '<div id="post-form-wrap"></div>' +
      '<button class="btn-outline" id="post-download" style="margin-top:16px;">Download updated blog-posts.json</button>';

    renderPostList();

    document.getElementById('post-add-btn').addEventListener('click', function () {
      state.editingPostSlug = null;
      renderPostForm();
    });
    document.getElementById('post-download').addEventListener('click', function () {
      downloadJSON('blog-posts.json', state.posts);
    });
  }

  function renderPostList() {
    var listEl = document.getElementById('post-list');
    if (!state.posts.length) {
      listEl.innerHTML = '<div class="empty-state">No posts yet.</div>';
      return;
    }
    listEl.innerHTML = state.posts.map(function (post) {
      var actions = post.external
        ? '<span style="font-size:12px; color:var(--ink-soft); font-family:\'JetBrains Mono\',monospace;">Static file</span>'
        : '<button class="icon-btn" data-edit-post="' + SnugStore.escapeHTML(post.slug) + '">Edit</button>' +
          '<button class="icon-btn danger" data-delete-post="' + SnugStore.escapeHTML(post.slug) + '">Delete</button>';
      return (
        '<div class="dash-card dash-row">' +
          '<div class="dash-row-info">' +
            '<strong>' + SnugStore.escapeHTML(post.title) + '</strong><br>' +
            '<span style="font-size:13px; color:var(--ink-soft);">' + SnugStore.escapeHTML(post.category || '') + ' · ' + SnugStore.escapeHTML(post.date || '') + '</span>' +
          '</div>' +
          '<div class="dash-row-actions">' + actions + '</div>' +
        '</div>'
      );
    }).join('');

    listEl.querySelectorAll('[data-edit-post]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        state.editingPostSlug = btn.getAttribute('data-edit-post');
        renderPostForm();
      });
    });
    listEl.querySelectorAll('[data-delete-post]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var slug = btn.getAttribute('data-delete-post');
        var card = btn.closest('.dash-card');
        card.innerHTML = '<div class="dash-row-info">Delete this post for good?</div>' +
          '<div class="dash-row-actions">' +
            '<button class="icon-btn danger" id="pconfirm-yes">Yes, delete</button>' +
            '<button class="icon-btn" id="pconfirm-no">Cancel</button>' +
          '</div>';
        document.getElementById('pconfirm-yes').addEventListener('click', function () {
          state.posts = state.posts.filter(function (p) { return p.slug !== slug; });
          renderPostList();
          document.querySelector('#panel-posts h3').textContent = 'Posts (' + state.posts.length + ')';
        });
        document.getElementById('pconfirm-no').addEventListener('click', renderPostList);
      });
    });
  }

  // ---------- Blog post body: block editor helpers ----------
  var BLOCK_LABELS = { paragraph: 'Paragraph', heading: 'Subheading', image: 'Image', quote: 'Quote', list: 'List' };

  function newBlock(type) {
    if (type === 'image') return { type: 'image', src: '', alt: '', caption: '', link: '' };
    if (type === 'list') return { type: 'list', style: 'bullet', items: [''] };
    if (type === 'heading') return { type: 'heading', text: '' };
    if (type === 'quote') return { type: 'quote', text: '' };
    return { type: 'paragraph', text: '' };
  }

  function renderPostForm() {
    var wrap = document.getElementById('post-form-wrap');
    var editing = state.editingPostSlug ? state.posts.find(function (p) { return p.slug === state.editingPostSlug; }) : null;
    var post = editing || { title: '', category: '', excerpt: '', date: new Date().toISOString().slice(0, 10), body: [] };

    // Deep-clone + normalize (upgrades legacy plain-paragraph posts to blocks)
    // so editing never touches state.posts until Save is actually clicked.
    var blocks = SnugBlog.normalizeBody(JSON.parse(JSON.stringify(post.body || [])));
    if (!editing && !blocks.length) blocks.push(newBlock('paragraph'));
    var showPreview = false;

    wrap.innerHTML =
      '<div class="dash-card">' +
        '<h4 style="margin-bottom:14px;">' + (editing ? 'Edit post' : 'New post') + '</h4>' +
        '<div id="post-form-error"></div>' +
        '<div class="field"><label>Title</label><input id="pf-title" value="' + SnugStore.escapeHTML(post.title) + '"></div>' +
        '<div class="field"><label>Category</label><input id="pf-category" value="' + SnugStore.escapeHTML(post.category) + '"></div>' +
        '<div class="field"><label>Date</label><input id="pf-date" type="date" value="' + SnugStore.escapeHTML(post.date) + '"></div>' +
        '<div class="field"><label>Excerpt (shown on the guides list)</label><input id="pf-excerpt" value="' + SnugStore.escapeHTML(post.excerpt) + '"></div>' +
        '<label style="display:block; font-size:13px; font-weight:600; margin-bottom:8px;">Body</label>' +
        '<div class="block-hint">Build the post from blocks. Paragraphs, quotes, captions and list items support <code>**bold**</code>, <code>*italic*</code>, and <code>[link text](https://...)</code>.</div>' +
        '<div class="block-list" id="pf-blocks"></div>' +
        '<div class="block-toolbar">' +
          '<button type="button" class="btn-outline" data-add="paragraph">+ Paragraph</button>' +
          '<button type="button" class="btn-outline" data-add="heading">+ Subheading</button>' +
          '<button type="button" class="btn-outline" data-add="image">+ Image</button>' +
          '<button type="button" class="btn-outline" data-add="quote">+ Quote</button>' +
          '<button type="button" class="btn-outline" data-add="list">+ List</button>' +
        '</div>' +
        '<button type="button" class="btn-outline" id="pf-preview-toggle" style="margin-bottom:14px;">Show preview</button>' +
        '<div id="pf-preview-wrap"></div>' +
        '<button class="btn" id="pf-save">Save post</button> ' +
        '<button class="btn-outline" id="pf-cancel">Cancel</button>' +
      '</div>';

    function blockCardHTML(b, i) {
      var controls =
        '<div class="block-controls">' +
          '<button type="button" class="icon-btn" data-move-up="' + i + '"' + (i === 0 ? ' disabled' : '') + ' aria-label="Move block up">↑</button>' +
          '<button type="button" class="icon-btn" data-move-down="' + i + '"' + (i === blocks.length - 1 ? ' disabled' : '') + ' aria-label="Move block down">↓</button>' +
          '<button type="button" class="icon-btn danger" data-remove-block="' + i + '" aria-label="Remove block">Remove</button>' +
        '</div>';
      var head = '<div class="block-card-head"><span class="block-badge">' + BLOCK_LABELS[b.type] + '</span>' + controls + '</div>';
      var body = '';

      if (b.type === 'heading') {
        body = '<div class="field"><input id="pf-b' + i + '-text" placeholder="Subheading text" value="' + SnugStore.escapeHTML(b.text || '') + '"></div>';
      } else if (b.type === 'quote') {
        body = '<div class="field"><textarea id="pf-b' + i + '-text" placeholder="Quote or callout text…">' + SnugStore.escapeHTML(b.text || '') + '</textarea></div>';
      } else if (b.type === 'image') {
        body =
          '<div class="field"><label>Image URL</label><input id="pf-b' + i + '-src" placeholder="https://…" value="' + SnugStore.escapeHTML(b.src || '') + '"></div>' +
          '<div class="field"><label>Alt text (accessibility &amp; SEO)</label><input id="pf-b' + i + '-alt" placeholder="Describe the image" value="' + SnugStore.escapeHTML(b.alt || '') + '"></div>' +
          '<div class="field"><label>Caption (optional)</label><input id="pf-b' + i + '-caption" value="' + SnugStore.escapeHTML(b.caption || '') + '"></div>' +
          '<div class="field"><label>Hyperlink (optional — makes the image clickable, e.g. your Amazon affiliate link)</label><input id="pf-b' + i + '-link" placeholder="https://amzn.to/…" value="' + SnugStore.escapeHTML(b.link || '') + '"></div>' +
          '<img id="pf-b' + i + '-thumb" src="' + SnugStore.escapeHTML(b.src || '') + '" alt="" style="max-height:140px; margin-top:6px; border-radius:6px;' + (b.src ? '' : ' display:none;') + '">';
      } else if (b.type === 'list') {
        body =
          '<div class="field"><label>Style</label><select id="pf-b' + i + '-style">' +
            '<option value="bullet"' + (b.style !== 'number' ? ' selected' : '') + '>Bulleted</option>' +
            '<option value="number"' + (b.style === 'number' ? ' selected' : '') + '>Numbered</option>' +
          '</select></div>' +
          '<div class="field"><label>Items (one per line)</label><textarea id="pf-b' + i + '-items" placeholder="First item&#10;Second item">' + SnugStore.escapeHTML((b.items || []).join('\n')) + '</textarea></div>';
      } else {
        body = '<div class="field"><textarea id="pf-b' + i + '-text" placeholder="Write a paragraph…">' + SnugStore.escapeHTML(b.text || '') + '</textarea></div>';
      }

      return '<div class="dash-card block-card">' + head + body + '</div>';
    }

    function syncBlocksFromDOM() {
      blocks.forEach(function (b, i) {
        if (b.type === 'image') {
          var src = document.getElementById('pf-b' + i + '-src');
          var alt = document.getElementById('pf-b' + i + '-alt');
          var cap = document.getElementById('pf-b' + i + '-caption');
          var link = document.getElementById('pf-b' + i + '-link');
          if (src) b.src = src.value;
          if (alt) b.alt = alt.value;
          if (cap) b.caption = cap.value;
          if (link) b.link = link.value;
        } else if (b.type === 'list') {
          var style = document.getElementById('pf-b' + i + '-style');
          var items = document.getElementById('pf-b' + i + '-items');
          if (style) b.style = style.value;
          if (items) b.items = items.value.split('\n');
        } else {
          var text = document.getElementById('pf-b' + i + '-text');
          if (text) b.text = text.value;
        }
      });
    }

    function renderPreviewWrap() {
      var previewWrap = document.getElementById('pf-preview-wrap');
      var toggleBtn = document.getElementById('pf-preview-toggle');
      toggleBtn.textContent = showPreview ? 'Hide preview' : 'Show preview';
      if (!showPreview) { previewWrap.innerHTML = ''; return; }
      var title = document.getElementById('pf-title').value.trim() || 'Untitled guide';
      var category = document.getElementById('pf-category').value.trim();
      var date = document.getElementById('pf-date').value;
      var excerpt = document.getElementById('pf-excerpt').value.trim();
      previewWrap.innerHTML =
        '<div class="post-preview">' +
          '<div class="eyebrow">' + SnugStore.escapeHTML((category || 'GUIDE').toUpperCase()) + ' · ' + SnugStore.escapeHTML(date || '') + '</div>' +
          '<h1>' + SnugStore.escapeHTML(title) + '</h1>' +
          (excerpt ? '<p style="color:var(--ink-soft);">' + SnugStore.escapeHTML(excerpt) + '</p>' : '') +
          SnugBlog.renderBodyHTML(blocks) +
        '</div>';
    }

    function renderBlockList() {
      var listEl = document.getElementById('pf-blocks');
      if (!blocks.length) {
        listEl.innerHTML = '<div class="empty-state">No blocks yet — add a paragraph or image below to get started.</div>';
      } else {
        listEl.innerHTML = blocks.map(blockCardHTML).join('');
      }

      listEl.querySelectorAll('[data-move-up]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          syncBlocksFromDOM();
          var i = Number(btn.getAttribute('data-move-up'));
          if (i > 0) { var tmp = blocks[i - 1]; blocks[i - 1] = blocks[i]; blocks[i] = tmp; }
          renderBlockList();
          renderPreviewWrap();
        });
      });
      listEl.querySelectorAll('[data-move-down]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          syncBlocksFromDOM();
          var i = Number(btn.getAttribute('data-move-down'));
          if (i < blocks.length - 1) { var tmp = blocks[i + 1]; blocks[i + 1] = blocks[i]; blocks[i] = tmp; }
          renderBlockList();
          renderPreviewWrap();
        });
      });
      listEl.querySelectorAll('[data-remove-block]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          syncBlocksFromDOM();
          var i = Number(btn.getAttribute('data-remove-block'));
          blocks.splice(i, 1);
          renderBlockList();
          renderPreviewWrap();
        });
      });
      listEl.querySelectorAll('textarea, input, select').forEach(function (inp) {
        inp.addEventListener('input', function () {
          syncBlocksFromDOM();
          renderPreviewWrap();
        });
      });
      // Live thumbnail for the image-URL field, without re-rendering the card (keeps cursor focus).
      blocks.forEach(function (b, i) {
        if (b.type !== 'image') return;
        var srcInput = document.getElementById('pf-b' + i + '-src');
        var thumb = document.getElementById('pf-b' + i + '-thumb');
        if (srcInput && thumb) {
          srcInput.addEventListener('input', function () {
            var v = srcInput.value.trim();
            thumb.src = v;
            thumb.style.display = v ? '' : 'none';
          });
        }
      });
    }

    renderBlockList();

    wrap.querySelectorAll('[data-add]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        syncBlocksFromDOM();
        blocks.push(newBlock(btn.getAttribute('data-add')));
        renderBlockList();
        renderPreviewWrap();
      });
    });

    document.getElementById('pf-preview-toggle').addEventListener('click', function () {
      showPreview = !showPreview;
      renderPreviewWrap();
    });
    document.getElementById('pf-title').addEventListener('input', renderPreviewWrap);
    document.getElementById('pf-category').addEventListener('input', renderPreviewWrap);
    document.getElementById('pf-date').addEventListener('input', renderPreviewWrap);
    document.getElementById('pf-excerpt').addEventListener('input', renderPreviewWrap);

    document.getElementById('pf-cancel').addEventListener('click', function () { wrap.innerHTML = ''; });
    document.getElementById('pf-save').addEventListener('click', function () {
      syncBlocksFromDOM();
      var title = document.getElementById('pf-title').value.trim();
      var errEl = document.getElementById('post-form-error');

      var cleanBlocks = blocks.map(function (b) {
        if (b.type === 'image') {
          return { type: 'image', src: (b.src || '').trim(), alt: (b.alt || '').trim(), caption: (b.caption || '').trim(), link: (b.link || '').trim() };
        }
        if (b.type === 'list') {
          return { type: 'list', style: b.style === 'number' ? 'number' : 'bullet', items: (b.items || []).map(function (s) { return s.trim(); }).filter(Boolean) };
        }
        return { type: b.type, text: (b.text || '').trim() };
      }).filter(function (b) {
        if (b.type === 'image') return !!b.src;
        if (b.type === 'list') return b.items.length > 0;
        return !!b.text;
      });

      if (!title || !cleanBlocks.length) {
        errEl.innerHTML = '<div class="banner error">Add a title and at least one block of body content before saving.</div>';
        return;
      }

      var updated = {
        slug: editing ? editing.slug : slugify(title) + '-' + Math.random().toString(36).slice(2, 6),
        title: title,
        category: document.getElementById('pf-category').value.trim(),
        excerpt: document.getElementById('pf-excerpt').value.trim(),
        date: document.getElementById('pf-date').value || new Date().toISOString().slice(0, 10),
        external: false,
        body: cleanBlocks
      };

      if (editing) {
        state.posts = state.posts.map(function (item) { return item.slug === editing.slug ? updated : item; });
      } else {
        state.posts.push(updated);
      }
      wrap.innerHTML = '';
      renderPostList();
      document.querySelector('#panel-posts h3').textContent = 'Posts (' + state.posts.length + ')';
    });
  }

  // ==================================================================
  // REVIEWS (moderation)
  // ==================================================================
  function renderReviews() {
    var el = document.getElementById('panel-reviews');
    var ids = SnugStore.allReviewedProductIds();

    if (!ids.length) {
      el.innerHTML = '<div class="empty-state">No reviews yet. Reviews submitted on this device will show up here.</div>';
      return;
    }

    el.innerHTML = '<div class="banner">These are only the reviews stored in this browser (demo/local-only mode) — not every review from every visitor.</div>' +
      ids.map(function (id) {
        var product = state.products.find(function (p) { return p.id === id; });
        var reviews = SnugStore.getReviews(id);
        var name = product ? product.name : id;
        return (
          '<div class="dash-card">' +
            '<strong>' + SnugStore.escapeHTML(name) + '</strong> (' + reviews.length + ')' +
            '<div class="dash-list" style="margin-top:10px;" data-review-group="' + SnugStore.escapeHTML(id) + '">' +
              reviews.map(function (r, i) {
                return (
                  '<div class="dash-row">' +
                    '<div class="dash-row-info">' + SnugStore.renderStars(r.rating) + ' <strong>' + SnugStore.escapeHTML(r.name) + '</strong>: ' + SnugStore.escapeHTML(r.comment) + '</div>' +
                    '<div class="dash-row-actions"><button class="icon-btn danger" data-del-review="' + i + '" data-product="' + SnugStore.escapeHTML(id) + '">Delete</button></div>' +
                  '</div>'
                );
              }).join('') +
            '</div>' +
          '</div>'
        );
      }).join('');

    el.querySelectorAll('[data-del-review]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        SnugStore.deleteReview(btn.getAttribute('data-product'), Number(btn.getAttribute('data-del-review')));
        renderReviews();
      });
    });
  }

  // ==================================================================
  // INSIGHTS & SALES
  // ==================================================================
  var SALES_KEY = 'snug_sales_log';
  function getSales() {
    try { return JSON.parse(localStorage.getItem(SALES_KEY) || '[]'); } catch (e) { return []; }
  }
  function saveSales(sales) { localStorage.setItem(SALES_KEY, JSON.stringify(sales)); }

  function renderInsights() {
    var el = document.getElementById('panel-insights');
    var sales = getSales();
    var total = sales.reduce(function (s, sale) { return s + (Number(sale.price) || 0); }, 0);

    el.innerHTML =
      '<div class="dash-grid-2" style="margin-bottom:20px;">' +
        '<div class="tile">' +
          '<h4>Traffic</h4>' +
          '<p style="font-size:14px; color:var(--ink-soft); margin-bottom:10px;">Add a GA4 measurement ID to every page, then check visitor counts in the GA4 report.</p>' +
          '<a class="btn-outline" href="https://analytics.google.com" target="_blank" rel="noopener">Open GA4 report ↗</a>' +
        '</div>' +
        '<div class="tile">' +
          '<h4>Ad revenue</h4>' +
          '<p style="font-size:14px; color:var(--ink-soft); margin-bottom:10px;">The AdSense tag is already stubbed out in index.html — add your publisher ID once approved.</p>' +
          '<a class="btn-outline" href="https://www.google.com/adsense/" target="_blank" rel="noopener">Open AdSense dashboard ↗</a>' +
        '</div>' +
      '</div>' +
      '<div class="banner">There\'s no checkout on this site yet, so sales can\'t be tracked automatically. Log them by hand below for your own records — a real payment processor (e.g. Razorpay) would be its own, larger project.</div>' +
      '<div class="dash-card">' +
        '<h4 style="margin-bottom:14px;">Log a sale</h4>' +
        '<div class="field"><label>Item</label><select id="sale-item">' +
          state.products.map(function (p) { return '<option value="' + SnugStore.escapeHTML(p.name) + '" data-price="' + p.price + '">' + SnugStore.escapeHTML(p.name) + '</option>'; }).join('') +
        '</select></div>' +
        '<div class="field"><label>Price (₹)</label><input id="sale-price" type="number" min="0"></div>' +
        '<div class="field"><label>Date</label><input id="sale-date" type="date" value="' + new Date().toISOString().slice(0, 10) + '"></div>' +
        '<button class="btn" id="sale-log-btn">Log sale</button>' +
      '</div>' +
      '<div class="tile" style="margin:16px 0;"><h4>Total logged</h4><div class="big">' + SnugStore.formatPrice(total) + '</div></div>' +
      '<div class="dash-list" id="sales-list"></div>';

    var itemSelect = document.getElementById('sale-item');
    var priceInput = document.getElementById('sale-price');
    function syncPrice() {
      var opt = itemSelect.selectedOptions[0];
      if (opt) priceInput.value = opt.getAttribute('data-price') || '';
    }
    itemSelect.addEventListener('change', syncPrice);
    syncPrice();

    renderSalesList();

    document.getElementById('sale-log-btn').addEventListener('click', function () {
      var item = itemSelect.value;
      var price = Number(priceInput.value);
      if (!item || !price) return;
      var sales2 = getSales();
      sales2.unshift({ item: item, price: price, date: document.getElementById('sale-date').value });
      saveSales(sales2);
      renderInsights();
    });
  }

  function renderSalesList() {
    var listEl = document.getElementById('sales-list');
    var sales = getSales();
    if (!sales.length) {
      listEl.innerHTML = '<div class="empty-state">No sales logged yet.</div>';
      return;
    }
    listEl.innerHTML = sales.map(function (s, i) {
      return (
        '<div class="dash-row">' +
          '<div class="dash-row-info">' + SnugStore.escapeHTML(s.item) + ' — <span class="price">' + SnugStore.formatPrice(s.price) + '</span> <span style="color:var(--ink-soft); font-size:13px;">(' + SnugStore.escapeHTML(s.date) + ')</span></div>' +
          '<div class="dash-row-actions"><button class="icon-btn danger" data-del-sale="' + i + '">Delete</button></div>' +
        '</div>'
      );
    }).join('');
    listEl.querySelectorAll('[data-del-sale]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var sales2 = getSales();
        sales2.splice(Number(btn.getAttribute('data-del-sale')), 1);
        saveSales(sales2);
        renderSalesList();
      });
    });
  }
})();
