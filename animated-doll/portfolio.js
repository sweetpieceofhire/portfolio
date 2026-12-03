const portrait = document.querySelector('.numbers-portrait > .animated-doll');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
let nearby = false;

function loadWhenNearby() {
  if (!nearby || reducedMotion.matches) return;
  observer.disconnect();
  reducedMotion.removeEventListener('change', loadWhenNearby);
  import('./index.js')
    .then(({mountAnimatedDoll}) => mountAnimatedDoll(portrait))
    .catch(error => console.warn('Animated Doll: static fallback', error));
}

const observer = new IntersectionObserver(([entry]) => {
  nearby = entry.isIntersecting;
  loadWhenNearby();
}, {rootMargin: '300px 0px'});

observer.observe(portrait);
reducedMotion.addEventListener('change', loadWhenNearby);
