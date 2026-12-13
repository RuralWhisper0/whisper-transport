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
      button.onclick = () => {
        selected = video;
        play(video);
      };
      return button;
    });
    list.replaceChildren(...buttons);
    play(selected || videos[0]);
  } catch {/* Keep the existing player available. */} finally {
    refreshing = false;
  }
}
refresh();
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) refresh();
});
setInterval(() => {
  if (!document.hidden) refresh();
}, refreshInterval);
