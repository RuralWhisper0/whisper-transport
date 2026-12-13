const refreshInterval = 5 * 60 * 1000;
const list = document.querySelector('#youtube .uploads');
const player = document.querySelector('#youtube .player');
const playerTitle = document.querySelector('#video-title');
const playerLink = document.querySelector('#youtube .videoLayout .watch');
let selected;
let lastFeed;

function play(video) {
  const url = 'https://www.youtube-nocookie.com/embed/' + video.id;
  if (player.src !== url) player.src = url;
  document.querySelector('#details').href = '/recordings/' + video.id + '.html';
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
    const response = await fetch('./videos.json?t=' + Math.floor(Date.now() / refreshInterval), {
      cache: 'no-store'
    });
    if (!response.ok) throw new Error('Upload list unavailable');
    const videos = await response.json();
    const data = JSON.stringify(videos);
    if (!Array.isArray(videos) || !videos.length || videos.some(v => !/^[a-zA-Z0-9_-]{11}$/.test(v.id) || !v.title)) throw new Error('No uploads');
    if (data === lastFeed) return;
    const buttons = videos.map(video => {
      const button = document.createElement('button');
      button.dataset.id = video.id;
      const photo = document.createElement('img');
      photo.width = 320;
      photo.height = 180;
      photo.decoding = 'async';
      photo.onerror = () => { photo.remove(); };
      photo.src = 'https://i.ytimg.com/vi/' + video.id + '/mqdefault.jpg';
      photo.alt = '';
      photo.loading = 'lazy';
      button.append(photo, document.createTextNode(video.title));
      button.onclick = () => {
        selected = video;
        play(video);
      };
      return button;
    });
    list.replaceChildren(...buttons);
    play(selected || videos[0]);
    lastFeed = data;
  } catch {
    if (!lastFeed) {
      list.textContent = 'Recent uploads could not load. Use View channel to see the full list.';
    }
  } finally {
    refreshing = false;
  }
}
refresh();
window.addEventListener('online', refresh);
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) refresh();
});
setInterval(() => {
  if (!document.hidden) refresh();
}, refreshInterval);
