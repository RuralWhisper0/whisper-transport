(() => {
  const motion = matchMedia('(prefers-reduced-motion: reduce)');

  // All artwork is decorative and uses only local SVG shapes.
  const repeat = (n, fn) => Array.from({
    length: n
  }, (_, i) => fn(i)).join('');
  const dot = (x, y, r, fill) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`;
  const star = '<path fill="#ffdc74" d="M0-9 2-3 9-3 3 1 5 8 0 4-5 8-3 1-9-3-2-3Z"/>';
  const hat = `<svg class="winter-hat" viewBox="-14 -16 48 26">
    <path fill="#cb2534" d="M-10 3Q-5-22 18-10L29 2 16-1 14 6Z"/>
    <path fill="#f34843" d="M-9 3Q-2-14 16-10Q1-9 0 3Z"/>
    <rect x="-13" width="31" height="7" rx="3" fill="white"/>${dot(28, 3, 4.5, 'white')}</svg>`;
  const partyCap = `<svg aria-hidden="true" class="party-cap" viewBox="0 0 52 42">
    <g transform="rotate(-12 25 32)">
      <path fill="#26495a" stroke="#ffc86f" stroke-width="1.6" d="M10 33 23 5 38 33Z"/>
      <path stroke="#f8c66b" stroke-width="3" d="m17 19 10-5m-14 14 18-8"/>
      <path fill="#ecc779" d="M8 32q14 3 32-1l1 4q-19 5-34 1Z"/>
      ${dot(23, 5, 3, '#ffdd97')}
    </g>
    <g class="party-sparkler">
      <path d="m34 34 8-14" stroke="#dcb674" stroke-width="1.5"/>
      ${dot(42, 20, 1.8, '#ffecb2')}
      ${repeat(8, i => `<g transform="rotate(${i * 45} 42 20)"><path class="spark-tip" style="--offset:-${i * .41}s" d="M42 16v-4" stroke="${i % 2 ? '#ffca6d' : '#fff1c5'}" stroke-linecap="round"/></g>`)}
    </g></svg>`;
  const tree = `<svg class="winter-tree" viewBox="-18 -55 36 56">
    <path stroke="#99603b" stroke-width="4" d="M0 0v-9"/>
    <path fill="#1d735a" d="M0-32-16-6Q0-1 16-6Z"/>
    <path fill="#2b9067" d="M0-37-13-15Q0-10 13-15Z"/>
    <path fill="#38a879" d="M0-45-10-24Q0-20 10-24Z"/>
    <g class="winter-lit">${repeat(9, i => dot((i % 2 ? 1 : -1) * (10 - i) * .87, -8 - i * 3, 1.6, i % 3 ? '#fffbd3' : '#ff534d'))}
    <g transform="translate(0 -45) scale(.75)">${star}</g></g></svg>`;

  function garland() {
    const height = t => 5 + 172 * t * (1 - t);
    const greens = ['#092c25', '#104c39', '#1b644a', '#327354', '#538662'];
    // Group needles by colour to keep the branch count small.
    const paths = greens.map(() => '');
    for (let x = 0; x < 260; x += 3) {
      for (let i = 0; i < 9; i++) {
        const length = 10 + Math.random() * 18;
        const angle = Math.random() * 2.9 - 1.45;
        const dx = Math.round(length * Math.cos(angle)) * (x < 130 ? 1 : -1);
        const dy = Math.round(length * Math.sin(angle));
        paths[(i + x) % 5] += `M${x} ${Math.round(height(x / 260))}l${dx} ${dy} 0 2Z`;
      }
    }
    const pine = paths.map((d, i) => `<path fill="${greens[i]}" d="${d}"/>`).join('');
    const bow = `<g transform="translate(0 12) scale(.8)">
      <path d="M0 0Q-39-28-35 6Q-33 24 0 2Q33 24 35 6Q39-28 0 0M0 0L-23 36-10 31-7 42 0 9 9 42 12 31 24 36Z" fill="#b01c2b" stroke="#e84541"/>
      ${dot(0, 3, 7, 'url(#wt-red)')}</g>`;
    return repeat(4, k => `<svg viewBox="0 0 260 128" preserveAspectRatio="none">
      ${k === 0 ? `<defs>
        <radialGradient id="wt-red" cx=".32" cy=".28" r=".76"><stop stop-color="#ff9185"/><stop offset=".44" stop-color="#db1b2e"/><stop offset="1" stop-color="#600619"/></radialGradient>
        <radialGradient id="wt-gold" cx=".32" cy=".28" r=".76"><stop stop-color="#fffee1"/><stop offset=".44" stop-color="#efad36"/><stop offset="1" stop-color="#8f4610"/></radialGradient>
        <radialGradient id="wt-glow"><stop stop-color="#fff1a0"/><stop offset=".26" stop-color="#ffb23c" stop-opacity=".6"/><stop offset="1" stop-color="#ff9e19" stop-opacity="0"/></radialGradient>
        <g id="wt-pine">${pine}</g></defs>` : ''}
      <path d="M0 5q130 86 260 0" stroke="#113b2d" stroke-width="21" fill="none"/>
      <use href="#wt-pine"/>
      ${repeat(3, j => `<g class="winter-bulbs" style="animation-delay:-${k * .7 + j * 1.3}s">${repeat(8, i => {
      const x = (3 * i + j) * 11 + 3,
        y = height(x / 260) + Math.random() * 19 - 8;
      return dot(x, y, 17, 'url(#wt-glow)') + dot(x, y, 1.8 + Math.random(), '#fffbd3');
    })}</g>`)}
      ${[.23, .5, .77].map((t, i) => `<g transform="translate(${260 * t} ${height(t)})">
        <g class="winter-swing" style="animation-delay:-${k + i * 1.6}s">
        <path stroke="#ffe1a3" d="M0 0V${i === 1 ? 42 : 28}"/>
        ${i === 1 ? `<g transform="translate(0 51) scale(1.55)">${dot(0, 0, 20, 'url(#wt-glow)')}${star}</g>` : `<path stroke="#efb645" stroke-width="6" d="M0 25v6"/>${dot(0, 38, 10, i ? 'url(#wt-gold)' : 'url(#wt-red)')}${dot(-4, 34, 2, '#fff6d1')}`}
        </g></g>`).join('')}
      ${bow}<g transform="translate(260 0)">${bow}</g></svg>`);
  }

  function railway() {
    const wheel = (x, size) => `<g transform="translate(${x} ${-size})">
      <g class="winter-wheel" style="animation-duration:${size * .065}s">
      ${dot(0, 0, size, '#bbc3bb')}${dot(0, 0, size - 1.5, '#a41e29')}
      <path stroke="#552523" stroke-width="2" d="M0 -${size}v${size * 2}M-${size} 0h${size * 2}"/>
      ${dot(0, 0, 2, '#ffcc61')}</g></g>`;
    return `<span class="winter-express"><svg viewBox="-318 -120 340 120">
      ${repeat(2, i => `<g transform="translate(${-207 - 102 * i} 0)">
        <path d="M0-15h106" stroke="#626d74" stroke-width="5"/>
        <rect x="2" y="-41" width="97" height="29" rx="3" fill="${i ? '#a12629' : '#16644d'}"/>
        <rect y="-44" width="101" height="5" rx="3" fill="#dbedea"/>
        ${repeat(6, j => `<rect x="${8 + 14 * j}" y="-36" width="10" height="13" rx="2" fill="#ffdf86"/>`)}
        <path d="M3-19h95" stroke="#ffbb49" stroke-width="2"/>
        ${[14, 26, 75, 87].map(x => wheel(x, 7)).join('')}</g>`)}
      <rect x="-103" y="-56" width="36" height="41" rx="4" fill="#b5242d"/>
      <path d="M-107-57h44" stroke="#efefe8" stroke-width="5"/>
      <rect x="-97" y="-50" width="21" height="16" rx="3" fill="#ffdf86"/>
      <path d="M-87-50v16" stroke="#8a3b18" stroke-width="2"/>
      <path d="M-50-49v12" stroke="#ffbb49" stroke-width="12"/>
      <path d="M-21-60v23" stroke="#35464a" stroke-width="11"/>
      <path d="M-30-60h17" stroke="#ffbb49" stroke-width="5"/>
      <rect x="-70" y="-42" width="61" height="26" rx="6" fill="#16664e"/>
      <path d="M-103-17H0" stroke="#db3937" stroke-width="6"/>
      ${repeat(10, i => dot(-98 + i * 9, -29, 1.9, '#fffbd3'))}
      ${[-85, -60, -35].map(x => wheel(x, 11)).join('')}${wheel(-14, 7)}
      <path class="winter-rod" d="M-86-11h53" stroke="#eed6a7" stroke-width="3"/>
      ${dot(-4, -32, 24, 'url(#wt-glow)')}${dot(-4, -32, 4, '#fffbd3')}
      <g transform="translate(-21 -66)">${repeat(9, i => `<circle class="winter-puff" r="5" fill="#e1eceb" style="animation-delay:-${i * .15}s"/>`)}</g>
    </svg></span>`;
  }
  let observer;

  function decorate(active) {
    if (active === document.body.classList.contains('festive')) return;
    document.body.classList.toggle('festive', active);
    if (!active) {
      observer?.disconnect();
      document.querySelectorAll('[data-winter]').forEach(el => el.remove());
      return;
    }
    function add(parent, markup, name = '') {
      const el = document.createElement('span');
      el.dataset.winter = '';
      el.setAttribute('aria-hidden', 'true');
      el.className = name;
      el.innerHTML = markup;
      parent.append(el);
      return el;
    }
    add(document.querySelector('.brand'), hat, 'winter-cap');
    add(document.querySelector('.cover'), garland(), 'winter-garland');
    document.querySelectorAll('.sectionHead h2').forEach(h => add(h, tree, 'winter-fir'));
    const track = add(document.querySelector('main'), railway(), 'winter-track');
    if ('IntersectionObserver' in window) {
      observer = new IntersectionObserver(([entry]) => {
        track.classList.toggle('passing', entry.isIntersecting);
      });
      observer.observe(track);
    } else track.classList.add('passing');
  }

  const replay = new URLSearchParams(location.search).get('replay') === 'midnight';
  const replayStart = Date.now();
  if (replay) {
    const exit = document.createElement('a');
    exit.href = '/history.html'; exit.textContent = 'End midnight replay';
    document.querySelector('#departure-board').after(exit);
  }
  function seasonClock() {
    return replay ? new Date(Date.UTC(2026,11,31,23,59,50) + Date.now() - replayStart) : new Date();
  }
  let snow;
  let snowTarget = 0;
  let sky;
  let seasonTimer;
  let burstTimer;
  let phase = '';
  let sequence = 0;

  function makeLayer(name) {
    const layer = document.createElement('div');
    layer.className = name;
    layer.setAttribute('aria-hidden', 'true');
    document.body.append(layer);
    return layer;
  }

  function updateSnow(density, animate) {
    snowTarget = Math.ceil(Math.min(96, Math.max(36, innerWidth / 13)) * density);
    if (!animate) {
      snow?.remove();
      snow = null;
      return;
    }
    if (!snow && snowTarget) snow = makeLayer('seasonal-snow');
    while (snow && snow.childElementCount < snowTarget) {
      const flake = document.createElement('i');
      const size = 1.3 + Math.random() ** 2 * 5;
      const duration = 19000 - size * 1800 + Math.random() * 1500;
      const drift = Math.round(Math.random() * 64 - 32);
      Object.assign(flake.style, {
        left: Math.random() * 100 + '%', width: size + 'px', height: size + 'px',
        opacity: String(0.23 + size * 0.08)
      });
      snow.append(flake);
      const fall = flake.animate([
        {transform: 'translate(0,0)'},
        {transform: 'translate(' + drift + 'px,50vh)'},
        {transform: 'translate(' + drift / 2 + 'px,calc(100vh + 12px))'}
      ], {duration, easing: 'linear', fill: 'forwards'});
      fall.currentTime = Math.random() * duration;
      fall.onfinish = () => {
        if (flake.parentNode !== snow || !flake.isConnected) return;
        // Decide whether to release another flake only once this one is below the screen.
        if (snow.childElementCount > snowTarget) {
          flake.remove();
          if (!snow.childElementCount) {
            snow.remove();
            snow = null;
          }
        } else {
          fall.play();
        }
      };
    }
  }

  function firework(kind) {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '-86 -76 172 162');
    svg.setAttribute('class', 'burst ' + kind);
    svg.style.left = (22 + Math.random() * 56) + '%';
    svg.style.top = (18 + Math.random() * 24) + '%';
    svg.style.color = kind === 'starburst' ? (sequence % 2 ? '#abdfff' : '#ffb6c5') : '#ffce79';
    const count = kind === 'willow' ? 17 : 14;
    svg.innerHTML = repeat(count, i => {
      const angle = i * Math.PI * 2 / count;
      const x = Math.sin(angle);
      const y = Math.cos(angle);
      if (kind === 'ring') return dot(x * 55, y * 55, 2.4, 'currentColor');
      if (kind === 'starburst') {
        const length = i % 2 ? 45 : 64;
        return '<path pathLength="100" d="M0 0 L' + x * length + ' ' + y * length + '"/>';
      }
      // Wider branches droop at the edges, with shorter trails in the centre.
      const spread = (i / (count - 1) - .5) * 2;
      const tip = spread * 69;
      const height = 45 + (1 - Math.abs(spread)) * 39;
      return '<path pathLength="100" d="M0 0 Q' + tip + ' ' + -height +
        ' ' + tip * 1.04 + ' ' + (22 + 33 * Math.abs(spread)) + '"/>';
    });
    const trail = document.createElement('span');
    trail.className = 'rising-spark';
    trail.style.left = svg.style.left; trail.style.top = svg.style.top;
    sky.append(trail, svg);
    setTimeout(() => trail.remove(), 680);
    const embers = repeat(7, i => {
      const angle = i * Math.PI * 2 / 7;
      return `<rect class="pixel-ember" x="${37*Math.sin(angle)}" y="${37*Math.cos(angle)}" width="2.5" height="2.5" fill="currentColor"/>`;
    });
    svg.insertAdjacentHTML('beforeend', embers);
    setTimeout(() => svg.remove(), kind === 'willow' ? 4350 : 3500);
  }

  function launch() {
    const now = seasonClock();
    const mix = phase === 'eve' ? (now.getTime() - Date.UTC(now.getUTCFullYear(), 11, 31, 21)) / 10800000 : 1;
    const shapes = phase === 'eve' ? ['starburst', 'ring', 'starburst'] : ['willow', 'starburst', 'ring'];
    const kind = mix < .4 ? 'starburst' : shapes[sequence % shapes.length];
    firework(kind);
    sequence++;
    burstTimer = setTimeout(launch, 22000 - 15000 * mix);
  }

  function updateWinter() {
    clearTimeout(seasonTimer);
    const now = seasonClock();
    const year = now.getUTCFullYear();
    const month = now.getUTCMonth();
    const day = now.getUTCDate();
    const nextDay = Date.UTC(year, month, day + 1);
    const start = Date.UTC(year, 11, 31, 21);
    const midnight = Date.UTC(year, 0, 1);
    const eve = month === 11 && day === 31 && now >= start;
    const newYear = month === 0 && day === 1;
    // Reveal the 2027 Instagram special at UK midnight; retire it with the New Year effects.
    const special = document.getElementById('new-year-feature');
    if (special) special.hidden = !(year === 2027 && newYear);
    const christmas = month === 11 && day < 30;
    decorate(christmas);
    const brand = document.querySelector('.brand');
    const party = (month === 11 && day === 31) || newYear;
    brand.classList.toggle('party-night', party);
    if (party && !brand.querySelector('.party-cap')) {
      brand.insertAdjacentHTML('beforeend', partyCap);
    } else if (!party) {
      brand.querySelector('.party-cap')?.remove();
    }
    brand.classList.toggle('sparklers-lit', (eve || newYear) && !motion.matches && !document.hidden && !document.documentElement.classList.contains('effects-paused'));
    let nextCheck = month === 11 && day === 31 && !eve ? start : nextDay;
    let density = month === 11 ? 1 : 0;
    if (eve) {
      density = 1 - .88 * ((now - start) / 10800000);
      nextCheck = Math.min(nextDay, now.getTime() + 60000);
    } else if (newYear && now - midnight < 12000) {
      density = .12 * (1 - (now - midnight) / 12000);
      nextCheck = Math.min(midnight + 12000, now.getTime() + 1000);
    }
    const board = document.getElementById('departure-board');
    const until = nextDay - now;
    const elapsed = now - midnight;
    board.hidden = !(eve || (newYear && elapsed < 30000));
    if (!board.hidden) {
      let message = '00:00 · New Year Special · On time';
      if (eve && until <= 60000) {
        message = '00:00 · New Year Special · ' + Math.ceil(until/1000) + 's';
        nextCheck = Math.min(nextDay, now.getTime() + 1000);
      } else if (newYear) {
        message = elapsed < 8000 ? '00:00 · Happy New Year!' : '00:00 · First departure of ' + year + ' · On time';
        nextCheck = Math.min(nextCheck, midnight + (elapsed < 8000 ? 8000 : 30000));
      } else nextCheck = Math.min(nextCheck, nextDay - 60000);
      board.textContent = message;
    }
    const animate = !motion.matches && !document.hidden && !document.documentElement.classList.contains('effects-paused');
    updateSnow(density, animate);
    const nextPhase = animate && (eve || newYear) ? (eve ? 'eve' : 'new-year') : '';
    if (nextPhase !== phase) {
      clearTimeout(burstTimer);
      if (!nextPhase) {
        sky?.remove();
        sky = null;
      }
      phase = nextPhase;
      sequence = 0;
      if (phase) {
        if (!sky) sky = makeLayer('seasonal-fireworks');
        launch();
      }
    }
    seasonTimer = setTimeout(updateWinter, Math.max(1, nextCheck - seasonClock().getTime()));
  }
  window.addEventListener('seasonal-preferences', updateWinter);
  motion.addEventListener('change', updateWinter);
  document.addEventListener('visibilitychange', updateWinter);
  window.addEventListener('pageshow', updateWinter);
  updateWinter();
})();
