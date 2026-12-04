// Anything marked data-app opens the app on the server. It checks the server first: if it answers, you go straight to the app,
// and if it doesn't, the "Aduna is down" screen opens over this page with the status message and keeps retrying.
// Without JavaScript the link goes to the connecting page.
(function () {
  var APP = (window.ADUNA && ADUNA.app) || '/app';
  var HEALTH = window.ADUNA && ADUNA.health;
  var RETRY = (window.ADUNA && ADUNA.retrySeconds) || 10;

  function serverUp() {
    if (!HEALTH || !window.fetch) return Promise.resolve(true);
    var ctl = typeof AbortController === 'function' ? new AbortController() : null;
    var stop = ctl ? setTimeout(function () { ctl.abort(); }, 4000) : null;
    return fetch(HEALTH + '?t=' + Date.now(), { cache: 'no-store', signal: ctl ? ctl.signal : undefined })
      .then(function (r) { return r.ok ? r.text() : ''; })
      .then(function (t) { return t.trim() === 'ok'; })
      .catch(function () { return false; })
      .then(function (up) { if (stop) clearTimeout(stop); return up; });
  }

  var timer = null, busy = false;

  function showDown() {
    var box = document.getElementById('down');
    if (!box) { location.href = 'connect.html?go=app'; return; }
    var what = document.getElementById('down-what'), meta = document.getElementById('down-meta');
    var retry = document.getElementById('down-retry'), close = document.getElementById('down-close');

    function wait() {
      var left = RETRY;
      meta.textContent = 'Retrying connection in ' + left + '…';
      clearInterval(timer);
      timer = setInterval(function () {
        left -= 1;
        if (left <= 0) { clearInterval(timer); check(); return; }
        meta.textContent = 'Retrying connection in ' + left + '…';
      }, 1000);
    }

    function check() {
      if (busy) return;
      busy = true;
      clearInterval(timer);
      retry.disabled = true;
      meta.textContent = 'Connecting…';
      serverUp().then(function (up) {
        busy = false;
        retry.disabled = false;
        if (up) { meta.textContent = 'Connected. Opening Aduna…'; location.href = APP; return; }
        wait();
      });
    }

    what.textContent = 'The server isn’t answering yet. This page keeps trying and opens Aduna on its own.';
    if (window.AdunaStatus) AdunaStatus.load().then(function (n) { if (n && n.text) what.textContent = n.text; }).catch(function () {});
    retry.onclick = check;
    close.onclick = function () { clearInterval(timer); box.hidden = true; document.body.style.overflow = ''; };
    box.hidden = false;
    document.body.style.overflow = 'hidden';
    wait();
  }

  function wire(a) {
    a.setAttribute('href', APP);
    a.addEventListener('click', function (e) {
      if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey || e.button) return;
      e.preventDefault();
      serverUp().then(function (up) { if (up) location.href = APP; else showDown(); });
    });
  }

  // already signed in: the main buttons just open the app
  try{
    if(localStorage.getItem('aduna_in')||localStorage.getItem('aduna_token')){ // aduna_token: people who signed in before cookies existed
      document.querySelectorAll('a.go').forEach(function(a){a.textContent='Open Aduna';a.setAttribute('data-app','');});
      document.querySelectorAll('a.login').forEach(function(a){a.style.display='none'});
    }
  }catch(e){}

  document.querySelectorAll('a[data-app]').forEach(wire);
})();

// Member goal: the hero card shows how many people have joined and how far that is toward the goal.
// The numbers come from GET /api/public/members ({ count, goal }). If they can't be fetched (the server is down, say) the card just states the goal (class "off").
(function () {
  var card = document.getElementById('goal');
  if (!card) return;
  var n = document.getElementById('goal-n'), target = document.getElementById('goal-target'), fill = document.getElementById('goal-fill'),
    track = document.getElementById('goal-track'), note = document.getElementById('goal-note');
  function fmt(v) { try { return v.toLocaleString(); } catch (e) { return String(v); } }

  function show(count, goal) {
    var pct = Math.min(100, count / goal * 100);
    target.textContent = fmt(goal);
    track.setAttribute('aria-valuemax', String(goal));
    track.setAttribute('aria-valuenow', String(Math.min(count, goal)));
    fill.style.width = (count > 0 ? Math.max(pct, 1.5) : 0) + '%'; // a sliver for the first few, so the bar is never mistaken for empty
    note.textContent = count >= goal ? 'We made it. Thank you for gathering with us.' : fmt(goal - count) + ' more to reach ' + fmt(goal) + '. Come be one of them.';
    var still = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (still || count < 2) { n.textContent = fmt(count); return; }
    var t0 = null;
    (function step(t) {
      if (t0 === null) t0 = t;
      var p = Math.min(1, (t - t0) / 900);
      n.textContent = fmt(Math.round(count * (1 - Math.pow(1 - p, 3))));
      if (p < 1) requestAnimationFrame(step);
    })(performance.now());
  }

  if (!window.fetch) { card.classList.add('off'); return; }
  var ctl = typeof AbortController === 'function' ? new AbortController() : null;
  var stop = ctl ? setTimeout(function () { ctl.abort(); }, 6000) : null; // a stopped server should not leave the card blank
  fetch(ADUNA.members, { headers: { Accept: 'application/json' }, signal: ctl ? ctl.signal : undefined })
    .then(function (r) { if (!r.ok) throw new Error('members ' + r.status); return r.json(); })
    .then(function (d) {
      var count = Math.floor(Number(d && d.count)), goal = Math.floor(Number(d && d.goal));
      if (!isFinite(count) || count < 0) throw new Error('bad count');
      if (!(goal > 0)) goal = 1000;
      show(count, goal);
    })
    .catch(function () { card.classList.add('off'); })
    .then(function () { if (stop) clearTimeout(stop); });
})();

// The boards lean a little toward the pointer. Skipped on touch screens and when motion is reduced.
(function () {
  var stages = document.querySelectorAll('.stage');
  if (!stages.length || !window.matchMedia) return;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || matchMedia('(pointer: coarse)').matches) return;
  var tx = 0, ty = 0, x = 0, y = 0, raf = 0;
  function tick() {
    x += (tx - x) * 0.08;
    y += (ty - y) * 0.08;
    stages.forEach(function (s) {
      s.style.setProperty('--mx', x.toFixed(3));
      s.style.setProperty('--my', y.toFixed(3));
    });
    raf = Math.abs(tx - x) > 0.002 || Math.abs(ty - y) > 0.002 ? requestAnimationFrame(tick) : 0;
  }
  window.addEventListener('pointermove', function (e) {
    tx = e.clientX / window.innerWidth * 2 - 1;
    ty = e.clientY / window.innerHeight * 2 - 1;
    if (!raf) raf = requestAnimationFrame(tick);
  }, { passive: true });
})();
