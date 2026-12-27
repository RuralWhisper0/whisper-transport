try {
  const visitKey = 'whisper-transport-visited';
  if (localStorage.getItem(visitKey) === '1') {
    document.getElementById('welcome').textContent = 'Welcome back';
  } else {
    localStorage.setItem(visitKey, '1');
  }
} catch {

  // Keep the default greeting when browser storage is unavailable.
}
if ('IntersectionObserver' in window && matchMedia('(prefers-reduced-motion: no-preference)').matches) {
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (entry.isIntersecting) {
        entry.target.classList.add('arriving');
        observer.unobserve(entry.target);
      }
    }
  }, {
    threshold: 0.1
  });
  document.querySelectorAll('.sectionHead,.cardHead,.videoLayout').forEach(element => observer.observe(element));
}
const line = document.querySelector('.reading-line');
const sections = [...document.querySelectorAll('header nav a')].map(link => ({
  link,
  section: link.hash ? document.getElementById(link.hash.slice(1)) : null
})).filter(item => item.section);
let frame = 0;

function updateNavigation() {
  frame = 0;
  const distance = document.documentElement.scrollHeight - window.innerHeight;
  const progress = distance > 0 ? Math.min(1, Math.max(0, window.scrollY / distance)) : 0;
  line.style.transform = 'scaleX(' + progress + ')';
  const threshold = document.querySelector('header').offsetHeight + 28;
  const active = progress === 1 ? sections.at(-1) : sections.filter(item => item.section.getBoundingClientRect().top <= threshold).pop();
  for (const item of sections) {
    if (item === active) {
      item.link.setAttribute('aria-current', 'location');
    } else {
      item.link.removeAttribute('aria-current');
    }
  }
}

function scheduleNavigation() {
  if (!frame) frame = requestAnimationFrame(updateNavigation);
}
window.addEventListener('scroll', scheduleNavigation, {
  passive: true
});
window.addEventListener('resize', scheduleNavigation);
window.addEventListener('pageshow', scheduleNavigation);
if ('ResizeObserver' in window) new ResizeObserver(scheduleNavigation).observe(document.body);
scheduleNavigation();

async function showArchiveUpdates() {
  const updates = document.getElementById('visit-updates');
  const replay = new URLSearchParams(location.search).get('replay') === 'midnight';
  if (replay) return;
  const now = Date.now();
  let since = 0;
  try {
    const last = Number(localStorage.getItem('wt-last-visit'));
    if (last && now - last < 1800000) since = Number(sessionStorage.getItem('wt-since')) || 0;
    else { since = last; sessionStorage.setItem('wt-since', String(last)); }
    localStorage.setItem('wt-last-visit', String(now));
    const mapView = localStorage.getItem('wt-last-map');
    if (mapView && new URLSearchParams(mapView).get('place')) {
      const link = document.createElement('a');
      link.href = '/map.html?' + new URLSearchParams(mapView);
      link.textContent = 'Continue exploring ' + new URLSearchParams(mapView).get('place');
      updates.append(link); updates.hidden = false;
    }
  } catch {}
  try {
    const response = await fetch('/recording-archive.json');
    if (!response.ok) return;
    const {archive, published} = await response.json();
    const ukDate = new Intl.DateTimeFormat('en-CA', {timeZone:'Europe/London',year:'numeric',month:'2-digit',day:'2-digit'});
    const today = ukDate.format(now);
    const anniversary = document.querySelector('#anniversary');
    const recent = [];
    for (const [id,stamp] of Object.entries(published)) {
      const time = Date.parse(stamp);
      if (!archive[id] || !Number.isFinite(time)) continue;
      const date = ukDate.format(time);
      const link = document.createElement('a'); link.href = '/recordings/' + id + '.html'; link.textContent = archive[id];
      if (date < today && date.slice(5) === today.slice(5)) {
        const line = document.createElement('p'); line.append(date.slice(0,4) + ' · ', link);
        anniversary.append(line); anniversary.hidden = false;
      }
      if (since && time > since && time <= now) recent.push({time, link:link.cloneNode(true)});
    }
    if (recent.length) {
      const details = document.createElement('details'), summary = document.createElement('summary');
      summary.textContent = recent.length + (recent.length === 1 ? ' new video' : ' new videos') + ' since your last visit';
      details.append(summary);
      recent.sort((a,b)=>b.time-a.time).forEach(({link})=>{const p=document.createElement('p'); p.append(link); details.append(p);});
      updates.prepend(details); updates.hidden = false;
    }
  } catch {}
}
window.addEventListener('load', showArchiveUpdates, {once:true});
