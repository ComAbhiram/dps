// Theme 2 (home-2.html). The page is one school day: the learning journey is a pinned scene in
// which one child grows from Early Years to Senior Years while the sun crosses the sky.
// Everything is visible and usable without this file; it only adds the choreography.

const clamp = (v, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
const smooth = (t) => t * t * (3 - 2 * t);
const mix = (a, b, t) => a + (b - a) * t;

const STEP = 0.2;        // scroll share per stage
const HOLD = 0.42;       // part of each step in which the scene rests on a stage
const END = [0.8, 0.94]; // the four ages gather in one line

// Scroll progress (0 to 1) to position along the four stages (0 to 3) and the closing line-up (0 to 1).
export function growState(p) {
  const raw = clamp(p, 0, 1) / STEP;
  const i = Math.min(3, Math.floor(raw));
  const s = i === 3 ? 3 : i + smooth(clamp((raw - i - HOLD) / (1 - HOLD)));
  return { s, end: smooth(clamp((p - END[0]) / (END[1] - END[0]))) };
}

// Where the toy plane flies, in % of the scene, by scroll position counted in stages.
const RELEASE = 0.24; // she lets go
const COURSE = [[0.75, 52, 16], [1, 57, 12], [1.45, 82, 9], [1.97, 42, 17], [2.45, 80, 9], [2.97, 18, 18], [4, 33, 13]];
function course(raw) {
  if (raw <= COURSE[0][0]) return COURSE[0].slice(1);
  const n = COURSE.findIndex(([at]) => at >= raw);
  if (n < 0) return COURSE.at(-1).slice(1);
  const [a, b] = [COURSE[n - 1], COURSE[n]];
  const t = smooth((raw - a[0]) / (b[0] - a[0]));
  // One loop-the-loop on the way into Middle Years and one into Senior Years
  const loop = clamp((raw % 1 - 0.5) / 0.45) * Math.PI * 2 * (raw > 1 && raw < 3);
  return [mix(a[1], b[1], t) + Math.sin(loop) * 6, mix(a[2], b[2], t) - (1 - Math.cos(loop)) * 4];
}

function initGrow({ gsap, ScrollTrigger }) {
  const root = document.querySelector('[data-grow]');
  if (!root) return;
  const stage = root.querySelector('.t2-grow__stage');
  const ages = [...root.querySelectorAll('.t2-age')].map((el) => ({
    el,
    word: el.querySelector('.t2-age__word'),
    child: el.querySelector('.t2-age__child'),
    text: el.querySelector('.t2-age__text'),
    anchor: el.querySelector('.t2-age__anchor'),
  }));
  const links = [...root.querySelectorAll('.t2-grow__ruler a')];
  const end = root.querySelector('.t2-grow__end');
  const props = [...root.querySelectorAll('.t2-prop')].map((el) => ({
    el, at: +el.dataset.at, x: +el.dataset.x, speed: +el.dataset.speed, rise: +(el.dataset.rise || 0), strip: el.classList.contains('t2-prop--strip'),
  }));
  const [sun, stars, ruler, ground] = ['.t2-grow__sun', '.t2-grow__stars', '.t2-grow__ruler', '.t2-grow__ground'].map((q) => root.querySelector(q));
  const plane = root.querySelector('.t2-plane');
  const trail = root.querySelector('.t2-flight path');
  const girl = ages[0].child.querySelector('img');
  const heldPlane = girl.getAttribute('src');
  girl.src = girl.dataset.launch; // the same photo without the plane, which flies on its own here

  // One colour per stage with a dusk colour between, so blue never turns to mud on its way to orange
  const colours = {
    'sky-a': ['#6fc4f7', '#4fb0f2', '#2f97e6', '#8fa6ee', '#ff9a5c', '#8d3f8c', '#0b1648'],
    'sky-b': ['#fff0c2', '#e2f1f0', '#c9eafe', '#ffd9d2', '#ffe08f', '#ff9f7a', '#5a62c4'],
    'ground': ['#46b36c', '#3aa662', '#2f9a58', '#6f9148', '#b0762f', '#4a2a4a', '#0a1240'],
    'blade': ['#2f9a58', '#2a8f50', '#237f47', '#54752f', '#8a5a20', '#38203c', '#1a2566'],
    'hill': ['#a5dba6', '#8ed29c', '#7ccb8f', '#a9b878', '#e09a55', '#8a4a72', '#2b3582'],
    'hill-b': ['#7ccb8f', '#69c083', '#55b574', '#8ea65c', '#c67f3c', '#6c3862', '#1d2768'],
    'far': ['#b9e2f5', '#a5d8f7', '#93cdf6', '#c3b9ea', '#f3ab86', '#a25a92', '#303b8c'],
    'lit': ['#d8f0fb', '#c9e9fc', '#c0e4fc', '#e0d6f4', '#ffd29a', '#ffd27a', '#ffd21f'],
    'lit-b': ['#8cc9ee', '#7cc0ec', '#6db7ea', '#a9a6d8', '#ffc763', '#ffcb45', '#ffd21f'],
    'wall': ['#fffdf4', '#ffffff', '#ffffff', '#fff1ee', '#ffe9cf', '#dcb3cf', '#a9b1ee'],
    'shade': ['#d5e9ee', '#cbe5f3', '#c3e0f5', '#dfd0e4', '#eeb98a', '#94608f', '#5b66ba'],
    'leaf': ['#3c9d5f', '#339557', '#2b8a4f', '#5d7a35', '#96602a', '#4d2850', '#1b2566'],
    'leaf-b': ['#5cbd7e', '#50b375', '#43a667', '#7d9447', '#b87c36', '#69386a', '#2a3682'],
    'trunk': ['#9a6a3c', '#94663a', '#8c5f36', '#87583a', '#7a4a1c', '#43233f', '#121a4e'],
    'cloud': ['#ffffff', '#ffffff', '#ffffff', '#fff3f2', '#ffe3c6', '#c98bb4', '#3a4596'],
    'ruler': ['#0b1648', '#0b1648', '#0b1648', '#0b1648', '#0b1648', '#ffffff', '#ffffff'],
  };
  // Painted straight onto the few shapes that wear each colour (class c-leaf and so on): as inherited
  // custom properties the same change restyled the whole scene on every frame.
  const wear = (name) => [...root.querySelectorAll(`.c-${name}`)].map((el) => (value) => { el.style.fill = value; });
  const sky = {};
  const paint = {
    'sky-a': [(value) => { sky.a = value; }],
    'sky-b': [(value) => { stage.style.background = `linear-gradient(${sky.a}, ${value} 88%)`; }],
    ground: [(value) => { ground.style.background = value; root.style.background = value; }],
    ruler: [(value) => { ruler.style.color = value; }],
  };
  const tone = Object.entries(colours).map(([name, list]) => [gsap.utils.interpolate(list), paint[name] || wear(name)]);

  const view = { p: 0, enter: 0, mx: 0, my: 0 }; // scroll through the scene, scroll into it, pointer (-1 to 1)
  let W; let H; let wide; let hand; let toned;
  const measure = () => {
    W = stage.clientWidth; H = stage.clientHeight; wide = window.innerWidth >= 1000; toned = null;
    props.forEach((prop) => { prop.w = prop.el.getBoundingClientRect().width; });
    const img = girl.getBoundingClientRect();
    hand = { // the plane's place in her photo: centre and width as shares of the picture
      dx: (0.804 - 0.5) * img.width,
      y: ages[0].child.offsetTop + girl.offsetTop + 0.0594 * img.height,
      scale: (0.392 * img.width) / plane.offsetWidth,
    };
  };

  const childX = (i, s, e) => mix((wide ? 66 : 50) + (i - s) * 78, (wide ? [40, 53, 68, 84] : [18, 39, 62, 85])[i], e);
  // The far world keeps drifting while a stage rests, so the scene never freezes under the wheel.
  const drift = (raw, s) => mix(s, clamp(raw, 0, 3), 0.45);

  const planeAt = (raw, s, e) => {
    let [x, y] = course(raw);
    if (e > 0) { // over the four of them and away
      x = (1 - e) ** 2 * 33 + 2 * e * (1 - e) * 50 + e * e * 90;
      y = (1 - e) ** 2 * 13 + 2 * e * (1 - e) * 34 + e * e * 9;
    }
    if (!wide) { y = 33 + (y - 11) * 0.3; x = mix(50, x, 0.78); }
    x *= W / 100; y *= H / 100;
    const off = smooth(clamp((raw - RELEASE) / 0.5));
    const hx = childX(0, s, 0) * W / 100 + hand.dx;
    return { x: mix(hx, x, off), y: mix(hand.y, y, off) - Math.sin(off * Math.PI) * H * 0.03, off };
  };
  const flight = (p) => {
    const raw = p / STEP;
    const { s, end: e } = growState(p);
    return { ...planeAt(raw, s, e), world: drift(raw, s) * 0.64 * W };
  };

  const drawPlane = (p) => {
    const now = flight(p);
    // Past positions, slid back by as much as the world has moved since: a real trail in the sky
    const points = [];
    const from = Math.max(RELEASE * STEP, p - 0.13);
    for (let q = Math.ceil(from / 0.004) * 0.004; q < p; q += 0.004) {
      const then = flight(q);
      points.push([then.x - (now.world - then.world), then.y]);
    }
    const near = points.at(-1) && Math.hypot(now.x - points.at(-1)[0], now.y - points.at(-1)[1]) > 3 ? points.at(-1) : points.at(-2);
    let angle = near ? Math.atan2(now.y - near[1], now.x - near[0]) * 180 / Math.PI : 0;
    if (p < STEP) angle = clamp(angle, -38, 20); // a throw, not a rocket
    const scale = mix(hand.scale, wide ? 0.72 : 0.42, now.off);
    plane.style.transform = `translate3d(${now.x.toFixed(1)}px, ${now.y.toFixed(1)}px, 0) translate(-50%, -50%) rotate(${((angle + 12) * clamp(now.off * 4)).toFixed(1)}deg) scale(${scale.toFixed(3)})`;
    trail.setAttribute('d', points.length > 1 ? `M${points.map((pt) => pt.map((n) => n.toFixed(1)).join(' ')).join('L')}` : '');
  };

  const render = () => {
    const { p, enter, mx, my } = view;
    const raw = p / STEP;
    const { s, end: e } = growState(p);
    if (s !== toned) {
      toned = s;
      tone.forEach(([at, wearers]) => { const value = at(s / 3); wearers.forEach((apply) => apply(value)); });
      stars.style.opacity = clamp((s - 2.35) / 0.6).toFixed(3);
    }
    // Rises on the left, stands high at midday, sets behind the hill before the stars come out.
    sun.style.transform = `translate3d(${((mix(52, 90, s / 2.6) - mx * 0.3) * W / 100).toFixed(1)}px, ${((96 - 86 * Math.sin(clamp((s + 0.45) / 3.1) * Math.PI) + (1 - enter) * 26) * H / 100).toFixed(1)}px, 0) translateX(-50%)`;
    ruler.style.opacity = (1 - e).toFixed(3);

    // Every plane of the world has its own speed: the city crawls, the leaves in front race past.
    const far = drift(raw, s);
    const aside = wide ? 0 : -31; // on phones the child stands in the middle, so things on her left move out
    props.forEach((prop) => {
      const near = prop.speed > 70;
      const x = (prop.x + (near && !prop.strip && prop.speed < 160 && prop.x < 60 ? aside : 0) + (prop.at - (near ? s : far)) * prop.speed - mx * prop.speed * 0.02 + (near && prop.at === 3 ? e * 70 * Math.sign(prop.x - 60) : 0) // make room for the line-up
      ) * W / 100 - prop.w / 2;
      const y = (1 - enter) * (8 + prop.speed * 0.22) * H / 100 - my * prop.speed * 0.0006 * H - Math.max(0, far - prop.at) * prop.rise * H / 100;
      prop.el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
    });

    const active = Math.round(s);
    ages.forEach((age, i) => {
      const d = i - s;
      const near = clamp(1.15 - Math.abs(d) * 4) * (1 - clamp(e * 3));
      age.child.style.transform = `translate3d(${(childX(i, s, e) * W / 100 - mx * 5).toFixed(1)}px, 0, 0) translateX(-50%) scale(${wide ? 1 : mix(1, 0.72, e).toFixed(3)})`;
      age.word.style.transform = `translate3d(${(W / 2 + (d * 46 - mx * 0.9) * W / 100).toFixed(1)}px, ${((1 - enter) * -14 * H / 100).toFixed(1)}px, 0) translateX(-50%)`;
      age.word.style.opacity = (clamp(1 - Math.abs(d) * 1.7) * (1 - clamp(e * 2.5))).toFixed(3);
      age.text.style.opacity = near.toFixed(3);
      age.text.style.transform = `translate3d(0, ${(d * 70).toFixed(1)}px, 0)`;
      age.text.style.pointerEvents = near > 0.5 ? 'auto' : 'none';
      if (i === active && e < 0.5) links[i].setAttribute('aria-current', 'step');
      else links[i].removeAttribute('aria-current');
    });
    end.style.opacity = clamp((e - 0.5) * 2).toFixed(3);
    end.style.pointerEvents = e > 0.5 ? 'auto' : 'none';
    drawPlane(p);
  };

  root.classList.add('is-scene');
  // Stage links (#stage-primary) land in the middle of that stage's resting stretch.
  ages.forEach((age, i) => {
    root.append(age.anchor);
    age.anchor.style.top = `calc((100% - 100vh) * ${(STEP * (i + HOLD * 0.45)).toFixed(3)} + var(--masthead-h) + 1.5rem)`;
  });
  measure();
  const trigger = ScrollTrigger.create({
    trigger: root, start: 'top top', end: 'bottom bottom',
    onUpdate: (self) => { view.p = self.progress; render(); },
    onRefresh: (self) => { measure(); view.p = self.progress; render(); },
  });
  ScrollTrigger.create({
    trigger: root, start: 'top bottom', end: 'top top',
    onUpdate: (self) => { view.enter = smooth(self.progress); render(); },
    onRefresh: (self) => { view.enter = smooth(self.progress); render(); },
  });
  [girl, plane].forEach((img) => img.addEventListener('load', () => { measure(); render(); }, { once: true }));

  const listeners = new AbortController();
  if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
    stage.addEventListener('pointermove', (event) => gsap.to(view, {
      mx: (event.clientX / W) * 2 - 1, my: (event.clientY / H) * 2 - 1, duration: 0.9, ease: 'power3.out', overwrite: true, onUpdate: render,
    }), { signal: listeners.signal });
  }
  // Faded stages stay readable to assistive tech; tabbing into one brings the scene to it.
  const bring = (el, share) => el.addEventListener('focusin', () => {
    if (Number(el.style.opacity) < 0.5) window.scrollTo({ top: trigger.start + (trigger.end - trigger.start) * share, behavior: 'instant' });
  }, { signal: listeners.signal });
  ages.forEach((age, i) => bring(age.text, STEP * (i + HOLD * 0.45)));
  bring(end, 0.97);

  // Back to four plain panels when the window becomes too small for the scene
  return () => {
    listeners.abort();
    gsap.killTweensOf(view);
    girl.src = heldPlane;
    root.classList.remove('is-scene');
    ages.forEach((age) => {
      age.el.prepend(age.anchor);
      age.anchor.removeAttribute('style');
      [age.word, age.child, age.text].forEach((el) => el.removeAttribute('style'));
    });
    [root, stage, sun, stars, ruler, ground, end].forEach((el) => el.removeAttribute('style'));
  };
}

