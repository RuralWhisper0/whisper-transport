const mappedCount = new Set(places.flatMap(place => place.ids)).size;
document.querySelector('#map-summary').textContent =
  `${mappedCount} videos and one Instagram post across ${places.length} places. ` +
  'Tap a group to zoom in, then choose a pin. Locations are approximate. ' +
  'Some cover a whole route or region.';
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
  map.fitBounds(bounds, {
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
const recordingChoice = document.querySelector('#recording-choice');

function showRecording(id) {
  document.querySelector('#recording').textContent = archive[id];
  const evidence = document.querySelector('#evidence');
  evidence.textContent = locationEvidence[id] || '';
  evidence.hidden = !locationEvidence[id];
  const thumb = document.querySelector('#thumb');
  thumb.onerror = () => { thumb.hidden = true; };
  thumb.hidden = false;
  const link = new URLSearchParams({ place: places[select.selectedIndex].name, video: id });
  document.querySelector('#recording-link').href = './map.html?' + link;
  thumb.src = 'https://i.ytimg.com/vi/' + id + '/hqdefault.jpg';
  document.querySelector('#details').href = '/recordings/' + id + '.html';
  document.querySelector('#watch').href = 'https://www.youtube.com/watch?v=' + id;
}
recordingChoice.onchange = () => showRecording(recordingChoice.value);
const markers = places.map((place, index) => {
  select.add(new Option(place.name + " (" + place.ids.length + ")", index));
  return L.marker(points[index], {
    icon: pinIcon(false),
    title: place.name,
    alt: place.name
  }).bindTooltip(place.name).addTo(clusters).on('click', () => choose(index, true));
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
  const hasPhoto = place.name === 'Hampden Park';
  document.querySelector('#media-options').hidden = !hasPhoto;
  videosButton.textContent = 'Videos (' + place.ids.length + ')';
  showMedia(hasPhoto);
  markers.forEach((marker, i) => marker.setIcon(pinIcon(i === index)).setZIndexOffset(i === index ? 100 : 0));
  if (focus) {
    map.setView(points[index], place.zoom ?? Math.max(12, map.getZoom()), {
      animate: false
    });
    markers[index].openTooltip();
  }
  recordingChoice.replaceChildren(...place.ids.map((id, n) => new Option(n + 1 + '. ' + archive[id], id)));
  showRecording(place.ids[0]);
}
select.onchange = () => choose(Number(select.value), true);
document.querySelector('#reset').onclick = () => {
  markers.forEach(marker => marker.closeTooltip());
  overview();
};
overview();
const requested = new URLSearchParams(location.search).get('place');
const initial = places.findIndex(place => place.name === requested);
choose(initial >= 0 ? initial : places.findIndex(place => place.name === 'Hampden Park'), initial >= 0);

const requestedVideo = new URLSearchParams(location.search).get('video');
if (initial >= 0 && places[initial].ids.includes(requestedVideo)) {
  showMedia(false);
  recordingChoice.value = requestedVideo;
  showRecording(requestedVideo);
}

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
    return (!unmapped.checked || !names.length) && (title + ' ' + names.join(' ')).toLowerCase().includes(query);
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
