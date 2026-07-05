/* store.js — shared helpers for the product catalog and reviews.
   Reviews are demo/local-only: they live in this browser's localStorage,
   not on a server, so only the person who submits them sees them. */
(function () {
  var BASE = window.SITE_BASE || '';
  var REVIEW_PREFIX = 'snug_reviews_';

  function fetchProducts() {
    return fetch(BASE + 'data/products.json').then(function (r) {
      if (!r.ok) throw new Error('products.json not found');
      return r.json();
    });
  }

  function formatPrice(n) {
    var num = Number(n) || 0;
    return '₹' + num.toLocaleString('en-IN');
  }

  var STOCK_LABELS = {
    'in-stock': 'In stock',
    'low-stock': 'Low stock',
    'out-of-stock': 'Out of stock'
  };

  function stockBadgeHTML(stock) {
    var key = STOCK_LABELS[stock] ? stock : 'in-stock';
    return '<span class="stock-badge ' + key + '">' + STOCK_LABELS[key] + '</span>';
  }

  function escapeHTML(str) {
    var div = document.createElement('div');
    div.textContent = String(str == null ? '' : str);
    return div.innerHTML;
  }

  function renderStars(rating) {
    var r = Math.round(Number(rating) || 0);
    var html = '<span class="stars" aria-label="' + r + ' out of 5 stars">';
    for (var i = 1; i <= 5; i++) {
      html += i <= r ? '★' : '<span class="dim">★</span>';
    }
    html += '</span>';
    return html;
  }

  function thumbHTML(product) {
    if (product.images && product.images.length && product.images[0]) {
      return '<img src="' + escapeHTML(product.images[0]) + '" alt="' + escapeHTML(product.name) + '">';
    }
    return escapeHTML(product.name);
  }

  // ---- Reviews (localStorage demo store) ----
  function getReviews(productId) {
    try {
      var raw = localStorage.getItem(REVIEW_PREFIX + productId);
      return raw ? JSON.parse(raw) : [];
    } catch (e) {
      return [];
    }
  }

  function saveReviews(productId, reviews) {
    localStorage.setItem(REVIEW_PREFIX + productId, JSON.stringify(reviews));
  }

  function addReview(productId, review) {
    var reviews = getReviews(productId);
    reviews.unshift(review);
    saveReviews(productId, reviews);
    return reviews;
  }

  function deleteReview(productId, index) {
    var reviews = getReviews(productId);
    reviews.splice(index, 1);
    saveReviews(productId, reviews);
    return reviews;
  }

  function averageRating(reviews) {
    if (!reviews.length) return 0;
    var sum = reviews.reduce(function (s, r) { return s + (Number(r.rating) || 0); }, 0);
    return sum / reviews.length;
  }

  // List every product id that has at least one locally-stored review
  // (used by the dashboard's moderation tab).
  function allReviewedProductIds() {
    var ids = [];
    for (var i = 0; i < localStorage.length; i++) {
      var key = localStorage.key(i);
      if (key && key.indexOf(REVIEW_PREFIX) === 0) {
        ids.push(key.slice(REVIEW_PREFIX.length));
      }
    }
    return ids;
  }

  window.SnugStore = {
    fetchProducts: fetchProducts,
    formatPrice: formatPrice,
    stockBadgeHTML: stockBadgeHTML,
    renderStars: renderStars,
    thumbHTML: thumbHTML,
    escapeHTML: escapeHTML,
    getReviews: getReviews,
    saveReviews: saveReviews,
    addReview: addReview,
    deleteReview: deleteReview,
    averageRating: averageRating,
    allReviewedProductIds: allReviewedProductIds,
    STOCK_LABELS: STOCK_LABELS
  };
})();
