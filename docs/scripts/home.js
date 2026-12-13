try {
  const visitKey = 'whisper-transport-visited';
  if (localStorage.getItem(visitKey) === '1') {
    document.getElementById('welcome').textContent = 'Welcome back';
  } else {
    localStorage.setItem(visitKey, '1');
  }
} catch {

  // Keep the default greeting when browser storage is unavailable.
}
if ('IntersectionObserver' in window && matchMedia('(prefers-reduced-motion: no-preference)').matches) {
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (entry.isIntersecting) {
        entry.target.classList.add('arriving');
        observer.unobserve(entry.target);
      }
    }
  }, {
    threshold: 0.1
  });
  document.querySelectorAll('.sectionHead,.cardHead,.videoLayout').forEach(element => observer.observe(element));
}
const line = document.querySelector('.reading-line');
const sections = [...document.querySelectorAll('header nav a')].map(link => ({
  link,
  section: link.hash ? document.getElementById(link.hash.slice(1)) : null
})).filter(item => item.section);
let frame = 0;

function updateNavigation() {
  frame = 0;
  const distance = document.documentElement.scrollHeight - window.innerHeight;
  const progress = distance > 0 ? Math.min(1, Math.max(0, window.scrollY / distance)) : 0;
  line.style.transform = 'scaleX(' + progress + ')';
  const threshold = document.querySelector('header').offsetHeight + 28;
  const active = progress === 1 ? sections.at(-1) : sections.filter(item => item.section.getBoundingClientRect().top <= threshold).pop();
  for (const item of sections) {
    if (item === active) {
      item.link.setAttribute('aria-current', 'location');
    } else {
      item.link.removeAttribute('aria-current');
    }
  }
}

function scheduleNavigation() {
  if (!frame) frame = requestAnimationFrame(updateNavigation);
}
window.addEventListener('scroll', scheduleNavigation, {
  passive: true
});
window.addEventListener('resize', scheduleNavigation);
window.addEventListener('pageshow', scheduleNavigation);
if ('ResizeObserver' in window) new ResizeObserver(scheduleNavigation).observe(document.body);
scheduleNavigation();
