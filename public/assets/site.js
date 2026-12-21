/* Pardes Times — small enhancements. The page works without this file; it just becomes one long list. */
(function () {
  'use strict';

  var root = document.documentElement;

  function each(list, fn) { Array.prototype.forEach.call(list, fn); }

  /* ---------- Text size ---------- */

  var sizeButtons = document.querySelectorAll('.textsize button');
  function applySize(size) {
    if (size) root.setAttribute('data-size', size); else root.removeAttribute('data-size');
    each(sizeButtons, function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-size') === size)); });
    try { if (size) localStorage.setItem('pt-text-size', size); else localStorage.removeItem('pt-text-size'); } catch (e) {}
  }
  each(sizeButtons, function (b) {
    b.addEventListener('click', function () { applySize(b.getAttribute('data-size')); });
  });
  applySize(root.getAttribute('data-size') || '');

  /* ---------- Archive: one year at a time ---------- */

  var panels = document.querySelectorAll('.year-panel');
  var chips = document.querySelectorAll('.yr');

  function isVisible(el) {
    var r = el.getBoundingClientRect();
    return r.top >= 0 && r.top < window.innerHeight * 0.6;
  }

  function showYear(year, scroll) {
    var panel = document.getElementById('year-' + year);
    if (!panel) return false;
    each(panels, function (p) { p.classList.toggle('is-active', p === panel); });
    each(chips, function (c) {
      var on = c.getAttribute('data-year') === String(year);
      c.classList.toggle('is-active', on);
      if (on) c.setAttribute('aria-current', 'true'); else c.removeAttribute('aria-current');
    });
    if (scroll && !isVisible(panel)) panel.scrollIntoView({ behavior: 'smooth', block: 'start' });
    return true;
  }

  document.addEventListener('click', function (e) {
    var link = e.target.closest('a[data-year]');
    if (!link) return;
    e.preventDefault();
    var year = link.getAttribute('data-year');
    if (showYear(year, true) && window.history && history.replaceState) history.replaceState(null, '', '#year-' + year);
  });

  function fromHash() {
    var m = /^#year-(\d{4})$/.exec(location.hash);
    if (m) showYear(m[1], true);
  }
  window.addEventListener('hashchange', fromHash);
  fromHash();

  /* ---------- PardesTimes TV ----------
   YouTube's real player sits under our cover. The cover lets clicks pass through, so one click
   lands on YouTube's own player and starts the video (browsers block "autoplay" started from our page).
   The cover fades out once YouTube reports the video is playing. */

  var player = document.getElementById('tv-player');
  var facade = player && player.querySelector('.tv-facade');
  var facadeImg = facade && facade.querySelector('img');
  var nowTitle = document.getElementById('tv-now-title');
  var nowWhen = document.getElementById('tv-now-when');
  var ambient = document.getElementById('tv-ambient');
  var yt = null;

  function thumb(id, size) { return 'https://i.ytimg.com/vi/' + encodeURIComponent(id) + '/' + size + '.jpg'; }

  function describe(id, title, when) {
    if (ambient) ambient.style.backgroundImage = "url('" + thumb(id, 'mqdefault') + "')";
    var open = document.getElementById('tv-open');
    if (open) open.href = 'https://www.youtube.com/watch?v=' + encodeURIComponent(id);
    if (nowTitle) nowTitle.textContent = title || '';
    if (nowWhen) nowWhen.textContent = when || '';
    each(document.querySelectorAll('.tv-item'), function (item) {
      item.classList.toggle('is-playing', item.getAttribute('data-video') === id);
    });
  }

  // Fallback when YouTube's player script could not load: swap in a plain embed.
  function embed(id, title) {
    var frame = document.createElement('iframe');
    frame.src = 'https://www.youtube-nocookie.com/embed/' + encodeURIComponent(id) + '?autoplay=1&rel=0&playsinline=1';
    frame.title = title || 'PardesTimes TV video';
    frame.setAttribute('allow', 'autoplay; encrypted-media; picture-in-picture; fullscreen');
    frame.setAttribute('allowfullscreen', '');
    player.innerHTML = '';
    player.appendChild(frame);
  }

  function show(id, title, when) {
    describe(id, title, when);
    if (!yt) { embed(id, title); return; }
    player.classList.remove('is-playing');
    if (facadeImg) {
      facadeImg.onerror = function () { this.onerror = null; this.src = thumb(id, 'hqdefault'); };
      facadeImg.src = thumb(id, 'sddefault');
    }
    if (facade) facade.setAttribute('aria-label', 'Play video: ' + (title || ''));
    // Starts by itself where the browser allows it; otherwise the cover stays and one click plays it.
    yt.loadVideoById(id);
  }

  function loadYouTube() {
    if (!player || window.YT || loadYouTube.started) return;
    loadYouTube.started = true;
    window.onYouTubeIframeAPIReady = function () {
      new window.YT.Player('tv-yt', {
        host: 'https://www.youtube-nocookie.com',
        videoId: player.getAttribute('data-first'),
        playerVars: { rel: 0, playsinline: 1, modestbranding: 1 },
        events: {
          onReady: function (e) { yt = e.target; player.classList.add('is-ready'); },
          onStateChange: function (e) {
            var S = window.YT.PlayerState;
            if (e.data === S.PLAYING || e.data === S.BUFFERING) player.classList.add('is-playing');
          }
        }
      });
    };
    var s = document.createElement('script');
    s.src = 'https://www.youtube.com/iframe_api';
    document.head.appendChild(s);
  }

  // Refresh from the public channel feed. Keep the last known programs when YouTube is unavailable.
  var videoSelected = false;
  var feedReady = fetch('/api/tv').then(function (r) { return r.json(); }).then(function (videos) {
    if (videos.length !== 6 || videoSelected || loadYouTube.started) return;
    each(document.querySelectorAll('.tv-item'), function (item, index) {
      var v = videos[index];
      var title = v.title.replace(/&apos;/g,"'").replace(/&quot;/g,'"').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&amp;/g,'&');
      var when = new Date(v.date).toLocaleDateString('en-US', {dateStyle:'medium',timeZone:'UTC'});
      item.dataset.video=v.id;
      item.dataset.title=title;
      item.dataset.when=when;
      item.href='https://www.youtube.com/watch?v='+v.id;
      item.querySelector('.tv-title').textContent=title;
      item.querySelector('.tv-when').lastChild.textContent=when;
      item.querySelector('img').src=thumb(v.id,'mqdefault');
      if(index===0){
        describe(v.id,title,when);
        player.dataset.first=v.id;
        facade.dataset.video=v.id;
        facade.dataset.title=title;
        facade.dataset.when=when;
        facade.href=item.href;
        facade.setAttribute('aria-label','Play video: '+title);
        facadeImg.src=thumb(v.id,'hqdefault');
      }
    });
  }).catch(function(){});
  function startTV(){
    Promise.race([feedReady,new Promise(function(done){setTimeout(done,3000);})]).then(loadYouTube);
  }

  if (player) {
    // Load YouTube's player as the TV section comes near, so the page itself stays fast.
    if ('IntersectionObserver' in window) {
      var near = new IntersectionObserver(function (entries) {
        if (entries[0].isIntersecting) { near.disconnect(); startTV(); }
      }, { rootMargin: '800px 0px' });
      near.observe(player);
    } else {
      startTV();
    }

    document.addEventListener('click', function (e) {
      var link = e.target.closest('a[data-video]');
      if (!link) return;
      e.preventDefault();
      videoSelected = true;
      show(link.getAttribute('data-video'), link.getAttribute('data-title'), link.getAttribute('data-when'));
      var r = player.getBoundingClientRect();
      if (r.top < 0 || r.bottom > window.innerHeight) player.scrollIntoView({ behavior: 'smooth', block: 'center' });
    });
  }

  /* ---------- Highlight the section you are reading ---------- */

  var navLinks = document.querySelectorAll('.mainnav a[data-nav]');
  var current = '';
  function paintNav() {
    // The footer is too short to reach the middle of the screen, so the very bottom counts as Contact.
    var atBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4;
    var id = atBottom ? 'contact' : current;
    each(navLinks, function (a) { a.classList.toggle('is-current', a.getAttribute('data-nav') === id); });
  }
  if ('IntersectionObserver' in window && navLinks.length) {
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) current = entry.target.id;
      });
      paintNav();
    }, { rootMargin: '-45% 0px -50% 0px' });
    each(navLinks, function (a) {
      var section = document.getElementById(a.getAttribute('data-nav'));
      if (section) observer.observe(section);
    });
  }

  /* ---------- Back to top ---------- */

  var toTop = document.querySelector('.to-top');
  if (toTop) {
    var ticking = false;
    window.addEventListener('scroll', function () {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(function () {
        toTop.classList.toggle('is-visible', window.scrollY > 900);
        paintNav();
        ticking = false;
      });
    }, { passive: true });
  }
})();
