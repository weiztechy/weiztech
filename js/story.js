// Turns scrolling into film time and switches the texts. The 3D itself lives in js/world.
const root = document.documentElement, film = document.getElementById('film'), stage = film.querySelector('.stage'), canvas = film.querySelector('canvas');
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const [opening, solved, services, steps] = ['.opening', '.solved', '.services', '.steps'].map(s => film.querySelector(s));
const serviceButtons = $$('button', services), stepItems = $$('li', steps), dock = document.querySelector('.dock');
const reduced = matchMedia('(prefers-reduced-motion: reduce)'), motionButton = document.getElementById('motion');
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

let wantsStill = false; try { wantsStill = localStorage.getItem('weiztech-still') === '1'; } catch {}
const still = () => wantsStill || reduced.matches;

// Scroll length of each part of the film, in screen heights.
let lengths, total, screenH = 1, width = 0, world = null, shown = 0, target = 0, frame = 0, lastTime = 0, lastDrawn = -1, idle = 0, ratio = 1, visible = true, slow = 0;
function measure() {
  const phone = innerWidth <= 820 || innerWidth < innerHeight;
  lengths = still() ? [1.1, ...Array(6).fill(.42), .5, .5, .5] : phone ? [1.8, ...Array(6).fill(.54), .75, .85, 1] : [2.2, ...Array(6).fill(.68), .85, .95, 1.1];
  total = lengths.reduce((a, b) => a + b, 0);
  film.style.setProperty('--film', (total + 1.15).toFixed(2)); screenH = stage.offsetHeight || innerHeight;
}
function timeAt(y) { let s = Math.max(0, (y - film.offsetTop) / screenH); for (let i = 0; i < lengths.length; i++) { if (s <= lengths[i]) return i + s / lengths[i]; s -= lengths[i]; } return lengths.length; }
function scrollFor(T) { let s = 0; const n = Math.floor(T); for (let i = 0; i < Math.min(n, lengths.length); i++) s += lengths[i]; return film.offsetTop + (s + (lengths[n] || 0) * (T - n)) * screenH; }
/** Still mode shows one settled picture per step instead of moving. */
function settle(T) { if (T < .5) return 0; if (T <= 1.12) return 1; return Math.min(10, Math.floor(T - .22) + 1) - .02; }

function showText(T) {
  const on = (el, yes) => { if (el.classList.contains('on') !== yes) el.classList.toggle('on', yes); };
  const quiet = still();
  on(opening, T < (quiet ? .5 : .16)); on(solved, T > .9 && T < (quiet ? 1.12 : 1.08)); on(services, T >= 1.12 && T < 7.12); on(steps, T >= 7.3);
  const s = clamp(Math.floor(T - .22) - 1, 0, 5); serviceButtons.forEach((b, i) => { if (b.getAttribute('aria-expanded') !== String(i === s)) b.setAttribute('aria-expanded', i === s); });
  const k = clamp(Math.floor(T - .3) - 7, 0, 2); stepItems.forEach((li, i) => on(li, i === k));
  const tone = T < .88 ? 'berry' : T < 7.28 ? 'paper' : 'green'; if (root.dataset.tone !== tone) root.dataset.tone = tone;
}
function onScroll() {
  target = timeAt(scrollY);
  const inFilm = scrollY < film.offsetTop + film.offsetHeight - 68; root.classList.toggle('in-film', inFilm && root.classList.contains('film-on'));
  const contact = document.getElementById('kontakt').getBoundingClientRect();
  dock.classList.toggle('off', (inFilm && target < .15 && root.classList.contains('film-on')) || contact.top < innerHeight * .75);
  markMenu(inFilm); wake();
}
const menuLinks = $$('.menu a[href^="#"]'), marks = ['preise', 'ueber-uns', 'faq', 'kontakt'].map(id => document.getElementById(id));
function markMenu(inFilm) {
  let id = '';
  if (inFilm && root.classList.contains('film-on')) id = target >= 7.3 ? 'ablauf' : target >= 1.12 ? 'leistungen' : '';
  else marks.forEach(m => { if (m.getBoundingClientRect().top < innerHeight * .4) id = m.id; });
  menuLinks.forEach(a => { if (a.hash === `#${id}`) a.setAttribute('aria-current', 'location'); else a.removeAttribute('aria-current'); });
}

function wake() { idle = 0; if (!frame && world && visible && !document.hidden) { lastTime = performance.now(); frame = requestAnimationFrame(tick); } }
function tick(now) {
  frame = 0; const dt = Math.min(.1, (now - lastTime) / 1000); lastTime = now; idle += dt;
  const goal = still() ? settle(target) : target;
  if (still() || Math.abs(goal - shown) > 1.6) shown = goal; else shown += (goal - shown) * (1 - Math.exp(-dt * 8));
  if (Math.abs(goal - shown) < .0004) shown = goal;
  const pulse = !still() && shown < .6 && idle < 9; // the tangle sways a little
  if (shown !== lastDrawn || pulse) {
    world.render(shown, still() ? .6 : now / 1000); lastDrawn = shown; showText(shown);
    slow = dt > .04 ? slow + 1 : Math.max(0, slow - .5); // below 25 pictures a second: lower the resolution
    if (slow > 24 && ratio > .9) { ratio = Math.max(.9, ratio * .8); slow = 0; world.resize(stage.offsetWidth, stage.offsetHeight, ratio); world.render(shown, now / 1000); } // resizing clears the canvas
  }
  if (visible && !document.hidden && (shown !== goal || pulse)) frame = requestAnimationFrame(tick);
}
function resize() {
  const before = target, changed = innerWidth !== width; width = innerWidth; measure();
  if (world) { world.resize(stage.offsetWidth, stage.offsetHeight, ratio); lastDrawn = -1; }
  if (changed && before > 0 && before < 10 && root.classList.contains('film-on')) scrollTo({ top: scrollFor(before), behavior: 'instant' });
  onScroll();
}

