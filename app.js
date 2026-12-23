import { apiRequest } from './api.js';
const icons = {"search": "<circle cx=\"10.5\" cy=\"10.5\" r=\"6.5\"/><path d=\"m16 16 4 4\"/>", "user": "<circle cx=\"12\" cy=\"8\" r=\"3.5\"/><path d=\"M5 21v-2a7 7 0 0 1 14 0v2\"/>", "download": "<path d=\"M12 3v12m-4-4 4 4 4-4M5 17v4h14v-4\"/>", "spark": "<path d=\"m12 3 2.5 6.5L21 12l-6.5 2.5L12 21l-2.5-6.5L3 12l6.5-2.5Z\"/>", "compass": "<circle cx=\"12\" cy=\"12\" r=\"9\"/><path d=\"m16 8-2.5 5.5L8 16l2.5-5.5Z\"/>", "grid": "<rect x=\"3\" y=\"3\" width=\"7\" height=\"7\" rx=\"1.5\"/><rect x=\"14\" y=\"3\" width=\"7\" height=\"7\" rx=\"1.5\"/><rect x=\"3\" y=\"14\" width=\"7\" height=\"7\" rx=\"1.5\"/><rect x=\"14\" y=\"14\" width=\"7\" height=\"7\" rx=\"1.5\"/>", "bookmark": "<path d=\"M6 4h12v17l-6-4-6 4Z\"/>", "play": "<path d=\"m8 5 11 7-11 7Z\"/>", "left": "<path d=\"m14 6-6 6 6 6\"/>", "right": "<path d=\"m10 6 6 6-6 6\"/>", "arrow": "<path d=\"M5 19 19 5M6 5h13v13\"/>"};
const icon = name => `<svg class="ui-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[name]}</svg>`;
const content = document.querySelector('#content');
const dialog = document.querySelector('#sheet');
const sheet = document.querySelector('#sheet-content');
const escape = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const getSaved = () => { try { return JSON.parse(localStorage.getItem('xuvora-favorites') || '[]'); } catch { return []; } };
let saved = getSaved(), catalog, items, tab = 'popular', slide = 0, limit = 12, category = 'All', sort = '', rank = 0, ticker, player, touchX;
let activeEpisodes = new Map(), detailSequence = 0, searchSequence = 0, searchTimer;
const synopsis = item => item.description?.trim().replace(/^"|"$/g,'').replace(/\n{3,}/g,'\n\n').replace('the女主','she');
const number = n => n >= 1000 ? `${+(n / 1000).toFixed(1)}K` : n || '';
const categoryOf = item => item.category?.[0] || 'Drama';
const cover = (item, className = '', eager = false) => `<img class="${className}" src="${escape(item.image_url)}" alt="${escape(item.name)}" loading="${eager ? 'eager' : 'lazy'}" decoding="async">`;
function poster(id, wide = false) {
  const item = items?.get(id); if (!item) return '';
  return `<button class="${wide ? 'recommend-card' : 'poster-card'}" data-drama="${item.id}" aria-label="View ${escape(item.name)}"><span class="${wide ? 'recommend-media' : 'poster-media'}">${cover(item, 'poster-image')}<span class="poster-shade"></span>${item.watch_total ? `<span class="watch-badge"><i class="play-triangle"></i>${number(item.watch_total)}</span>` : ''}${item.tag_type ? `<span class="item-badge ${item.tag_type === 'hot' ? 'hot' : ''}">${item.tag_type === 'hot' ? 'Hot' : 'New'}</span>` : ''}</span><span class="${wide ? 'recommend-title' : 'poster-title'}">${escape(item.name)}</span><span class="${wide ? 'recommend-category' : 'poster-category'}">${escape(categoryOf(item))}</span></button>`;
}
function grid(ids) { return `<div class="poster-grid">${ids.map(id => poster(id)).join('')}</div>`; }
function section(title, ids, index) { return `<section class="content-section"><h2 class="section-head"><span class="section-heading-group"><span class="section-number">${String(index + 1).padStart(2,'0')}</span><span class="section-title">${escape(title)}</span></span><span class="section-meta">${ids.length} STORIES ${icon('arrow')}</span></h2>${grid(ids)}</section>`; }
function hero() {
  const ids = catalog.hero, item = items.get(ids[slide]);
  if (!item) return '';
  return `<section class="home-hero" aria-label="Featured dramas" aria-roledescription="carousel">
    <article class="home-hero__card">${cover(item, 'home-hero__cover', true)}<div class="home-hero__shade"></div>
      <button class="hero-open" data-drama="${item.id}" aria-label="View ${escape(item.name)}"></button>
      <span class="hero-watermark">XUVORA SELECT</span>
      <div class="home-hero__cinema-content">
        <span class="home-hero__cinema-category">${escape(categoryOf(item))} · ${item.episode_total} EPISODES</span>
        <h1 class="home-hero__title">${escape(item.name)}</h1><p class="hero-description">${escape(synopsis(item))}</p>
        <button class="home-hero__cinema-play" data-drama="${item.id}" data-preview>${item.video_url ? icon('play')+'Preview' : 'View details'}</button>
      </div>
    </article>
    <div class="home-hero__cinema-pagination"><button class="home-hero__cinema-arrow" data-slide="-1" aria-label="Previous drama">${icon('left')}</button><span class="home-hero__cinema-count">${slide+1}<span class="home-hero__cinema-total">/ ${ids.length}</span></span><button class="home-hero__cinema-arrow" data-slide="1" aria-label="Next drama">${icon('right')}</button></div>
  </section>`;
}
function render() {
  clearInterval(ticker);
  document.querySelectorAll('[data-tab]').forEach(button => { const active = button.dataset.tab === tab; button.classList.toggle('active',active);if(button.getAttribute('role')==='tab')button.setAttribute('aria-selected',String(active));else button.setAttribute('aria-current',active?'page':'false'); });
  if (tab === 'popular') {
    const featured = new Set([...catalog.hero,...catalog.sections.flatMap(s=>s.ids)]);
    const previews = catalog.new.filter(id=>!featured.has(id) && items.get(id)?.video_url);
    content.innerHTML = hero() + catalog.sections.map((s,index) => section(s.title,s.ids,index)).join('') +
      (previews.length ? `<section class="content-section"><h2 class="section-title">Watch a preview</h2><div class="discover-grid">${previews.slice(0,limit).map(id=>poster(id,true)).join('')}</div></section>` + moreButton(limit,previews.length) : '');
    if (!content.innerHTML) content.innerHTML = items.size ? grid(catalog.new) : '<div class="empty">No dramas are available right now.</div>';
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) ticker = setInterval(() => { if (!dialog.open && !document.hidden && scrollY < 400 && !content.querySelector('.home-hero:focus-within')) changeSlide(1); },7000);
  } else if (tab === 'new') content.innerHTML = `<section class="grid-panel"><h1 class="browse-heading">Fresh stories, first.</h1><p class="browse-subtitle">Meet the newest arrivals in your next-story rotation.</p>${grid(catalog.new.slice(0,limit))}</section>` + moreButton(limit,catalog.new.length);
  else if (tab === 'ranking') renderRanking();
  else renderCategories();
}
function moreButton(count,total) { return count < total ? '<button class="popular-more-button" data-more>Explore more stories <span aria-hidden="true">↓</span></button>' : ''; }
function changeSlide(delta) { if(!catalog.hero.length)return; slide = (slide + delta + catalog.hero.length) % catalog.hero.length; const current = content.querySelector('.home-hero'); if (current) current.outerHTML = hero(); }
function renderRanking() {
  const list = [...items.values()].sort((a,b) => rank === 2 ? b.id-a.id : rank === 1 ? b.search_click_total-a.search_click_total : b.watch_total-a.watch_total).slice(0,20);
  content.innerHTML = `<section class="ranking-panel"><h1 class="browse-heading">Worth the hype.</h1><p class="browse-subtitle">The stories everyone is pressing play on.</p><div class="rank-subtabs">${['Top Trending','Top Searches','New Releases'].map((name,i) => `<button class="rank-subtab ${rank === i ? 'active' : ''}" data-rank="${i}">${name}</button>`).join('')}</div><div class="ranking-list">${list.map((item,i) => `<button class="ranking-card top-${i+1}" data-drama="${item.id}"><span class="rank-number-wrap"><span class="rank-number">${String(i+1).padStart(2,'0')}</span></span><span class="rank-main">${cover(item,'rank-cover')}<span class="rank-copy"><span class="rank-name">${escape(item.name)}</span><span class="rank-meta">${escape(categoryOf(item))} · ${item.episode_total} Episodes</span></span></span><span class="rank-hot">♨ ${number(item.watch_total)}</span></button>`).join('')}</div></section>`;
}
function renderCategories() {
  const categories = ['All',...new Set([...items.values()].flatMap(i => i.category || []))];
  let list = [...items.values()].filter(i => category === 'All' || i.category?.includes(category));
  if (sort === 'new') list.sort((a,b) => b.id-a.id); if (sort === 'hot') list.sort((a,b) => b.watch_total-a.watch_total);
  content.innerHTML = `<section class="categories-panel"><h1 class="browse-heading">Find your kind of story.</h1><p class="browse-subtitle">A little romance, a twist of fate, or something unexpected.</p><div class="category-bar"><div class="category-row">${categories.map(name => `<button class="category-chip ${category === name ? 'active' : ''}" data-category="${escape(name)}">${escape(name)}</button>`).join('')}</div><button class="category-more" data-all-categories aria-label="All categories">☰</button></div><div class="filter-row">${[['','All'],['hot','Hot'],['new','New']].map(([value,name]) => `<button class="${sort===value?'active':''}" data-sort="${value}">${name}</button>`).join('')}</div>${grid(list.slice(0,limit).map(i=>i.id))}${moreButton(limit,list.length)}</section>`;
}
function openSheet(title,body) {
  stopPlayer();
  sheet.innerHTML = `<div class="sheet-inner"><div class="sheet-head"><h2 id="sheet-title">${escape(title)}</h2><button class="close-button" data-close aria-label="Close">×</button></div>${body}</div>`;
  dialog.scrollTop = 0;
  if (!dialog.open) dialog.showModal();
}
function stopPlayer() { if (player) { player.destroy(); player = null; } const video = sheet.querySelector('video'); if (video) { video.pause(); video.removeAttribute('src'); video.load(); } }
async function detail(id, preview) {
  const sequence = ++detailSequence;
  openSheet('Drama Details','<p>Loading drama…</p>');
  try {
    const item = items.get(Number(id));
    const episodes = catalog.spotlight ? [{episode_number:1,video_url:item.video_url}] : await apiRequest(`/dramas/${id}/episodes`);
    if (sequence !== detailSequence || !dialog.open) return;
    activeEpisodes = new Map(episodes.filter(e=>e.video_url).map(e=>[e.episode_number,e]));
    const related = [...items.values()].filter(other=>other.id!==item.id && other.video_url && other.category?.some(c=>item.category?.includes(c))).slice(0,3);
    openSheet('Drama Details',`<div class="detail-heading">${cover(item,'detail-cover',true)}<div><h3>${escape(item.name)}</h3><p>${escape(item.category.join(' · '))}</p><p>${item.episode_total} episodes · ${number(item.watch_total) || '0'} views</p></div></div>
      <div id="video-wrap"></div><div class="detail-actions">
        ${activeEpisodes.size ? `<button class="accent-button" data-play="${item.id}">▶ Preview Ep. ${Math.min(...activeEpisodes.keys())}</button>` : '<p>Synopsis only</p>'}
        <button class="secondary-button" data-save="${item.id}" aria-pressed="${saved.includes(item.id)}">${saved.includes(item.id)?'✓ In My List':'+ My List'}</button>
      </div>
      ${activeEpisodes.size>1 ? `<h3>Available episodes</h3><div class="episodes">${[...activeEpisodes.keys()].map(n=>`<button data-episode="${n}" data-id="${item.id}">${n}</button>`).join('')}</div>` : ''}
      <p class="detail-description">${escape(synopsis(item))}</p>
      ${related.length ? `<section class="more-like"><h3>More like this</h3>${grid(related.map(i=>i.id))}</section>` : ''}`);
    if (preview && activeEpisodes.size) play(id);
  } catch { if(sequence===detailSequence && dialog.open) openSheet('Drama Details',`<p>Couldn’t load this drama.</p><button class="accent-button" data-drama="${id}">Try again</button>`); }
}
async function play(id,episode = Math.min(...activeEpisodes.keys())) {
  const item = items.get(Number(id));
  const currentEpisode=activeEpisodes.get(episode);
  if (!currentEpisode) { toast('This episode is not available yet.'); return; }
  const wrap = sheet.querySelector('#video-wrap');
  stopPlayer();
  wrap.innerHTML = `<video class="player" controls playsinline poster="${escape(item.image_url)}" aria-label="${escape(item.name)} episode ${episode}"></video><p class="player-message" id="video-status">Loading episode ${episode}…</p>`;
  const video = wrap.querySelector('video'), status = wrap.querySelector('#video-status');
  const action = sheet.querySelector('[data-play]');
  action.dataset.episode = episode;
  action.textContent = `Restart Ep. ${episode}`;
  dialog.scrollTop = wrap.offsetTop - sheet.querySelector('.sheet-head').offsetHeight;
  video.addEventListener('playing',() => {
    status.textContent=`Episode ${episode} · ${item.name}`;
    try { const history=JSON.parse(localStorage.getItem('xuvora-history')||'[]');localStorage.setItem('xuvora-history',JSON.stringify([item.id,...history.filter(x=>x!==item.id)])); } catch {}
  },{once:true});
  const failed = () => {
    status.textContent = 'Couldn’t load the preview. Check your connection and try again.';
    if (video.isConnected) action.textContent = `Retry Ep. ${episode}`;
  };
  const start = () => video.play().catch(error=>{
    if (error.name==='NotAllowedError') status.textContent='Press play to start this episode.';
    else if (error.name!=='AbortError') failed();
  });
  video.addEventListener('error',failed);
  if (!/\.m3u8(?:\?|$)/i.test(currentEpisode.video_url) || video.canPlayType('application/vnd.apple.mpegurl')) { video.src = currentEpisode.video_url; start(); }
  else {
    try {
      if (!window.Hls) await new Promise((resolve,reject) => {const script=document.createElement('script');script.src='assets/hls.min.js';script.onload=resolve;script.onerror=reject;document.head.append(script);});
      if (!dialog.open || !video.isConnected) return;
      if (!window.Hls.isSupported()) { failed(); return; }
      player = new window.Hls(); player.loadSource(currentEpisode.video_url); player.attachMedia(video); player.on(window.Hls.Events.MANIFEST_PARSED,start);player.on(window.Hls.Events.ERROR,(_,data)=>{if(data.fatal)failed();});
    } catch { failed(); }
  }
}
function search() {
  openSheet('Search',`<input id="search-input" class="search-field" type="search" placeholder="Search for dramas" aria-label="Search for dramas" autocomplete="off"><div class="search-chips">${['Romance','Plot','Reborn','CEO'].map(q=>`<button data-query="${q}">${q}</button>`).join('')}</div><div class="search-results" id="search-results"><p style="margin-top:1.5rem">Find your next favorite drama.</p></div>`);
  sheet.querySelector('#search-input').focus();
}
async function searchResults(query) {
  const q=query.trim(), sequence=++searchSequence;
  const results=sheet.querySelector('#search-results');
  if(!results) return;
  if(!q){results.innerHTML='<p>Find your next favorite drama.</p>';return;}
  results.innerHTML='<p>Searching…</p>';
  try {
    const page=catalog?.spotlight ? {list:catalog.items.filter(item=>[item.name,...item.category,item.description].join(' ').toLowerCase().includes(q.toLowerCase()))} : await apiRequest(`/dramas?query=${encodeURIComponent(q)}&size=50`);
    if(sequence!==searchSequence || !sheet.querySelector('#search-results')) return;
    page.list.forEach(item=>items.set(item.id,item));
    sheet.querySelector('#search-results').innerHTML=page.list.length ? page.list.map(item=>`<button class="search-result" data-drama="${item.id}">${cover(item)}<span><strong>${escape(item.name)}</strong><small>${escape(categoryOf(item))} · ${item.episode_total} Episodes</small></span></button>`).join('') : '<div class="empty"><h2>No dramas found</h2>Try another title or category.</div>';
  } catch { if(sequence===searchSequence) results.innerHTML='<p>Search is unavailable. Try again in a moment.</p>'; }
}
let toastTimer;
function toast(message) { const element=document.querySelector('#toast');element.textContent=message;element.classList.add('visible');clearTimeout(toastTimer);toastTimer=setTimeout(()=>element.classList.remove('visible'),2800); }
const products = [
  {name:'100 Coins', price:'USD 0.99'},
  {name:'Xuvora Plus · 1 week', price:'USD 4.99'}
];
function store() {
  openSheet('Coins & Plus',`<p class="demo-notice">Checkout demo</p>
    <p>Choose a sample product to try checkout with a test card. You won’t be charged or receive coins or a pass.</p>
    ${products.map(({name,price},i)=>`<button class="product" data-product="${i}">${name}<strong>${price}</strong></button>`).join('')}
    <nav class="footer-links"><a href="/legal.html#terms">Terms of use</a><a href="/legal.html#refunds">Refunds</a></nav>`);
}
function profile() {
  openSheet('My Profile',`<p>Your list and watch history are saved in this browser.</p>
    <div class="profile-menu"><button data-my-list>My List (${saved.length})</button><button data-local-history>Watch History</button>
    <button data-membership>Coins & Plus · Demo</button><button data-install>Install Xuvora web app</button></div>
    ${document.querySelector('.home-footer .footer-links').outerHTML}`);
}
let installPrompt;
addEventListener('beforeinstallprompt',event=>{event.preventDefault();installPrompt=event;});
function install() {
  if (installPrompt) {
    installPrompt.prompt();
    installPrompt = null;
    return;
  }
  openSheet('Install Xuvora',`<p>Add the Xuvora web app to your home screen to return to your favorite dramas.</p>
    <h3>iPhone or iPad</h3><p>Open in Safari, tap Share, then choose Add to Home Screen.</p>
    <h3>Android</h3><p>Open in Chrome, tap the menu, then choose Install app or Add to Home screen.</p>`);
}
document.addEventListener('click',event=>{
  const button=event.target.closest('button,[data-drama]'); if (!button) return;
  if (button.hasAttribute('data-close')) dialog.close();
  else if (button.dataset.tab) {tab=button.dataset.tab;limit=12;if(catalog)render();window.scrollTo(0,0);}
  else if (button.dataset.slide) changeSlide(Number(button.dataset.slide));
  else if (button.dataset.drama) detail(button.dataset.drama,button.hasAttribute('data-preview'));
  else if (button.dataset.play || button.dataset.episode) play(button.dataset.play || button.dataset.id,Number(button.dataset.episode) || undefined);
  else if (button.dataset.save) {const id=Number(button.dataset.save);saved=saved.includes(id)?saved.filter(x=>x!==id):[...saved,id];try{localStorage.setItem('xuvora-favorites',JSON.stringify(saved));}catch{toast('Unable to save on this browser.');}button.textContent=saved.includes(id)?'✓ In My List':'+ My List';button.setAttribute('aria-pressed',String(saved.includes(id)));}
  else if (button.hasAttribute('data-more')) {const y=scrollY;limit+=12;render();window.scrollTo(0,y);}
  else if (button.hasAttribute('data-rank')) {rank=Number(button.dataset.rank);renderRanking();}
  else if (button.hasAttribute('data-category')) {category=button.dataset.category;limit=12;if(dialog.open)dialog.close();renderCategories();}
  else if (button.hasAttribute('data-sort')) {sort=button.dataset.sort;renderCategories();}
  else if (button.hasAttribute('data-all-categories')) openSheet('Categories',`<div class="search-chips">${['All',...new Set([...items.values()].flatMap(i=>i.category||[]))].map(c=>`<button data-category="${escape(c)}">${escape(c)}</button>`).join('')}</div>`);
  else if (button.dataset.query) {sheet.querySelector('#search-input').value=button.dataset.query;searchResults(button.dataset.query);}
  else if (button.hasAttribute('data-my-list') || button.hasAttribute('data-local-history')) {
    const favorites = button.hasAttribute('data-my-list');
    let ids = saved;
    if (!favorites) {
      try { ids = JSON.parse(localStorage.getItem('xuvora-history')||'[]'); } catch { ids=[]; }
    }
    const visible = ids.filter(id=>items?.has(id));
    const notice = visible.length < ids.length ? '<p>Some titles are unavailable in the current collection.</p>' : '';
    openSheet(favorites?'My List':'Watch History',ids.length ? notice+grid(visible) : `<div class="empty">${favorites?'Save a drama to find it here.':'Play a preview to start your watch history.'}</div>`);
  }
  else if (button.id==='vip'||button.hasAttribute('data-membership')) store();
  else if (button.hasAttribute('data-product')) window.openRechargeDemo(products[button.dataset.product]);
  else if (button.id==='search-open') search();
  else if (button.id==='profile'||button.hasAttribute('data-profile')) profile();
  else if (button.id==='install'||button.hasAttribute('data-install')) install();
  else if (button.id==='back-top') window.scrollTo({top:0,behavior:'smooth'});
});
document.addEventListener('input',event=>{if(event.target.id==='search-input'){clearTimeout(searchTimer);searchSequence++;const value=event.target.value;searchTimer=setTimeout(()=>searchResults(value),250);}});
dialog.addEventListener('close',()=>{detailSequence++;searchSequence++;stopPlayer();});
dialog.addEventListener('click',event=>{if(event.target===dialog){const rect=dialog.getBoundingClientRect();if(event.clientX<rect.left||event.clientX>rect.right||event.clientY<rect.top||event.clientY>rect.bottom)dialog.close();}});
content.addEventListener('touchstart',event=>{if(event.target.closest('.home-hero'))touchX=event.touches[0].clientX;},{passive:true});
content.addEventListener('touchend',event=>{if(touchX!=null){const delta=event.changedTouches[0].clientX-touchX;if(Math.abs(delta)>45)changeSlide(delta>0?-1:1);touchX=null;}},{passive:true});
addEventListener('scroll',()=>{document.querySelector('#back-top').hidden=scrollY<450;},{passive:true});
async function refreshCatalog() {
  try {
    const live = await apiRequest('/catalog');
    if (!Array.isArray(live.items)) throw new Error('Invalid catalog');
    catalog = live;
  } catch {
    if (catalog) return;
    const response = await fetch('spotlight/catalog.json');
    catalog = {...await response.json(), spotlight:true};
  }
  items=new Map(catalog.items.map(item=>[item.id,item]));
  if(slide>=catalog.hero.length) slide=0;
  render();
  document.querySelector('.search-placeholder').textContent='Search';
}
try { await refreshCatalog(); }
catch {content.innerHTML=`<div class="empty"><h2>Unable to load dramas</h2><p>Check your connection and try again.</p><button class="accent-button" onclick="location.reload()">Retry</button></div>`;}
// Returning to H5 after content management reloads the database-backed catalog.
addEventListener('pageshow',event=>{if(event.persisted)refreshCatalog().catch(()=>{});});
let lastCatalogRefresh=Date.now();
document.addEventListener('visibilitychange',()=>{if(!document.hidden && Date.now()-lastCatalogRefresh>10000){lastCatalogRefresh=Date.now();refreshCatalog().catch(()=>{});}});