// The school day strip: one panel open at a time, by pointer, tap or keyboard.
function initDay() {
  const strip = document.querySelector('[data-day]');
  if (!strip) return;
  const panels = [...strip.querySelectorAll('.t2-panel')];
  const open = (panel) => panels.forEach((other) => {
    other.classList.toggle('is-open', other === panel);
    other.querySelector('button').setAttribute('aria-expanded', String(other === panel));
  });
  panels.forEach((panel) => {
    panel.querySelector('button').addEventListener('click', () => open(panel));
    // pointermove, not pointerenter: scrolling under a still mouse must not undo a keyboard choice
    panel.addEventListener('pointermove', (e) => {
      if (!panel.classList.contains('is-open') && e.pointerType === 'mouse' && window.matchMedia('(min-width: 900px)').matches) open(panel);
    });
  });
  strip.classList.add('is-live');
  open(panels[0]);
}

function initDock() {
  const dock = document.querySelector('.t2-dock');
  if (!dock) return;
  const update = () => {
    const room = document.documentElement.scrollHeight - window.innerHeight;
    dock.style.setProperty('--day', room > 0 ? clamp(window.scrollY / room).toFixed(3) : 0);
  };
  window.addEventListener('scroll', update, { passive: true });
  update();
}

// Looping motion (film, hero sky, ribbon) runs only while it is on screen, and one button stops it all.
function initMotionControl() {
  const still = window.matchMedia('(prefers-reduced-motion: reduce)');
  const buttons = [...document.querySelectorAll('[data-motion]')];
  const video = document.querySelector('[data-film] video');
  let paused = still.matches;
  let filmSeen = false;
  const sync = () => {
    document.body.classList.toggle('motion-paused', paused);
    buttons.forEach((button) => { button.hidden = false; button.querySelector('span').textContent = paused ? 'Play motion' : 'Pause motion'; });
    if (!video) return;
    if (!paused && filmSeen) {
      if (!video.src) video.src = video.dataset.src; // fetched when the film comes near, not before
      video.play().catch(() => {}); // a browser may refuse (battery saver): the poster stays
    } else video.pause();
  };
  buttons.forEach((button) => button.addEventListener('click', () => { paused = !paused; sync(); }));
  still.addEventListener('change', () => { paused = still.matches; sync(); });
  if (video) new IntersectionObserver((entries) => { filmSeen = entries.at(-1).isIntersecting; sync(); }, { rootMargin: '30% 0px' }).observe(video);
  const loops = new IntersectionObserver((entries) => entries.forEach((entry) => entry.target.classList.toggle('is-near', entry.isIntersecting)));
  document.querySelectorAll('.t2-hero, .t2-ribbon').forEach((el) => loops.observe(el));
  sync();
}

