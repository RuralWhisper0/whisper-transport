const feature = document.querySelector('#youtube');
const trail = document.querySelector('#video-trail');

feature.addEventListener('click', event => {
  const link = event.target.closest('.photo, .watch');
  if (!link || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  const poster = feature.querySelector('.photo');
  if (!poster) return;
  event.preventDefault();
  const frame = document.createElement('iframe');
  frame.title = feature.querySelector('h1').textContent;
  frame.src = poster.dataset.player + '?autoplay=1';
  frame.allow = 'autoplay; fullscreen';
  frame.allowFullscreen = true;
  frame.referrerPolicy = 'strict-origin-when-cross-origin';
  poster.replaceWith(frame);
  const watch = feature.querySelector('.watch');
  const close = document.createElement('button');
  close.type = 'button';
  close.className = 'btn primary';
  close.textContent = 'Close player';
  watch.replaceWith(close);
  close.focus();
  close.addEventListener('click', () => {
    frame.replaceWith(poster);
    close.replaceWith(watch);
    watch.focus();
    refreshUploads();
  }, {once: true});
});

// Refresh the two feed sections together without interrupting an active player.
const ukDay = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Europe/London', year: 'numeric', month: '2-digit', day: '2-digit'
});
function labelUpload() {
  const stamp = feature.querySelector('.meta time');
  if (!stamp) return;
  const [day, month, year] = ukDay.format(new Date()).split('/').map(Number);
  const date = new Date(stamp.dateTime);
  const age = (Date.UTC(year, month - 1, day) - date.getTime()) / 86400000;
  const label = age === 0 ? 'today' : age === 1 ? 'yesterday' :
    date.toLocaleDateString('en-GB', {day: 'numeric', month: 'short',
      year: year === date.getUTCFullYear() ? undefined : 'numeric', timeZone: 'UTC'});
  stamp.textContent = 'Uploaded ' + label;
}
labelUpload();
let fetching = false;
let lastCheck = 0;
async function refreshUploads() {
  labelUpload();
  if (document.hidden || fetching || feature.querySelector('iframe') || Date.now() - lastCheck < 30000) return;
  fetching = true;
  try {
    const manifest = await fetch('./homepage-feed.json', {cache: 'no-cache'});
    if (!manifest.ok) return;
    const {revision} = await manifest.json();
    lastCheck = Date.now();
    if (!revision || revision === feature.dataset.revision) return;
    const response = await fetch('./', {cache: 'no-cache'});
    if (!response.ok) return;
    const page = new DOMParser().parseFromString(await response.text(), 'text/html');
    const next = page.querySelector('#youtube .photo');
    const current = feature.querySelector('.photo');
    const nextTrail = page.querySelector('#video-trail');
    if (!current || !next || !nextTrail) return;
    const greeting = next.querySelector('#welcome');
    if (greeting) greeting.textContent = current.querySelector('#welcome')?.textContent || 'Welcome';
    if (page.querySelector('#youtube').dataset.revision !== feature.dataset.revision) {
      current.replaceWith(next);
      feature.querySelector('.detail').replaceWith(page.querySelector('#youtube .detail'));
      trail.replaceChildren(...nextTrail.children);
      feature.dataset.revision = page.querySelector('#youtube').dataset.revision;
      labelUpload();
    }
  } catch {
    // The server-rendered upload list remains usable offline.
  } finally {
    fetching = false;
  }
}
window.addEventListener('online', refreshUploads);
document.addEventListener('visibilitychange', refreshUploads);
setInterval(refreshUploads, 5 * 60 * 1000);
