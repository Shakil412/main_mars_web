
    // EDIT YOUR BUSINESS DETAILS HERE
    const WHATSAPP_NUMBER = '601124291373'; // International format, digits only
    const CURRENCY_LABEL = 'BDT';

    let products=[],categories=['All'];
    const esc=v=>String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
    let activeCategory = 'All';
    const filtersEl = document.getElementById('filters');
    const gridEl = document.getElementById('productGrid');
    const searchEl = document.getElementById('search');

    function whatsappLink(message){return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;}
    function renderFilters(){
      filtersEl.innerHTML = categories.map(c => `<button class="filter ${c===activeCategory?'active':''}" data-category="${esc(c)}">${esc(c)}</button>`).join('');
      filtersEl.querySelectorAll('button').forEach(btn => btn.addEventListener('click', () => {activeCategory=btn.dataset.category;renderFilters();renderProducts();}));
    }
    function renderProducts(){
      const term = searchEl.value.trim().toLowerCase();
      const filtered = products.filter(p => (activeCategory==='All'||p.category===activeCategory) && `${p.name} ${p.brand} ${p.description}`.toLowerCase().includes(term));
      if(!filtered.length){gridEl.innerHTML='<div class="empty">No matching collections found. Please try another search.</div>';return;}
      gridEl.innerHTML = filtered.map(p => {
        const price = p.price == null ? 'Price on enquiry' : `${CURRENCY_LABEL} ${Number(p.price).toLocaleString('en-BD')}`;
        const message = `Hello MARS Express! I am interested in ${p.name} (${p.brand}). Please share availability and price in BDT.`;
        return `<article class="product"><div class="product-img"><img src="${esc(p.image)}" alt="${esc(p.name)}" loading="lazy"></div><div class="product-info"><div class="product-brand">${esc(p.brand)}</div><h3>${esc(p.name)}</h3><p>${esc(p.description)}</p><div class="price">${price}</div><a class="btn" href="${whatsappLink(message)}" target="_blank" rel="noopener">ENQUIRE ON WHATSAPP</a></div></article>`;
      }).join('');
    }
    searchEl.addEventListener('input',renderProducts);
    document.getElementById('contactButton').href=whatsappLink('Hello MARS Express! I would like to start shopping.');
    document.getElementById('floatingWhatsApp').href=whatsappLink('Hello MARS Express!');
    document.getElementById('year').textContent=new Date().getFullYear();
    gridEl.textContent='Loading collections…';
    fetch(window.MARS_CATALOGUE_URL || '/api/products').then(r=>{if(!r.ok)throw Error();return r.json();}).then(rows=>{
      if(!Array.isArray(rows))throw Error();
      products=rows;
      categories=['All',...new Set(rows.map(p=>p.category))];
      renderFilters();renderProducts();
    }).catch(()=>gridEl.textContent='Catalogue unavailable. Please contact us on WhatsApp.');
