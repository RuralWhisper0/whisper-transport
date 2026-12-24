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
  frame.focus();
});

// Refresh the two feed sections together without interrupting an active player.
let fetching = false;
async function refreshUploads() {
  if (document.hidden || fetching || feature.querySelector('iframe')) return;
  fetching = true;
  try {
    const response = await fetch('./', {cache: 'no-cache'});
    if (!response.ok) return;
    const page = new DOMParser().parseFromString(await response.text(), 'text/html');
    const next = page.querySelector('#youtube .photo');
    const current = feature.querySelector('.photo');
    const nextTrail = page.querySelector('#video-trail');
    if (!current || !next || !nextTrail) return;
    const greeting = next.querySelector('#welcome');
    if (greeting) greeting.textContent = current.querySelector('#welcome')?.textContent || 'Welcome';
    if (current.outerHTML !== next.outerHTML || trail.innerHTML !== nextTrail.innerHTML) {
      current.replaceWith(next);
      feature.querySelector('.detail').replaceWith(page.querySelector('#youtube .detail'));
      trail.replaceChildren(...nextTrail.children);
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