const PLACE = { start: 0, inhalt: 0, leistungen: 1.92, ablauf: 7.92 };
/** Near targets scroll smoothly; far ones cut, so nobody has to sit through the whole film. */
function go(y, focus) {
  const far = Math.abs(y - scrollY) > innerHeight * 1.6, jump = () => { scrollTo({ top: y, behavior: 'instant' }); if (world) { shown = target = timeAt(y); world.render(still() ? settle(shown) : shown, .6); lastDrawn = -1; } onScroll(); showText(still() ? settle(target) : target); };
  if (still()) jump();
  else if (far && document.startViewTransition) document.startViewTransition(jump);
  else if (far) jump(); else scrollTo({ top: y, behavior: 'smooth' });
  if (focus) { if (!focus.hasAttribute('tabindex')) focus.setAttribute('tabindex', '-1'); focus.focus({ preventScroll: true }); }
}
function goToHash(hash, focus = true) {
  const id = hash.slice(1), el = id && document.getElementById(id); if (!el) return false;
  if (id in PLACE && root.classList.contains('film-on')) go(scrollFor(PLACE[id]), focus ? el : null);
  else go(el.getBoundingClientRect().top + scrollY, focus ? el : null);
  return true;
}
document.addEventListener('click', e => {
  const a = e.target.closest('a[href^="#"]'); if (!a || e.ctrlKey || e.metaKey || e.shiftKey) return;
  if (goToHash(a.hash)) { e.preventDefault(); history.pushState(null, '', a.hash === '#start' ? location.pathname : a.hash); }
});
addEventListener('popstate', () => { if (location.hash) goToHash(location.hash, false); });
serviceButtons.forEach((b, i) => b.addEventListener('click', () => { if (root.classList.contains('film-on')) go(scrollFor(i + 1.92)); }));

function setMotionLabel() { motionButton.textContent = still() ? 'Animationen einschalten' : 'Animationen ausschalten'; motionButton.setAttribute('aria-pressed', still()); motionButton.hidden = reduced.matches || !root.classList.contains('film-on'); }
motionButton.addEventListener('click', () => {
  const fromEnd = document.body.scrollHeight - scrollY; wantsStill = !wantsStill; try { localStorage.setItem('weiztech-still', wantsStill ? '1' : '0'); } catch {}
  measure(); scrollTo({ top: document.body.scrollHeight - fromEnd, behavior: 'instant' }); lastDrawn = -1; setMotionLabel(); onScroll();
});
reduced.addEventListener('change', () => { setMotionLabel(); resize(); });

/** No WebGL: an ordinary page with pictures. */
function plain() {
  window.WEIZTECH_FILM = 'plain'; world = null; root.classList.remove('film-on', 'in-film'); film.style.removeProperty('--film');
  if (!film.querySelector('.still')) {
    const picture = name => { const img = new Image(); img.className = 'still'; img.alt = ''; img.loading = 'lazy'; img.src = `assets/bilder/${name}.webp`; return img; };
    ['laptop', 'wlan', 'drucker', 'neu', 'daten', 'kauf'].forEach((name, i) => serviceButtons[i].closest('li').append(picture(name))); steps.append(picture('besuch'));
  }
  setMotionLabel(); onScroll();
}

window.WEIZTECH_FILM = 'loading';
measure(); width = innerWidth;
if ('scrollRestoration' in history && location.hash) history.scrollRestoration = 'manual';
if (location.hash) goToHash(location.hash, false);
addEventListener('scroll', onScroll, { passive: true });
addEventListener('resize', () => { if (innerWidth !== width || Math.abs(stage.offsetHeight - screenH) > 2) resize(); else onScroll(); });
document.addEventListener('visibilitychange', wake);
new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) wake(); }).observe(stage);
showText(still() ? settle(target) : target); setMotionLabel(); onScroll();
try {
  const { createWorld } = await import('./world/world.js');
  world = createWorld(canvas, { onLost: plain });
  const phone = Math.min(screen.width, screen.height) < 700; ratio = Math.min(devicePixelRatio || 1, phone ? 1.75 : 2);
  shown = target; world.resize(stage.offsetWidth, stage.offsetHeight, ratio);
  world.render(still() ? settle(shown) : shown, .6); canvas.classList.add('ready'); window.WEIZTECH_FILM = 'ready'; lastDrawn = -1; wake();
  // Draw every scene once in quiet moments, so none of them stutters when it first appears.
  const ahead = [1.95, 2.95, 3.95, 4.95, 5.6, 6.95, 7.95, 8.95, 9.9], later = window.requestIdleCallback || (f => setTimeout(f, 120));
  const prepare = () => { if (!world || !ahead.length) return; if (!frame) { world.render(ahead.shift(), .6); world.render(still() ? settle(shown) : shown, .6); } later(prepare); };
  setTimeout(() => later(prepare), 500);
} catch (error) { console.warn('3D nicht verfügbar:', error); plain(); }
