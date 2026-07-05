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
    escapeHTML: escapeHTML
  };
})();
