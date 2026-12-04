// Angled boards: they lean a few degrees and shift a few pixels with the mouse, then settle back.
// This only writes --mx and --my (-1..1) on #boards; boards.css turns them into small, per-board shifts.
// Off for touch screens, for people who asked for reduced motion, and while the boards are off screen.
(function () {
  var stage = document.getElementById('boards');
  if (!stage || !window.matchMedia) return;
  var fine = matchMedia('(hover: hover) and (pointer: fine)');
  var calm = matchMedia('(prefers-reduced-motion: reduce)');
  var tx = 0, ty = 0, cx = 0, cy = 0, raf = 0, seen = true;

  function allowed() { return fine.matches && !calm.matches; }
  function set() { stage.style.setProperty('--mx', cx.toFixed(4)); stage.style.setProperty('--my', cy.toFixed(4)); }

  function tick() {
    raf = 0;
    cx += (tx - cx) * 0.08;
    cy += (ty - cy) * 0.08;
    set();
    if (seen && (Math.abs(tx - cx) > 0.0005 || Math.abs(ty - cy) > 0.0005)) raf = requestAnimationFrame(tick);
  }
  function kick() { if (!raf && seen) raf = requestAnimationFrame(tick); }

  window.addEventListener('pointermove', function (e) {
    if (e.pointerType === 'touch' || !allowed()) return;
    tx = (e.clientX / window.innerWidth - 0.5) * 2;
    ty = (e.clientY / window.innerHeight - 0.5) * 2;
    kick();
  }, { passive: true });

  // cursor leaves the window: ease back to rest
  document.documentElement.addEventListener('mouseleave', function () { tx = 0; ty = 0; kick(); });

  // reduced motion switched on, or a touch-only device: drop to rest straight away
  function rest() { if (!allowed()) { tx = ty = cx = cy = 0; set(); } }
  if (fine.addEventListener) { fine.addEventListener('change', rest); calm.addEventListener('change', rest); }

  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (en) { seen = en[0].isIntersecting; if (seen) kick(); }).observe(stage);
  }
})();
