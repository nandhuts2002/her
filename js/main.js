(function(){
  const M = window.MEDIA || {};
  const $ = (s, r=document) => r.querySelector(s);

  /* ---------- Opening ---------- */
  const gate = $('#gate');
  $('#openBtn').addEventListener('click', () => {
    gate.classList.add('open');
    document.body.classList.remove('locked');
    window.scrollTo(0,0);
    setTimeout(() => gate.remove(), 2000);
  });

  /* ---------- Videos (never autoplay) ---------- */
  const grid = $('#videoGrid');
  if ((M.videos||[]).length > 1) grid.classList.add('videos--multi');
  (M.videos||[]).forEach(v => {
    const card = document.createElement('div');
    card.className = 'vcard reveal';
    const video = document.createElement('video');
    video.src = v.src + '#t=0.1'; video.controls = true; video.playsInline = true;
    video.setAttribute('playsinline',''); video.preload = 'metadata';
    if (v.poster) video.poster = v.poster;
    card.appendChild(video);
    if (v.title){ const t=document.createElement('p'); t.className='vcard__title'; t.textContent=v.title; card.appendChild(t); }
    grid.appendChild(card);
  });
  // only one video plays at a time
  grid.addEventListener('play', e => {
    grid.querySelectorAll('video').forEach(v => { if (v !== e.target) v.pause(); });
  }, true);

  /* ---------- Galleries + lightbox ---------- */
  const lb = $('#lightbox'), lbImg = $('.lightbox__img', lb);
  let group = [], idx = 0;
  function show(i){ idx = (i + group.length) % group.length; lbImg.src = group[idx].src; lbImg.alt = group[idx].alt || ''; }
  function openLb(list, i){ group = list; show(i); lb.hidden = false; document.body.style.overflow='hidden'; }
  function closeLb(){ lb.hidden = true; document.body.style.overflow=''; }
  $('.lightbox__close', lb).onclick = closeLb;
  $('.lightbox__nav--prev', lb).onclick = e => { e.stopPropagation(); show(idx-1); };
  $('.lightbox__nav--next', lb).onclick = e => { e.stopPropagation(); show(idx+1); };
  lb.addEventListener('click', e => { if (e.target === lb) closeLb(); });
  document.addEventListener('keydown', e => {
    if (lb.hidden) return;
    if (e.key === 'Escape') closeLb();
    if (e.key === 'ArrowLeft') show(idx-1);
    if (e.key === 'ArrowRight') show(idx+1);
  });
  let sx = 0;
  lb.addEventListener('touchstart', e => sx = e.touches[0].clientX, {passive:true});
  lb.addEventListener('touchend', e => { const d = e.changedTouches[0].clientX - sx; if (Math.abs(d) > 50) show(idx + (d<0?1:-1)); });

  function buildGallery(container, items, extraClass){
    items.forEach((it, i) => {
      const t = document.createElement('div');
      t.className = 'tile reveal' + (it.size ? ' tile--'+it.size : '') + (extraClass ? ' '+extraClass : '');
      t.tabIndex = 0; t.setAttribute('role','button');
      t.setAttribute('aria-label', it.alt || 'Open photo');
      const img = document.createElement('img');
      img.src = it.src; img.alt = it.alt || ''; img.loading = 'lazy';
      t.appendChild(img);
      const go = () => openLb(items, i);
      t.onclick = go;
      t.onkeydown = e => { if (e.key==='Enter'||e.key===' '){ e.preventDefault(); go(); } };
      container.appendChild(t);
    });
  }

  if ((M.dancePhotos||[]).length){ const c=$('#dancePhotos'); c.hidden=false; buildGallery(c, M.dancePhotos); }
  if ((M.memories||[]).length){ $('#memories').hidden=false; buildGallery($('#memoryGrid'), M.memories); }
  if (M.poemHandwriting){
    const f=$('#poemHandwriting'); f.hidden=false;
    const img=document.createElement('img'); img.src=M.poemHandwriting; img.alt="Reshma's handwritten poem"; img.loading='lazy';
    img.style.cursor='zoom-in'; img.onclick=()=>openLb([{src:M.poemHandwriting,alt:img.alt}],0);
    f.appendChild(img);
  }

  /* ---------- Poem line stagger ---------- */
  document.querySelectorAll('.poem .line').forEach((l,i,all) => {
    // restart delay within each stanza so lines flow gently
    const stanza = l.parentElement; l.style.setProperty('--i', [...stanza.children].indexOf(l));
  });

  /* ---------- Scroll reveal ---------- */
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting){ e.target.classList.add('in'); io.unobserve(e.target); }
  }), {threshold:.15, rootMargin:'0px 0px -6% 0px'});
  document.querySelectorAll('.reveal').forEach(el => io.observe(el));

  /* ---------- Soft music (generated, off by default) ---------- */
  const btn = $('#musicBtn'), label = $('.music__label', btn);
  let ctx, master, on = false;
  function start(){
    ctx = ctx || new (window.AudioContext||window.webkitAudioContext)();
    if (!master){
      master = ctx.createGain(); master.gain.value = 0; master.connect(ctx.destination);
      const lp = ctx.createBiquadFilter(); lp.type='lowpass'; lp.frequency.value=900; lp.connect(master);
      // gentle Cmaj9-ish pad
      [130.81,196.0,261.63,329.63,392.0,493.88].forEach((f,i) => {
        const o = ctx.createOscillator(), g = ctx.createGain(), lfo = ctx.createOscillator(), lg = ctx.createGain();
        o.type='sine'; o.frequency.value=f; g.gain.value=.05;
        lfo.frequency.value=.05+i*.02; lg.gain.value=.03; lfo.connect(lg); lg.connect(g.gain);
        o.connect(g); g.connect(lp); o.start(); lfo.start();
      });
    }
    ctx.resume();
    master.gain.cancelScheduledValues(ctx.currentTime);
    master.gain.linearRampToValueAtTime(.5, ctx.currentTime+3);
  }
  function stop(){ master.gain.cancelScheduledValues(ctx.currentTime); master.gain.linearRampToValueAtTime(0, ctx.currentTime+1.2); }
  btn.addEventListener('click', () => {
    on = !on; on ? start() : stop();
    btn.setAttribute('aria-pressed', on);
    btn.setAttribute('aria-label', on ? 'Turn soft music off' : 'Turn soft music on');
    label.textContent = on ? 'music on' : 'music off';
  });
  // pause music while a video plays
  grid.addEventListener('play', () => { if (on){ on=false; stop(); btn.setAttribute('aria-pressed',false); label.textContent='music off'; } }, true);
})();
