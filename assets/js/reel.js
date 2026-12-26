/* World section: muted previews in a window, arrows / swipe / automatic paging,
   click opens the CURRENT video on YouTube, full screen, with sound.
   New video: one <video class="reel__video"> plus one .reel__tint in index.html. */
(function(){
  var reel = document.querySelector('.js-reel'); if(!reel) return;
  var win = reel.querySelector('.js-reel-win');
  var vids = [].slice.call(reel.querySelectorAll('.js-reel-video'));
  var tints = reel.querySelectorAll('.js-reel-tint');
  var hit = reel.querySelector('.js-reel-open');
  var cur = reel.querySelector('.js-reel-cursor');
  var modal = document.getElementById('reelModal');
  var frame = document.getElementById('reelFrame');
  var still = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var at = 0, visible = false, isOpen = false, outTimer;

  function lang(){ return document.documentElement.getAttribute('lang') === 'en' ? 'en' : 'hu'; }
  function labels(){
    var l = lang();
    reel.querySelectorAll('[data-aria-hu]').forEach(function(el){ el.setAttribute('aria-label', el.getAttribute('data-aria-' + l)); });
    hit.setAttribute('aria-label', (l === 'en' ? 'Play: ' : 'Lejátszás: ') + vids[at].getAttribute('data-title'));
  }
  function play(){ if(visible && !isOpen) vids[at].play().catch(function(){}); }

  function go(i){
    var next = (i + vids.length) % vids.length; if(next === at) return;
    var old = vids[at], v = vids[next];
    clearTimeout(outTimer);
    vids.forEach(function(x){ x.classList.remove('is-out'); if(x !== old) x.pause(); });
    old.classList.remove('is-on'); old.classList.add('is-out');
    v.classList.add('is-on');
    tints.forEach(function(t, n){ t.classList.toggle('is-on', n === next); });
    at = next;
    try{ v.currentTime = 0; }catch(e){}
    outTimer = setTimeout(function(){ old.classList.remove('is-out'); old.pause(); }, 750);
    labels(); play();
  }

  vids.forEach(function(v, n){
    // Automatic paging: when a preview ends, the next one starts.
    v.addEventListener('ended', function(){
      if(n !== at) return;
      if(still || vids.length < 2){ v.currentTime = 0; play(); } else go(at + 1);
    });
    // Fetch the next preview only shortly before it is needed.
    v.addEventListener('timeupdate', function(){
      if(n === at && v.duration - v.currentTime < 8){ var nx = vids[(at + 1) % vids.length]; if(nx.preload !== 'auto') nx.preload = 'auto'; }
    });
  });

  reel.querySelector('.js-reel-prev').addEventListener('click', function(){ go(at - 1); });
  reel.querySelector('.js-reel-next').addEventListener('click', function(){ go(at + 1); });

  // Swipe on touch screens.
  var sx = null, sy = 0;
  win.addEventListener('touchstart', function(e){ sx = e.touches[0].clientX; sy = e.touches[0].clientY; }, {passive:true});
  win.addEventListener('touchend', function(e){
    if(sx === null) return;
    var dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy; sx = null;
    if(Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.5) go(at + (dx < 0 ? 1 : -1));
  }, {passive:true});

  if('IntersectionObserver' in window){
    new IntersectionObserver(function(es){
      visible = es[es.length - 1].isIntersecting;
      if(visible) play(); else vids.forEach(function(v){ v.pause(); });
    }, {threshold:.25}).observe(win);
  }

  // The play circle follows the pointer.
  hit.addEventListener('mouseenter', function(){ reel.classList.add('is-hover'); });
  hit.addEventListener('mouseleave', function(){ reel.classList.remove('is-hover'); });
  hit.addEventListener('mousemove', function(e){
    var r = win.getBoundingClientRect();
    cur.style.transform = 'translate(' + (e.clientX - r.left) + 'px,' + (e.clientY - r.top) + 'px)' + (reel.classList.contains('is-hover') ? ' scale(1)' : ' scale(.4)');
  }, {passive:true});

  function open(){
    if(!modal || !frame) return;
    isOpen = true;
    modal.classList.add('is-open');
    frame.innerHTML = '<iframe src="https://www.youtube-nocookie.com/embed/' + vids[at].getAttribute('data-yt') + '?autoplay=1&rel=0&modestbranding=1&playsinline=1" allow="autoplay; encrypted-media; fullscreen" allowfullscreen></iframe>';
    vids[at].pause();
    if(window.__lenis && window.__lenis.stop) window.__lenis.stop();
    document.documentElement.style.overflow = 'hidden';
  }
  function close(){
    if(!isOpen) return;
    isOpen = false;
    modal.classList.remove('is-open');
    frame.innerHTML = '';
    if(window.__lenis && window.__lenis.start) window.__lenis.start();
    document.documentElement.style.overflow = '';
    play();
  }
  hit.addEventListener('click', open);
  hit.addEventListener('keydown', function(e){ if(e.key === 'Enter' || e.key === ' '){ e.preventDefault(); open(); } });
  var cb = document.querySelector('.js-reel-close'); if(cb) cb.addEventListener('click', close);
  document.addEventListener('keydown', function(e){ if(e.key === 'Escape') close(); });

  new MutationObserver(labels).observe(document.documentElement, {attributes:true, attributeFilter:['lang']});
  labels();
})();
