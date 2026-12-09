(() => {
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  let layer;
  const caps = document.createElement('style');
  caps.textContent = `.sectionHead,.cardHead{position:relative}
body > header::before,.sectionHead::before,.cardHead::before,.cover::before{
 content:"";position:absolute;top:0;left:0;right:0;height:16px;z-index:2;pointer-events:none;
 background:url("data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%22204%22%20height%3D%2216%22%20viewBox%3D%220%200%20204%2016%22%3E%3Cpath%20fill%3D%22%23c6dae7%22%20d%3D%22M0%208%20Q8%204%2017%206%20T36%207%20Q44%207%2053%203%20T75%204%20Q86%209%2094%208%20T113%206%20Q125%206%20134%202%20T158%204%20Q170%209%20180%207%20T204%208%20V16%20H0Z%22%2F%3E%3Cpath%20fill%3D%22%23fff%22%20d%3D%22M0%208%20Q8%204%2017%206%20T36%207%20Q44%207%2053%203%20T75%204%20Q86%209%2094%208%20T113%206%20Q125%206%20134%202%20T158%204%20Q170%209%20180%207%20T204%208%20V12%20Q197%2012%20188%2011%20T169%2011%20Q161%2013%20151%2010%20T134%209%20Q126%2010%20119%2012%20T98%2012%20Q88%2014%2078%2010%20T58%209%20Q48%209%2041%2011%20T22%2011%20Q12%209%200%2012Z%22%2F%3E%3C%2Fsvg%3E") repeat-x left bottom / 204px 16px;
 transform-origin:center top; animation:wt-snow-settle 20s ease-out both;
}
.sectionHead::before{top:auto;bottom:100%;transform-origin:center bottom}
@keyframes wt-snow-settle{from{transform:scaleY(.55)}to{transform:scaleY(1)}}
@media(prefers-reduced-motion:reduce){body > header::before,.sectionHead::before,.cardHead::before,.cover::before{animation:none}}`;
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

    if (december && !caps.isConnected) document.head.append(caps);
    if (!december) caps.remove();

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
