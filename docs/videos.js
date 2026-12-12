const list = document.querySelector('#youtube .uploads');
const player = document.querySelector('#youtube .player');
const playerTitle = document.querySelector('#video-title');
const playerLink = document.querySelector('#youtube .videoLayout .watch');
let selected;
let lastFeed;
function play(video) {
  const url = 'https://www.youtube-nocookie.com/embed/' + video.id;
  if (player.src !== url) player.src = url;
  player.title = video.title;
  playerTitle.textContent = video.title;
  playerLink.href = 'https://www.youtube.com/watch?v=' + video.id;
  for (const button of list.children) button.setAttribute('aria-pressed', String(button.dataset.id === video.id));
}
let refreshing = false;
async function refresh() {
  if (refreshing) return;
  refreshing = true;
  try {
    const response = await fetch('./videos.json?t=' + Math.floor(Date.now() / 300000), {cache: 'no-store'});
    if (!response.ok) return;
    const videos = await response.json();
    const data = JSON.stringify(videos);
    if (!videos.length || data === lastFeed) return;
    lastFeed = data;
    const buttons = videos.map(video => {
      const button = document.createElement('button');
      button.dataset.id = video.id;
      const photo = document.createElement('img');
      photo.src = 'https://i.ytimg.com/vi/' + video.id + '/mqdefault.jpg';
      photo.alt = '';
      photo.loading = 'lazy';
      button.append(photo, document.createTextNode(video.title));
      button.onclick = () => { selected = video; play(video); };
      return button;
    });
    list.replaceChildren(...buttons);
    play(selected || videos[0]);
  } catch { /* Keep the existing player available. */ }
  finally { refreshing = false; }
}
refresh();
document.addEventListener('visibilitychange', () => { if (!document.hidden) refresh(); });
setInterval(() => { if (!document.hidden) refresh(); }, 300000);

if ('IntersectionObserver' in window && matchMedia('(prefers-reduced-motion: no-preference)').matches) {
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (entry.isIntersecting) {
        entry.target.classList.add('arriving');
        observer.unobserve(entry.target);
      }
    }
  }, {threshold: 0.1});
  document.querySelectorAll('.sectionHead,.cardHead,.videoLayout').forEach(element => observer.observe(element));
}

const line = document.querySelector('.reading-line');
const sections = [...document.querySelectorAll('header nav a')].map(link => ({
  link, section: link.hash ? document.getElementById(link.hash.slice(1)) : null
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
    if (item === active) item.link.setAttribute('aria-current', 'location');
    else item.link.removeAttribute('aria-current');
  }
}
function scheduleNavigation() {
  if (!frame) frame = requestAnimationFrame(updateNavigation);
}
window.addEventListener('scroll', scheduleNavigation, {passive:true});
window.addEventListener('resize', scheduleNavigation);
window.addEventListener('pageshow', scheduleNavigation);
if ('ResizeObserver' in window) new ResizeObserver(scheduleNavigation).observe(document.body);
scheduleNavigation();
