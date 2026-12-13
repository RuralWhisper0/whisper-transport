(() => {
  const menu = document.getElementById('menu');
  if (menu) {
    const nav = document.getElementById('sections');
    const toggle = open => menu.setAttribute('aria-expanded', String(open));
    menu.hidden = false;
    menu.onclick = () => toggle(menu.getAttribute('aria-expanded') !== 'true');
    document.addEventListener('click', event => {
      if (!menu.contains(event.target)) toggle(false);
    });
    document.addEventListener('keydown', event => {
      if (event.key === 'Escape' && menu.getAttribute('aria-expanded') === 'true') {
        toggle(false);
        menu.focus();
      }
    });
    nav.addEventListener('focusout', event => {
      if (event.relatedTarget && !nav.contains(event.relatedTarget) && event.relatedTarget !== menu) toggle(false);
    });
  }

  const collection = document.getElementById('collection');
  if (collection) {
    const form = document.querySelector('.finder');
    const field = form.elements.q;
    const params = new URLSearchParams(location.search);
    const filters = [...document.querySelectorAll('#filters [aria-pressed]')];
    const random = document.getElementById('random');
    const tiles = [...collection.children];
    const normalise = value => value.toLowerCase().replace(/['’]/g, '').trim();
    const labels = tiles.map(tile => normalise(tile.querySelector('small').textContent + ' ' + tile.querySelector('strong').textContent));
    let kind = filters.find(b => b.textContent === params.get('type'))?.textContent || 'All';
    field.value = params.get('q') || '';
    function update() {
      const words = normalise(field.value).split(/\s+/);
      const visible = tiles.filter((tile, index) => {
        tile.hidden = !(kind === 'All' || tile.dataset.kind.split(' ').includes(kind)) ||
          !words.every(word => labels[index].includes(word));
        return !tile.hidden;
      });
      for (const button of filters) button.setAttribute('aria-pressed', String(button.textContent === kind));
      const count = visible.length;
      document.getElementById('results').textContent = count ?
        (count === tiles.length ? 'Recently uploaded · ' : '') + count + (count === 1 ? ' recording' : ' recordings') :
        'No matches. Try a shorter name or select All.';
      random.disabled = !count;
      random.onclick = () => visible[Math.floor(Math.random() * count)].click();
      const query = new URLSearchParams();
      if (field.value) query.set('q', field.value);
      if (kind !== 'All') query.set('type', kind);
      if (location.protocol.startsWith('http')) history.replaceState(null, '', location.pathname + (query.size ? '?' + query : ''));
    }
    filters.forEach(button => button.onclick = () => {
      kind = button.textContent;
      update();
    });
    form.onsubmit = event => { event.preventDefault(); update(); };
    field.oninput = update;
    update();
  }

  const share = document.getElementById('share');
  if (share) {
    share.hidden = false;
    share.onclick = async () => {
      const url = document.querySelector('link[rel=canonical]').href;
      try {
        if (navigator.share) await navigator.share({title: document.title, url});
        else {
          await navigator.clipboard.writeText(url);
          share.textContent = 'Link copied';
        }
      } catch (error) {
        if (error.name !== 'AbortError') window.prompt('Copy the recording link', url);
      }
    };
  }
  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
    navigator.serviceWorker.register('/sw.js').catch(() => console.warn('Offline page unavailable'));
  }
})();
