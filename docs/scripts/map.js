document.querySelector('#archive-heading').textContent = 'Browse all ' + Object.keys(archive).length + ' uploads';
const map = L.map('map', {
  minZoom: 4,
  maxZoom: 13,
  scrollWheelZoom: false
});
L.geoJSON(coastlines, {
  interactive: false,
  style: {
    color: '#61838c',
    weight: 1,
    fillColor: '#31464e',
    fillOpacity: 1
  },
  attribution: 'Map: Natural Earth'
}).addTo(map);
const detailPane = map.createPane('streetDetail');
detailPane.style.zIndex = 420;
detailPane.style.pointerEvents = 'none';
const streetTiles = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
  pane: 'streetDetail',
  minZoom: 8,
  maxZoom: 13,
  attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>'
}).addTo(map);
const tileNotice = document.querySelector('#tile-notice');
let failedTile = false;
streetTiles.on('loading', () => { failedTile = false; });
streetTiles.on('tileerror', () => {
  failedTile = true;
  tileNotice.hidden = map.getZoom() < 8;
});
streetTiles.on('load', () => { tileNotice.hidden = !failedTile || map.getZoom() < 8; });
map.on('zoomend', () => { if (map.getZoom() < 8) tileNotice.hidden = true; });
const select = document.querySelector('#location');
const points = places.map(place => [place.lat, place.lon]);
const bounds = L.latLngBounds(points);

function overview() {
  map.fitBounds(visible.length ? L.latLngBounds(visible.map(i => points[i])) : bounds, {
    padding: [28, 28]
  });
}

function pinIcon(active) {
  return L.divIcon({
    className: active ? 'pin active' : 'pin',
    iconSize: [36, 36],
    iconAnchor: [18, 18]
  });
}
const clusters = L.markerClusterGroup({
  maxClusterRadius: 32,
  disableClusteringAtZoom: 12,
  showCoverageOnHover: false,
  iconCreateFunction: group => L.divIcon({
    className: 'cluster',
    html: String(group.getChildCount()),
    iconSize: [36, 36]
  })
}).addTo(map);
const dates = typeof uploadDays === 'undefined' ? {} : uploadDays;
const years = [...new Set(Object.values(dates).map(d => d.slice(0, 4)))].sort().reverse();
const year = document.querySelector('#year');
const visits = document.querySelector('#visits');
const params = new URLSearchParams(location.search);
year.add(new Option('All years', 'all'));
years.forEach(y => year.add(new Option(y, y)));
year.value = years.includes(params.get('year')) ? params.get('year') : 'all';
visits.value = ['new','return'].includes(params.get('visits')) ? params.get('visits') : 'all';
const firstYears = places.map(p => p.ids.map(id => dates[id]).filter(Boolean).sort()[0]?.slice(0,4));
const inYear = id => year.value === 'all' || dates[id]?.startsWith(year.value);
let visible = [];
function viewQuery(place, video) {
  const query = new URLSearchParams();
  if (year.value !== 'all') query.set('year', year.value);
  if (visits.value !== 'all') query.set('visits', visits.value);
  if (place) query.set('place', place);
  if (video) query.set('video', video);
  return query.toString();
}
function remember(video) {
  const query = viewQuery(places[Number(select.value)]?.name, video);
  history.replaceState(null, '', location.pathname + '?' + query);
  try { localStorage.setItem('wt-last-map', query); } catch {}
}
const recordingChoice = document.querySelector('#recording-choice');

function showRecording(id) {
  document.querySelector('#recording').textContent = archive[id];
  const evidence = document.querySelector('#evidence');
  evidence.textContent = locationEvidence[id] || '';
  evidence.hidden = !locationEvidence[id];
  const thumb = document.querySelector('#thumb');
  thumb.onerror = () => { thumb.hidden = true; };
  thumb.hidden = false;
  const link = viewQuery(places[Number(select.value)].name, id);
  document.querySelector('#recording-link').href = './map.html?' + link;
  thumb.src = 'https://i.ytimg.com/vi/' + id + '/hqdefault.jpg';
  document.querySelector('#details').href = '/recordings/' + id + '.html';
  document.querySelector('#watch').href = 'https://www.youtube.com/watch?v=' + id;
}
recordingChoice.onchange = () => { showRecording(recordingChoice.value); remember(recordingChoice.value); };
const markers = places.map((place, index) => {

  return L.marker(points[index], {
    icon: pinIcon(false),
    title: place.name,
    alt: place.name
  }).bindTooltip(place.name).on('click', () => choose(index, true));
});
const photosButton = document.querySelector('#photos');
const videosButton = document.querySelector('#videos');

function showMedia(photos) {
  document.querySelector('#photos-panel').hidden = !photos;
  document.querySelector('#videos-panel').hidden = photos;
  photosButton.setAttribute('aria-pressed', String(photos));
  videosButton.setAttribute('aria-pressed', String(!photos));
}
photosButton.onclick = () => showMedia(true);
videosButton.onclick = () => showMedia(false);

