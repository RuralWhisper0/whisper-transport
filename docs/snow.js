(() => {
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  let layer;
  let timer;

  let burstTimer;

  function burst() {
    const x = 12 + Math.random() * 76;
    const y = 12 + Math.random() * 25;
    const radius = Math.min(innerWidth * 0.12, 90);
    const colour = Math.random() < 0.65 ? '#ffbd55' : '#dfebf4';
    for (let i = 0; i < 24; i++) {
      const spark = document.createElement('i');
      const angle = i * Math.PI / 12;
      const distance = radius * (0.65 + Math.random() * 0.35);
      const dx = Math.cos(angle) * distance;
      const dy = Math.sin(angle) * distance;
      spark.style.cssText = 'position:absolute;width:3px;height:3px;border-radius:50%';
      Object.assign(spark.style, { left: x + '%', top: y + '%', background: colour });
      layer.append(spark);
      const animation = spark.animate([
        { transform: 'translate(0,0)', opacity: 0.7 },
        { transform: 'translate(' + dx + 'px,' + dy + 'px)', opacity: 0.8, offset: 0.65 },
        { transform: 'translate(' + dx * 1.1 + 'px,' + (dy + 14) + 'px)', opacity: 0 }
      ], { duration: 1500, easing: 'ease-out' });
      animation.onfinish = () => spark.remove();
    }
  }

  function updateSeason() {
    clearTimeout(timer);
    const now = new Date();
    // Both UK seasonal boundaries (1 December and 1 January) fall in GMT.
    const december = now.getUTCMonth() === 11;
    const newYear = now.getUTCMonth() === 0 && now.getUTCDate() === 1;
    const nextBoundary = newYear ? Date.UTC(now.getUTCFullYear(), 0, 2) : december
      ? Date.UTC(now.getUTCFullYear() + 1, 0, 1)
      : Date.UTC(now.getUTCFullYear(), 11, 1);
    timer = setTimeout(updateSeason, Math.min(nextBoundary - now.getTime(), 86400000));

    const effect = newYear ? 'fireworks' : december ? 'snow' : '';
    if (!effect || motion.matches || document.hidden || layer?.className !== 'seasonal-' + effect) {
      clearInterval(burstTimer);
      layer?.remove();
      layer = null;
    }
    if (!effect || motion.matches || document.hidden || layer) return;
    layer = document.createElement('div');
    layer.className = 'seasonal-' + effect;
    layer.setAttribute('aria-hidden', 'true');
    layer.style.cssText = 'position:fixed;inset:0;overflow:hidden;pointer-events:none;z-index:6';
    document.body.append(layer);
    if (newYear) {
      burst();
      burstTimer = setInterval(burst, 2600);
      return;
    }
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
  motion.addEventListener('change', updateSeason);
  document.addEventListener('visibilitychange', updateSeason);
  window.addEventListener('pageshow', updateSeason);
  updateSeason();
})();
