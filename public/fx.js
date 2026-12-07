// Motion and little moments of delight. Everything here is decoration: the pages work the same
// without it, and people who ask their system for reduced motion get the calm version.

const calm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// Panels and sections glide up as they scroll into view.
export function revealOnScroll(root = document) {
  const targets = root.querySelectorAll('main .panel, .feature, .photo-feed figure, [data-reveal]');
  if (calm() || !('IntersectionObserver' in window)) {
    return;
  }
  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-visible');
        observer.unobserve(entry.target);
      }
    }
  }, { rootMargin: '0px 0px -40px 0px' });
  targets.forEach((target, index) => {
    if (target.classList.contains('reveal')) {
      return;
    }
    target.classList.add('reveal');
    target.style.setProperty('--reveal-delay', `${Math.min(index % 6, 5) * 60}ms`);
    observer.observe(target);
  });
}

// Numbers count up from zero the first time they are shown, e.g. "4 of 7" or "120".
export function countUp(element) {
  const text = element.textContent;
  const match = text.match(/\d+/);
  if (!match || calm()) {
    return;
  }
  const target = Number(match[0]);
  const started = performance.now();
  const duration = Math.min(1200, 400 + target * 40);
  const tick = (now) => {
    const progress = Math.min(1, (now - started) / duration);
    const eased = 1 - Math.pow(1 - progress, 3);
    element.textContent = text.replace(match[0], String(Math.round(target * eased)));
    if (progress < 1) {
      requestAnimationFrame(tick);
    }
  };
  requestAnimationFrame(tick);
}

// Counts each stat number up the first time a page script fills it in.
export function watchStats(root = document) {
  for (const stat of root.querySelectorAll('.stat')) {
    const observer = new MutationObserver(() => {
      if (/[1-9]/.test(stat.textContent)) {
        observer.disconnect();
        countUp(stat);
      }
    });
    observer.observe(stat, { childList: true, characterData: true, subtree: true });
  }
}

const CONFETTI_COLOURS = ['#e8442e', '#f6b21b', '#2f7d4f', '#4fae6b', '#c2577a', '#3b6fd8'];
const CONFETTI_SHAPES = ['🌶️', '🍅', '🧄', '🌿', '🍋', '✨'];

// A burst of confetti and tiny ingredients, for logging a cook or finishing a challenge.
export function celebrate(origin = null) {
  if (calm()) {
    return;
  }
  const box = origin ? origin.getBoundingClientRect() : { left: window.innerWidth / 2, top: window.innerHeight / 2, width: 0, height: 0 };
  const x = box.left + box.width / 2;
  const y = box.top + box.height / 2;
  const layer = document.createElement('div');
  layer.className = 'confetti-layer';
  layer.setAttribute('aria-hidden', 'true');
  for (let i = 0; i < 46; i += 1) {
    const piece = document.createElement('span');
    const isEmoji = i % 5 === 0;
    piece.className = isEmoji ? 'confetti emoji' : 'confetti';
    if (isEmoji) {
      piece.textContent = CONFETTI_SHAPES[i % CONFETTI_SHAPES.length];
    } else {
      piece.style.background = CONFETTI_COLOURS[i % CONFETTI_COLOURS.length];
    }
    const angle = Math.random() * Math.PI * 2;
    const distance = 120 + Math.random() * 220;
    piece.style.left = `${x}px`;
    piece.style.top = `${y}px`;
    piece.style.setProperty('--dx', `${Math.cos(angle) * distance}px`);
    piece.style.setProperty('--dy', `${Math.sin(angle) * distance - 140}px`);
    piece.style.setProperty('--spin', `${Math.random() * 720 - 360}deg`);
    piece.style.animationDelay = `${Math.random() * 120}ms`;
    layer.appendChild(piece);
  }
  document.body.appendChild(layer);
  setTimeout(() => layer.remove(), 1800);
}

// Celebrates whenever a success message appears inside the given element.
export function celebrateOnSuccess(message) {
  if (!message) {
    return;
  }
  new MutationObserver(() => {
    if (message.classList.contains('ok') && message.textContent.trim() !== '') {
      celebrate(message);
    }
  }).observe(message, { attributes: true, attributeFilter: ['class'], childList: true });
}

// A soft ripple from wherever a button is pressed.
export function rippleButtons() {
  document.addEventListener('pointerdown', (event) => {
    const button = event.target.closest('button, .button');
    if (!button || calm() || button.disabled) {
      return;
    }
    const box = button.getBoundingClientRect();
    const ripple = document.createElement('span');
    ripple.className = 'ripple';
    ripple.style.left = `${event.clientX - box.left}px`;
    ripple.style.top = `${event.clientY - box.top}px`;
    button.appendChild(ripple);
    setTimeout(() => ripple.remove(), 600);
  });
}

// The header gets a shadow once the page scrolls, so it floats above the content.
export function stickyHeader() {
  const header = document.getElementById('site-header');
  if (!header) {
    return;
  }
  const update = () => header.classList.toggle('scrolled', window.scrollY > 8);
  update();
  window.addEventListener('scroll', update, { passive: true });
}

// Moves the hero's floating ingredients a little with the pointer, for depth.
export function parallax(container) {
  if (!container || calm()) {
    return;
  }
  const layers = container.querySelectorAll('[data-depth]');
  container.addEventListener('pointermove', (event) => {
    const box = container.getBoundingClientRect();
    const dx = (event.clientX - box.left) / box.width - 0.5;
    const dy = (event.clientY - box.top) / box.height - 0.5;
    for (const layer of layers) {
      const depth = Number(layer.dataset.depth);
      layer.style.translate = `${dx * depth * 30}px ${dy * depth * 30}px`;
    }
  });
  container.addEventListener('pointerleave', () => {
    for (const layer of layers) {
      layer.style.translate = '0 0';
    }
  });
}

// Plays a short animation again every time the element's text changes, e.g. each cooking step.
export function replayOnChange(element, className) {
  if (!element || calm()) {
    return;
  }
  new MutationObserver(() => {
    element.classList.remove(className);
    void element.offsetWidth;
    element.classList.add(className);
  }).observe(element, { childList: true, characterData: true });
}
