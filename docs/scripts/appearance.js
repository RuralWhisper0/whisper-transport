(() => {
  const root = document.documentElement;
  const device = matchMedia('(prefers-color-scheme: light)');
  function read(key) {
    try { return localStorage.getItem(key); } catch { return null; }
  }
  let choice = read('wt-appearance') || 'platform';
  let paused = read('wt-pause-effects') === 'true';
  function apply() {
    root.dataset.theme = choice === 'device' ? (device.matches ? 'daylight' : 'platform') : choice;
    root.classList.toggle('effects-paused', paused);
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.content = ({daylight:'#f8f5ee', midnight:'#06090b'})[root.dataset.theme] || '#10171c';
    window.dispatchEvent(new Event('seasonal-preferences'));
  }
  apply();
  device.addEventListener('change', apply);
  document.addEventListener('DOMContentLoaded', () => {
    const host = document.querySelector('#sections') || document.querySelector('header nav') || document.querySelector('header');
    if (!host) return;
    const button = document.createElement('button');
    button.type = 'button'; button.className = 'appearance-button'; button.textContent = 'Appearance';
    const dialog = document.createElement('dialog');
    dialog.className = 'appearance-dialog'; dialog.setAttribute('aria-labelledby','appearance-title');
    dialog.innerHTML = '<h2 id="appearance-title">Appearance</h2><label>Colour scheme <select><option value="platform">Night Platform</option><option value="midnight">Midnight</option><option value="daylight">Daylight</option><option value="device">Use device setting</option></select></label><label><input type="checkbox"> Pause seasonal effects</label><button type="button">Done</button>';
    const select = dialog.querySelector('select'), toggle = dialog.querySelector('input');
    function controls() { select.value = choice; toggle.checked = paused; }
    controls();
    dialog.onchange = () => {
      choice = select.value; paused = toggle.checked;
      try { localStorage.setItem('wt-appearance', choice); localStorage.setItem('wt-pause-effects', String(paused)); } catch {}
      apply();
    };
    window.addEventListener('storage', () => {
      choice = read('wt-appearance') || 'platform'; paused = read('wt-pause-effects') === 'true'; controls(); apply();
    });
    const dropdown = document.createElement('details');
    dropdown.className = 'settings-menu';
    const trigger = document.createElement('summary');
    trigger.textContent = 'Menu';
    dropdown.append(trigger);
    const compact = matchMedia('(max-width: 1150px)');
    function placeControl() {
      dropdown.open = false;
      if (host.id === 'sections' && compact.matches) {
        host.append(button);
        dropdown.remove();
      } else {
        dropdown.append(button);
        host.append(dropdown);
      }
    }
    placeControl();
    compact.addEventListener('change', placeControl);
    document.addEventListener('click', event => {
      if (!dropdown.contains(event.target)) dropdown.open = false;
    });
    dropdown.addEventListener('keydown', event => {
      if (event.key === 'Escape') { dropdown.open = false; trigger.focus(); }
    });
    document.body.append(dialog);
    button.onclick = () => { dropdown.open = false; dialog.showModal(); };
    dialog.querySelector('button').onclick = () => dialog.close();
    dialog.addEventListener('close', () => {
      if (button.getClientRects().length) button.focus();
      else if (dropdown.isConnected) trigger.focus();
      else document.querySelector('#menu')?.focus();
    });
  });
})();
