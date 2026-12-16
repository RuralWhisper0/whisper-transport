(() => {
  const form = document.querySelector('#fleet-controls');
  const area = document.querySelector('#fleet-area');
  const locationFilter = document.querySelector('#fleet-place');
  const tiles = [...document.querySelectorAll('#fleet-list .tile')];
  const params = new URLSearchParams(location.search);
  const field = name => form.elements.namedItem(name);
  const compact = value => value.replace(/[\s-]/g, '');
  const label = (count, word) => count + ' ' + word + (count === 1 ? '' : 's');
  const controls = ['class', 'operator', 'number'];
  controls.forEach(key => { field(key).value = params.get(key) || ''; });
  let selected = params.get('place') || '';
  let map, markers;

  function plot(points) {
    if (!window.L || typeof coastlines === 'undefined') {
      document.querySelector('#fleet-map').hidden = true;
      return;
    }
    if (!map) {
      map = L.map('fleet-map', { scrollWheelZoom: false, maxZoom: 13 });
      L.geoJSON(coastlines, { interactive: false, color: '#61838c', weight: 1,
        fillColor: '#31464e', fillOpacity: 1, attribution: 'Natural Earth' }).addTo(map);
      map.createPane('detail');
      L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
        minZoom: 8, maxZoom: 13, pane: 'detail',
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>'
      }).addTo(map);
      map.getPane('detail').style.zIndex = 410;
      map.getPane('detail').style.pointerEvents = 'none';
      markers = L.layerGroup().addTo(map);
    }
    map.invalidateSize();
    markers.clearLayers();
    points.forEach(p => {
      const name = document.createElement('span');
      name.textContent = p.name + ' · ' + p.count;
      L.circleMarker([p.lat, p.lon], { radius: p.name === selected ? 10 : 7,
        color: '#10171c', weight: 2, fillOpacity: 1, pane: 'markerPane',
        fillColor: p.name === selected ? '#fff' : '#ffbb49'
      }).bindTooltip(name).on('click', () => {
        selected = selected === p.name ? '' : p.name;
        refresh();
      }).addTo(markers);
    });
    const focus = selected ? points.filter(p => p.name === selected) : points;
    map.fitBounds(focus.map(p => [p.lat, p.lon]), { padding: [25, 25], maxZoom: 12, animate: false });
  }

  function refresh() {
    const number = compact(field('number').value);
    const matches = tiles.filter(tile => ['class', 'operator'].every(key =>
      !field(key).value || tile.dataset[key].split('|').includes(field(key).value)) &&
      (!number || tile.dataset.unit.split('|').some(unit => unit.startsWith(number))));
    const ids = new Set(matches.map(tile => tile.dataset.id));
    const points = (typeof places === 'undefined' ? [] : places).map(p => ({
      ...p, count: p.ids.filter(id => ids.has(id)).length
    })).filter(p => p.count).sort((a,b) => a.name.localeCompare(b.name));
    const active = points.find(p => p.name === selected);
    if (!active) selected = '';
    locationFilter.replaceChildren(new Option('All locations, including unmapped', ''),
      ...points.map(p => new Option(p.name + ' (' + p.count + ')', p.name)));
    locationFilter.value = selected;
    const visible = active ? new Set(active.ids.filter(id => ids.has(id))) : ids;
    tiles.forEach(tile => { tile.hidden = !visible.has(tile.dataset.id); });
    const units = new Set();
    matches.forEach(tile => {
      if (visible.has(tile.dataset.id)) tile.dataset.unit.split('|').forEach(unit => {
        if (unit && (!field('class').value || unit.slice(0,-3) === field('class').value) &&
            unit.startsWith(number)) units.add(unit);
      });
    });
    document.querySelector('#fleet-total').textContent = visible.size ?
      [label(visible.size,'recording'), label(units.size,'numbered train'),
        label(active ? 1 : points.length, 'mapped location')].join(' · ') :
      'No recordings found. Try clearing a filter.';
    area.hidden = !points.length;
    if (points.length) plot(points);
    const query = new URLSearchParams();
    controls.forEach(key => { if (field(key).value) query.set(key, field(key).value); });
    if (selected) query.set('place', selected);
    history.replaceState(null, '', location.pathname + (query.size ? '?' + query : ''));
  }
  form.oninput = () => { selected = ''; refresh(); };
  form.onsubmit = event => { event.preventDefault(); refresh(); };
  form.onreset = event => {
    event.preventDefault();
    controls.forEach(key => { field(key).value = ''; });
    selected = '';
    refresh();
  };
  locationFilter.onchange = () => { selected = locationFilter.value; refresh(); };
  refresh();
})();
