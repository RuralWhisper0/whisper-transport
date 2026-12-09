(() => {
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  let layer;
  let timer;

  function updateSnow() {
    clearTimeout(timer);
    const now = new Date();
    // Both UK seasonal boundaries (1 December and 1 January) fall in GMT.
    const december = now.getUTCMonth() === 11;
    const nextBoundary = december
      ? Date.UTC(now.getUTCFullYear() + 1, 0, 1)
      : Date.UTC(now.getUTCFullYear(), 11, 1);
    timer = setTimeout(updateSnow, Math.min(nextBoundary - now.getTime(), 86400000));

    if (!december || motion.matches || document.hidden) {
      layer?.remove();
      layer = null;
      return;
    }
    if (layer) return;
    layer = document.createElement('div');
    layer.className = 'seasonal-snow';
    layer.setAttribute('aria-hidden', 'true');
    layer.style.cssText = 'position:fixed;inset:0;overflow:hidden;pointer-events:none;z-index:6';
    const snowCaps = document.createElement('style');
    snowCaps.textContent = `
      .sectionHead, .cardHead { position: relative; }
      body > header::after, .sectionHead::before, .cardHead::before {
        content: '';
        position: absolute;
        pointer-events: none;
        left: 0;
        right: 0;
        height: 9px;
        z-index: 1;
        background: linear-gradient(#f5faff, #cad9dd);
        clip-path: polygon(0 70%, 3% 50%, 7% 58%, 11% 28%, 15% 12%, 19% 34%, 25% 42%, 31% 78%, 39% 90%, 48% 64%, 52% 51%, 57% 66%, 65% 86%, 73% 60%, 78% 31%, 83% 19%, 88% 38%, 95% 53%, 100% 75%, 100% 100%, 0 100%);
        transform-origin: bottom;
        animation: wt-snow-settle 20s ease-out both;
      }
      body > header::after, .sectionHead::before { bottom: 0; }
      .cardHead::before { top: 0; }
      @keyframes wt-snow-settle {
        from { transform: scaleY(.5); opacity: .9; }
        to { transform: scaleY(1); opacity: .94; }
      }
    `;
    layer.append(snowCaps);
    document.body.append(layer);
    const count = Math.min(42, Math.max(16, Math.round(innerWidth / 26)));
    for (let i = 0; i < count; i++) {
      const flake = document.createElement('i');
      const size = 2 + Math.random() * 3;
      const duration = 8000 + Math.random() * 9000;
      const drift = Math.round(Math.random() * 64 - 32);
      flake.style.cssText = 'position:absolute;top:-6px;background:white;border-radius:50%';
      Object.assign(flake.style, {
        left: Math.random() * 100 + '%',
        width: size + 'px',
        height: size + 'px',
        opacity: String(0.32 + Math.random() * 0.46)
      });
      layer.append(flake);
      flake.animate([
        { transform: 'translate(0,0)' },
        { transform: 'translate(' + drift + 'px,50vh)' },
        { transform: 'translate(' + drift / 2 + 'px,calc(100vh + 12px))' }
      ], { duration, iterations: Infinity, delay: -Math.random() * duration });
    }
  }
  motion.addEventListener('change', updateSnow);
  document.addEventListener('visibilitychange', updateSnow);
  window.addEventListener('pageshow', updateSnow);
  updateSnow();
})();