export function initTheme2() {
  initDay();
  initDock();
  initMotionControl();
  const { gsap, ScrollTrigger } = window;
  if (!gsap || !ScrollTrigger) return;
  gsap.registerPlugin(ScrollTrigger);
  const mm = gsap.matchMedia();

  mm.add('(prefers-reduced-motion: no-preference) and (min-height: 520px)', () => initGrow({ gsap, ScrollTrigger }));

  mm.add('(prefers-reduced-motion: no-preference)', () => {
    // Arrival: the frame swings into place, the students step in front of it, the questions follow.
    gsap.timeline({ defaults: { ease: 'expo.out' } })
      .from('.t2-hero__accent', { rotation: -9, scale: 0.86, duration: 1.3 })
      .from('.t2-hero__campus', { scale: 0.92, duration: 1.3 }, 0.05)
      .from('.t2-hero__front img', { yPercent: 14, duration: 1.2 }, 0.1)
      .from('.t2-hero__questions li', { scale: 0.6, opacity: 0, duration: 0.8, stagger: 0.12, ease: 'back.out(1.7)', clearProps: 'scale,opacity' }, 0.55)
      .fromTo('.t2-brush', { strokeDasharray: 1, strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 0.9, ease: 'power2.inOut' }, 0.5);

    const scrub = (target, vars, trigger, start = 'top bottom', stop = 'bottom top') => gsap.to(target, {
      ease: 'none', ...vars, scrollTrigger: { trigger, start, end: stop, scrub: true },
    });
    // Depth on the way out: campus, students and questions leave at different speeds.
    scrub('.t2-hero__campus img', { yPercent: 9 }, '.t2-hero', 'top top');
    scrub('.t2-hero__depth', { yPercent: -5 }, '.t2-hero', 'top top');
    gsap.utils.toArray('.t2-hero__questions li').forEach((li, i) => scrub(li, { y: [-70, -130, -40][i] }, '.t2-hero', 'top top'));

    // The heading of the learning journey hangs in the sky while clouds pass it at their own pace.
    scrub('.t2-learning__intro', { y: 130, opacity: 0 }, '.t2-learning__intro', 'top 12%', 'bottom top');
    gsap.utils.toArray('.t2-learning__clouds i').forEach((cloud, i) => gsap.fromTo(cloud, { x: [-90, 120, -160][i], y: [120, 220, 60][i] }, {
      x: [70, -140, 120][i], y: [-120, -260, -40][i], ease: 'none', scrollTrigger: { trigger: '.t2-learning__intro', start: 'top bottom', end: 'bottom top', scrub: true },
    }));

    gsap.fromTo('.t2-school__media img', { scale: 1.18 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: '.t2-school__media', start: 'top bottom', end: 'center center', scrub: true } });
    gsap.from('.t2-school__media .t2-navycard', { x: -60, rotation: -4, duration: 1, ease: 'expo.out', scrollTrigger: { trigger: '.t2-school__media', start: 'top 45%', once: true } });

    // The handwritten half of each heading is written in, left to right
    gsap.utils.toArray('main h2 .t2-script').forEach((words) => gsap.fromTo(words, { clipPath: 'inset(-40% 100% -40% -5%)' }, {
      clipPath: 'inset(-40% -8% -40% -5%)', duration: 1.1, ease: 'power1.inOut', clearProps: 'clipPath', scrollTrigger: { trigger: words, start: 'top 82%', once: true },
    }));

    // The film's window: a slanted pane that opens to the whole screen, then the words slide apart
    const film = document.querySelector('[data-film]');
    if (film) {
      film.classList.add('is-scroll');
      const pane = film.querySelector('.t2-film__window');
      const [first, second] = film.querySelectorAll('.t2-film__title span');
      gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: film, start: 'top 65%', end: 'bottom bottom', scrub: true } })
        .fromTo(pane, { clipPath: 'polygon(24% 16%, 82% 16%, 76% 84%, 18% 84%)' }, { clipPath: 'polygon(0% 0%, 100% 0%, 100% 100%, 0% 100%)', duration: 6 }, 0)
        .fromTo(pane.firstElementChild, { scale: 1.25 }, { scale: 1, duration: 7 }, 0)
        .fromTo(first, { xPercent: -38 }, { xPercent: 0, duration: 6.5 }, 0)
        .fromTo(second, { xPercent: 38 }, { xPercent: 0, duration: 6.5 }, 0)
        .to({}, { duration: 2 });
    }

    // Rooms are uncovered by a slanted edge while the camera inside pulls back
    gsap.utils.toArray('.t2-spaces li').forEach((room, i) => {
      const from = i % 2 ? 'polygon(0% 100%, 100% 130%, 100% 130%, 0% 100%)' : 'polygon(0% -30%, 100% 0%, 100% 0%, 0% -30%)';
      const to = 'polygon(0% -30%, 100% 0%, 100% 130%, 0% 100%)';
      const trigger = { trigger: '.t2-spaces', start: 'top 82%', once: true };
      gsap.fromTo(room, { clipPath: from }, { clipPath: to, duration: 1.1, delay: i * 0.12, ease: 'expo.inOut', clearProps: 'clipPath', scrollTrigger: trigger });
      gsap.fromTo(room.querySelector('img'), { scale: 1.5 }, { scale: 1, duration: 1.6, delay: i * 0.12, ease: 'expo.out', clearProps: 'transform', scrollTrigger: { ...trigger } });
    });

    // The ribbon leans into the scroll: faster pages, faster ribbon
    const track = document.querySelector('.t2-ribbon__track');
    if (track) scrub(track, { x: () => -0.35 * window.innerWidth }, '.t2-ribbon');

    // The day strip unfolds from its first window
    gsap.from('.t2-panel', { xPercent: (i) => (window.innerWidth < 900 ? 0 : -28 * i), duration: 1.2, ease: 'expo.out', clearProps: 'transform', scrollTrigger: { trigger: '.t2-day', start: 'top 80%', once: true } });

    // News arrives like cards laid on a table
    gsap.from('.t2-news > *', { y: 90, rotation: (i) => (window.innerWidth < 900 ? 0 : [-5, 4, -4, 6][i % 4]), duration: 1, stagger: 0.12, ease: 'expo.out', clearProps: 'transform', scrollTrigger: { trigger: '.t2-news', start: 'top 85%', once: true } });

    gsap.from('.t2-values__icon', { rotation: -120, scale: 0, duration: 0.9, stagger: 0.1, ease: 'back.out(1.6)', clearProps: 'transform', scrollTrigger: { trigger: '.t2-values', start: 'top 92%', once: true } });

    gsap.fromTo('.t2-campus__photo img', { yPercent: -4 }, { yPercent: 6, ease: 'none', scrollTrigger: { trigger: '.t2-campus', start: 'top bottom', end: '50% top', scrub: true } });
    gsap.fromTo('.t2-visit__girl', { yPercent: 16 }, { yPercent: 0, duration: 1.1, ease: 'expo.out', scrollTrigger: { trigger: '.t2-visit', start: 'top 80%', once: true } });

    // Two photo reels cross each other as the page moves; every photo passes through the view.
    gsap.utils.toArray('.t2-reel').forEach((reel, i) => {
      const far = () => -Math.max(0, reel.scrollWidth - document.documentElement.clientWidth);
      gsap.fromTo(reel, { x: () => (i ? far() : 0) }, {
        x: () => (i ? 0 : far()), ease: 'none',
        scrollTrigger: { trigger: '.t2-gallery', start: 'top 85%', end: 'bottom 15%', scrub: 0.4, invalidateOnRefresh: true },
      });
    });

    gsap.from('.t2-steps__num', { scale: 0, duration: 0.6, stagger: 0.14, ease: 'back.out(2)', scrollTrigger: { trigger: '.t2-steps__list', start: 'top 85%', once: true } });
    // Tomorrow: the sun comes back up behind the closing line.
    gsap.fromTo('.t2-signoff__sun', { yPercent: 62 }, { yPercent: 0, ease: 'none', scrollTrigger: { trigger: '.t2-footer', start: 'top 90%', end: 'top 15%', scrub: true } });
    return () => film?.classList.remove('is-scroll');
  });

  // The scene makes the page taller after the browser has jumped to a #link in the address: land again.
  const target = window.location.hash.length > 1 && document.getElementById(decodeURIComponent(window.location.hash.slice(1)));
  if (target && performance.getEntriesByType('navigation')[0]?.type === 'navigate') {
    const land = () => { ScrollTrigger.refresh(); target.scrollIntoView({ behavior: 'instant' }); };
    if (document.readyState === 'complete') land();
    else window.addEventListener('load', land, { once: true });
  }

  // Keep trigger positions true when content height changes (expanders, fonts, images)
  let timer;
  let height = document.body.offsetHeight;
  new ResizeObserver(() => {
    if (Math.abs(document.body.offsetHeight - height) < 2) return;
    height = document.body.offsetHeight;
    clearTimeout(timer);
    timer = setTimeout(() => ScrollTrigger.refresh(), 200);
  }).observe(document.body);
}
