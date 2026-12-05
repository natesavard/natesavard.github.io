/* Shared merchandise feed: updates established product cards only. */
(() => {
  'use strict';
  const clean = value => String(value || '').replace(/&quot;/g, '"').replace(/[’‘]/g, "'").replace(/[—–]/g, '-').replace(/\s+/g, ' ').trim().toLowerCase();
  const valid = value => typeof value === 'string' && /^\/(?!\/)[^<>"']+$/.test(value) ? value : '';
  const price = value => Number.isFinite(Number(value)) ? '$' + Number(value).toFixed(2) : String(value || '');
  const nameOf = card => card.dataset.product || card.dataset.houseProduct || card.dataset.name || card.querySelector('.nsd-name, .card__name, h2, h3, strong')?.textContent || '';
  function text(card, selector, value) { const node = card.querySelector(selector); if (node && value) node.textContent = value; }
  function apply(card, product) {
    if (card.dataset.nsMerchSynced === product.id) return;
    card.dataset.nsMerchSynced = product.id;
    card.hidden = product.visible === false;
    if (product.visible === false) return;
    const image = valid(product.image);
    if (image) {
      const images = card.querySelectorAll('img');
      if (images[0]) { images[0].src = image; images[0].removeAttribute('srcset'); }
      if (images[1] && valid(product.alt)) { images[1].src = product.alt; images[1].removeAttribute('srcset'); }
      if ('shirtViewer' in card.dataset) card.dataset.shirtViewer = image;
      if ('houseImage' in card.dataset) card.dataset.houseImage = image.slice(1);
    }
    if (product.description) { if ('description' in card.dataset) card.dataset.description = product.description; if ('houseDescription' in card.dataset) card.dataset.houseDescription = product.description; text(card, '.product-description, .card__type, p', product.description); }
    const amount = price(product.price);
    if (amount) { if ('price' in card.dataset) card.dataset.price = amount; if ('housePrice' in card.dataset) card.dataset.housePrice = amount; text(card, '.product-price, .catalogue-price, .card__price', amount); }
  }
  function placement() {
    const path = location.pathname.toLowerCase();
    if (path === '/' || path.endsWith('/index.html')) return {key:'home', target:'#ns-home-collection .ns-products'};
    if (path.includes('signature-collection')) return {key:'signature', target:'#secondaryRailTrack'};
    if (path.endsWith('/vault.html')) return {key:'vault', target:'#archiveGrid'};
    return null;
  }
  function addManagedCards(products, known) {
    const place = placement(); if (!place) return;
    const host = document.querySelector(place.target); if (!host) return;
    host.querySelectorAll('[data-ns-managed-id]').forEach(node => node.remove());
    const template = host.firstElementChild; if (!template) return;
    products.filter(product => product.visible !== false && product.placements && product.placements[place.key] && !known.has(clean(product.name))).forEach(product => {
      const card = template.cloneNode(true);
      card.dataset.nsManagedId = product.id;
      if ('product' in card.dataset) card.dataset.product = product.name;
      if ('houseProduct' in card.dataset) card.dataset.houseProduct = product.name;
      if ('name' in card.dataset) card.dataset.name = product.name;
      card.dataset.price = price(product.price); card.dataset.description = product.description || '';
      const heading = card.querySelector('h2,h3,strong,.catalogue-label,.nsd-name,.card__name'); if (heading) heading.textContent = product.name;
      apply(card, product); host.append(card);
    });
  }
  fetch('/atelier-catalog.json', {cache:'no-store'}).then(r => r.ok ? r.json() : []).then(products => {
    if (!Array.isArray(products)) return;
    const byName = new Map(products.map(product => [clean(product.name), product]));
    const known = new Set();
    document.querySelectorAll('[data-product], [data-house-product], [data-name], .nsd-card, #archiveGrid .card').forEach(card => {
      const product = byName.get(clean(nameOf(card))); if (product) { known.add(clean(product.name)); apply(card, product); }
    });
    addManagedCards(products, known);
  }).catch(() => {});
})();
