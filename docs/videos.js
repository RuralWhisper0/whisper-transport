const list = document.querySelector('.uploads');
const player = document.querySelector('.player');
let selected;
let lastFeed;
function play(video) {
  const url = 'https://www.youtube-nocookie.com/embed/' + video.id;
  if (player.src !== url) player.src = url;
  player.title = video.title;
  document.querySelector('#youtube h3').textContent = video.title;
  document.querySelector('.watch').href = 'https://www.youtube.com/watch?v=' + video.id;
  for (const button of list.children) button.setAttribute('aria-pressed', String(button.dataset.id === video.id));
}
async function refresh() {
  try {
    const response = await fetch('./videos.json', {cache: 'no-cache'});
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
}
refresh();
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