function choose(index, focus) {
  const place = places[index];
  select.value = String(index);
  const ids = place.ids.filter(inYear).sort((a,b) => (dates[b] || '').localeCompare(dates[a] || ''));
  const timeline = document.querySelector('#timeline div');
  timeline.replaceChildren();
  let lastYear;
  for (const id of ids) {
    const y = dates[id]?.slice(0,4) || 'Date unconfirmed';
    if (lastYear !== y) {
      const heading = document.createElement('h3'); heading.textContent = y;
      timeline.append(heading); lastYear = y;
    }
    const link = document.createElement('a'); link.href = '/recordings/' + id + '.html';
    link.textContent = archive[id]; timeline.append(link);
  }
  const hasPhoto = place.name === 'Hampden Park' && year.value === 'all';
  document.querySelector('#media-options').hidden = !hasPhoto;
  videosButton.textContent = 'Videos (' + ids.length + ')';
  showMedia(hasPhoto);
  markers.forEach((marker, i) => marker.setIcon(pinIcon(i === index)).setZIndexOffset(i === index ? 100 : 0));
  if (focus) {
    map.setView(points[index], place.zoom ?? Math.max(12, map.getZoom()), {
      animate: false
    });
    markers[index].openTooltip();
  }
  recordingChoice.replaceChildren(...ids.map((id, n) => new Option(n + 1 + '. ' + archive[id], id)));
  showRecording(ids[0]);
  if (focus) remember(ids[0]);
}
select.onchange = () => choose(Number(select.value), true);
document.querySelector('#reset').onclick = () => {
  markers.forEach(marker => marker.closeTooltip());
  overview();
};
function applyView(name, video, focus) {
  const reviewYear = year.value === 'all' ? years[0] : year.value;
  if (reviewYear) {
    const review = document.querySelector('#year-review');
    review.href = '/years/' + reviewYear + '/'; review.textContent = reviewYear + ' in review';
  }
  visits.disabled = year.value === 'all';
  if (visits.disabled) visits.value = 'all';
  visible = places.flatMap((p,i) => p.ids.some(inYear) && (visits.value === 'all' ||
    (visits.value === 'new' ? firstYears[i] === year.value : firstYears[i] < year.value)) ? [i] : []);
  clusters.clearLayers(); select.replaceChildren();
  for (const i of visible) {
    clusters.addLayer(markers[i]);
    select.add(new Option(places[i].name + ' (' + places[i].ids.filter(inYear).length + ')', i));
  }
  document.querySelector('#map-summary').textContent = Object.keys(archive).filter(inYear).length + ' uploads · ' +
    new Set(visible.flatMap(i => places[i].ids.filter(inYear))).size + ' recordings on the map · ' + visible.length + ' places';
  for (const id of ['timeline','videos-panel','photos-panel','media-options']) document.getElementById(id).hidden = !visible.length;
  document.querySelector('#surprise').disabled = !visible.length;
  overview();
  const index = visible.find(i => places[i].name === name);
  if (visible.length) {
    choose(index ?? visible[0], focus && index !== undefined);
    if (index !== undefined && places[index].ids.includes(video) && inYear(video)) {
      showMedia(false); recordingChoice.value = video; showRecording(video); if (focus) remember(video);
    }
  }
  document.querySelectorAll('#year-chart button').forEach(b => b.setAttribute('aria-pressed', b.dataset.year === year.value));
}
function changeYear() {
  applyView(places[Number(select.value)]?.name, null, false);
  history.replaceState(null, '', location.pathname + '?' + viewQuery());
  limit = 24; listUploads();
}
year.onchange = visits.onchange = changeYear;
document.querySelector('#surprise').onclick = () => choose(visible[Math.floor(Math.random()*visible.length)], true);
document.querySelector('#copy-view').onclick = async () => {
  const q = viewQuery(select.value ? places[Number(select.value)].name : null,
    !document.querySelector('#videos-panel').hidden ? recordingChoice.value : null);
  const url = new URL('?' + q, location.href).href;
  try { await navigator.clipboard.writeText(url); document.querySelector('#copy-view').textContent = 'Link copied'; }
  catch { window.prompt('Copy this map link', url); }
};
const counts = years.map(y => Object.values(dates).filter(d => d.startsWith(y)).length);
years.forEach((y,i) => {
  const button = document.createElement('button');
  button.dataset.year = y; button.textContent = y + ' · ' + counts[i] + ' uploads';
  button.style.setProperty('--bar', (100 * counts[i] / Math.max(...counts)) + '%');
  button.onclick = () => {year.value = y; changeYear();};
  document.querySelector('#year-chart').append(button);
});
applyView(params.get('place') || 'Hampden Park', params.get('video'), params.has('place'));

if (location.hash === '#archive-heading') {
  document.querySelector('#archive').open = true;
}

// A recording can appear at several places in the archive.
const placeNames = new Map();
for (const place of places) {
  for (const id of place.ids) {
    if (!placeNames.has(id)) placeNames.set(id, []);
    placeNames.get(id).push(place.name);
  }
}
const search = document.querySelector('#archive-search');
const unmapped = document.querySelector('#unmapped');
const more = document.querySelector('#more');
let limit = 24;

function listUploads() {
  const query = search.value.trim().toLowerCase();
  const matches = Object.entries(archive).filter(([id, title]) => {
    const names = placeNames.get(id) || [];
    return inYear(id) && (!unmapped.checked || !names.length) && (title + ' ' + names.join(' ')).toLowerCase().includes(query);
  });
  const rows = matches.slice(0, limit).map(([id, title]) => {
    const item = document.createElement('li'),
      link = document.createElement('a'),
      location = document.createElement('small');
    link.href = '/recordings/' + id + '.html';
    link.textContent = title;
    location.textContent = (placeNames.get(id) || ['Location pending']).join(' · ');
    item.append(link, location);
    return item;
  });
  document.querySelector('#archive-list').replaceChildren(...rows);
  document.querySelector('#archive-status').textContent = matches.length ? 'Showing ' + rows.length + ' of ' + matches.length + ' uploads' : 'No matching uploads';
  more.hidden = rows.length === matches.length;
}
for (const [input, event] of [[search, 'input'], [unmapped, 'change']]) input.addEventListener(event, () => {
  limit = 24;
  listUploads();
});
more.onclick = () => {
  limit += 24;
  listUploads();
};
listUploads();
