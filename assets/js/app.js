
    // EDIT YOUR BUSINESS DETAILS HERE
    const WHATSAPP_NUMBER = '601124291373'; // International format, digits only
    const CURRENCY_LABEL = 'BDT';

    // Replace sample categories, descriptions and image URLs with your actual products.
    // Set price to a number to show a fixed price, or leave it null to show "Price on enquiry".
    const products = [
      {name:'Everyday Fashion',brand:'ZARA · H&M · MANGO',category:'Fashion',description:'Explore the latest clothing and seasonal styles.',price:null,image:'https://images.unsplash.com/photo-1483985988355-763728e1935b?auto=format&fit=crop&w=900&q=80'},
      {name:'Sneakers & Sportswear',brand:'NIKE · ADIDAS · NEW BALANCE',category:'Shoes',description:'Fresh footwear and activewear collections.',price:null,image:'https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=900&q=80'},
      {name:'Designer Bags',brand:'GUCCI · LOUIS VUITTON · DIOR',category:'Bags',description:'Ask us about available styles and colours.',price:null,image:'https://images.unsplash.com/photo-1584917865442-de89df76afd3?auto=format&fit=crop&w=900&q=80'},
      {name:'Watches & Timepieces',brand:'ROLEX · TUDOR · SEIKO',category:'Watches',description:'Discover classic, sporty and luxury watches.',price:null,image:'https://images.unsplash.com/photo-1524592094714-0f0654e20314?auto=format&fit=crop&w=900&q=80'},
      {name:'Beauty & Fragrance',brand:'DIOR · YSL · CHANEL',category:'Beauty',description:'Makeup, skincare and signature fragrances.',price:null,image:'https://images.unsplash.com/photo-1596462502278-27bfdc403348?auto=format&fit=crop&w=900&q=80'},
      {name:'Kids Collection',brand:'ZARA KIDS · H&M · SHEIN',category:'Kids',description:'Clothing, shoes and everyday essentials for kids.',price:null,image:'https://images.unsplash.com/photo-1519238263530-99bdd11df2ea?auto=format&fit=crop&w=900&q=80'},
      {name:'Premium Accessories',brand:'FASHION · LIFESTYLE',category:'Accessories',description:'Finishing touches for everyday style.',price:null,image:'https://images.unsplash.com/photo-1523170335258-f5ed11844a49?auto=format&fit=crop&w=900&q=80'},
      {name:'Lifestyle & Home',brand:'SELECTED MALAYSIAN STORES',category:'Lifestyle',description:'Useful finds and thoughtful gifts.',price:null,image:'https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=900&q=80'},
      {name:'Premium Menswear',brand:'MASSIMO DUTTI · BOSS · RALPH LAUREN',category:'Fashion',description:'Smart casual and elevated wardrobe essentials.',price:null,image:'https://images.unsplash.com/photo-1516257984-b1b4d707412e?auto=format&fit=crop&w=900&q=80'}
    ];

    const categories = ['All', ...new Set(products.map(p => p.category))];
    let activeCategory = 'All';
    const filtersEl = document.getElementById('filters');
    const gridEl = document.getElementById('productGrid');
    const searchEl = document.getElementById('search');

    function whatsappLink(message){return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;}
    function renderFilters(){
      filtersEl.innerHTML = categories.map(c => `<button class="filter ${c===activeCategory?'active':''}" data-category="${c}">${c}</button>`).join('');
      filtersEl.querySelectorAll('button').forEach(btn => btn.addEventListener('click', () => {activeCategory=btn.dataset.category;renderFilters();renderProducts();}));
    }
    function renderProducts(){
      const term = searchEl.value.trim().toLowerCase();
      const filtered = products.filter(p => (activeCategory==='All'||p.category===activeCategory) && `${p.name} ${p.brand} ${p.description}`.toLowerCase().includes(term));
      if(!filtered.length){gridEl.innerHTML='<div class="empty">No matching collections found. Please try another search.</div>';return;}
      gridEl.innerHTML = filtered.map(p => {
        const price = p.price == null ? 'Price on enquiry' : `${CURRENCY_LABEL} ${Number(p.price).toLocaleString('en-BD')}`;
        const message = `Hello MARS Express! I am interested in ${p.name} (${p.brand}). Please share availability and price in BDT.`;
        return `<article class="product"><div class="product-img"><img src="${p.image}" alt="${p.name}" loading="lazy"></div><div class="product-info"><div class="product-brand">${p.brand}</div><h3>${p.name}</h3><p>${p.description}</p><div class="price">${price}</div><a class="btn" href="${whatsappLink(message)}" target="_blank" rel="noopener">ENQUIRE ON WHATSAPP</a></div></article>`;
      }).join('');
    }
    searchEl.addEventListener('input',renderProducts);
    document.getElementById('contactButton').href=whatsappLink('Hello MARS Express! I would like to start shopping.');
    document.getElementById('floatingWhatsApp').href=whatsappLink('Hello MARS Express!');
    document.getElementById('year').textContent=new Date().getFullYear();
    renderFilters();renderProducts();
  
document.querySelectorAll('[data-dialog]').forEach(button => {
  button.addEventListener('click', () => {
    button.closest('dialog')?.close();
    document.getElementById(button.dataset.dialog).showModal();
  });
});

document.querySelectorAll('.account-dialog').forEach(dialog => {
  const form = dialog.querySelector('form');
  const status = form.querySelector('[role="status"]');

  form.querySelector('.account-close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', () => {
    form.reset();
    status.textContent = '';
  });
  form.addEventListener('submit', event => {
    event.preventDefault();
    status.textContent = form.dataset.status;
  });
});
