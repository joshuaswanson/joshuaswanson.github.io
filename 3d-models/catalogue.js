import { models } from './models.js';

const TURN_SECONDS = 0.22;
const isStill = matchMedia('(prefers-reduced-motion: reduce)').matches;
const isTouch = matchMedia('(hover: none)').matches;
const isPortrait = () => innerWidth < innerHeight;
const title = document.title;
const mix = (from, to, share) => from + (to - from) * share;
const make = (tag, properties, ...children) => {
  const element = Object.assign(document.createElement(tag), properties);
  element.append(...children);
  return element;
};

class Card {
  constructor(model) {
    const { id, name, url, ink, centre = '50% 50%', zoom = 1.3, resting = 0.5 } = model;
    this.model = { turns: [0, 1], viewerFacing: resting, ...model, resting };
    this.facing = this.goal = resting;
    this.video = make('video', { muted: true, playsInline: true });
    const poster = make('img', { src: `turntables/${id}.jpg`, alt: '', loading: 'lazy' });
    this.link = make('a', { className: 'card', href: url ?? `#${id}` }, make('div', { className: 'picture' }, poster, this.video), make('h2', { textContent: name }));
    this.link.style.setProperty('--ink', ink);
    this.link.style.setProperty('--centre', centre);
    this.link.style.setProperty('--zoom', zoom);
    if (!isTouch) this.link.addEventListener('pointerenter', () => this.load());
    this.link.addEventListener('pointermove', ({ clientX }) => this.follow(clientX));
    this.link.addEventListener('pointerleave', () => shown || this.turnTo(isTouch ? this.facingAt(scrolledAcross()) : resting));
  }

  /** Seeking needs range requests, which simple file servers lack, so the whole film is fetched first. */
  async load() {
    if (this.isRequested) return;
    this.isRequested = true;
    const film = await fetch(`turntables/${isTouch ? 'phone/' : ''}${this.model.id}.mp4`).then((response) => response.blob());
    if (!this.isRequested) return;
    this.video.addEventListener('seeked', () => this.video.classList.add('ready'), { once: true });
    this.video.addEventListener('loadeddata', () => this.turn(), { once: true });
    this.video.preload = 'auto';
    this.video.src = URL.createObjectURL(film);
    this.video.load();
  }

  /** Phones can only hold a few films at once. */
  unload() {
    this.isRequested = false;
    this.video.classList.remove('ready');
    URL.revokeObjectURL(this.video.src);
    this.video.removeAttribute('src');
    this.video.load();
  }

  facingAt(across) {
    const { resting, turns: [rightmost, leftmost] } = this.model;
    return across < 0.5 ? mix(leftmost, resting, across * 2) : mix(resting, rightmost, across * 2 - 1);
  }

  follow(clientX) {
    if (isStill || shown) return;
    const { left, width } = this.link.getBoundingClientRect();
    this.turnTo(this.facingAt(Math.min(1, Math.max(0, (clientX - left) / width))));
  }

  turnTo(goal) {
    this.goal = goal;
    this.turn();
  }

  turn() {
    if (this.isTurning || this.video.readyState < 2) return;
    this.isTurning = true;
    let before = performance.now();
    const step = (now) => {
      if (this.video.readyState < 1) {
        this.isTurning = false;
        return;
      }
      const seconds = Math.min(Math.max(now - before, 0) / 1000, 0.1);
      before = now;
      this.facing = mix(this.facing, this.goal, 1 - Math.exp(-seconds / TURN_SECONDS));
      const isThere = Math.abs(this.goal - this.facing) < 0.002;
      if (isThere) this.facing = this.goal;
      if (isThere || !this.video.seeking) this.video.currentTime = this.facing * (this.video.duration - 0.02);
      this.isTurning = !isThere;
      if (!isThere) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }
}

const cards = new Map(models.map((model) => [model.id, new Card(model)]));
const more = make('li', { className: 'more', textContent: 'More coming' });
document.querySelector('ul').append(...[...cards.values()].map(({ link }) => make('li', {}, link)), more);

const SCREENS_PER_SWING = 1.6;
const scrolledAcross = () => 0.5 + 0.5 * Math.sin((2 * Math.PI * scrollY) / (innerHeight * SCREENS_PER_SWING));

if (isTouch && !isStill) {
  const inSight = new Set();
  const sight = new IntersectionObserver((entries) => {
    for (const { target, isIntersecting } of entries) {
      const card = [...cards.values()].find(({ link }) => link === target);
      if (isIntersecting) {
        inSight.add(card);
        card.load();
      } else if (inSight.delete(card) && card !== shown) card.unload();
    }
  }, { rootMargin: '25%' });
  for (const { link } of cards.values()) sight.observe(link);
  addEventListener('scroll', () => {
    if (shown) return;
    for (const card of inSight) card.turnTo(card.facingAt(scrolledAcross()));
  }, { passive: true });
}

const plain = (text) => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim();
document.querySelector('.search input').addEventListener('input', ({ target }) => {
  const words = plain(target.value).split(/\s+/);
  let found = 0;
  more.hidden = words[0] !== '';
  for (const { link, model } of cards.values()) {
    const isMatch = words.every((word) => plain(model.name).includes(word));
    link.parentElement.hidden = !isMatch;
    found += isMatch;
  }
  document.querySelector('[role=status]').textContent = found ? '' : `No models match “${target.value.trim()}”`;
  scrollTo(0, 0);
});

let shown = null;
let viewer = null;

function openViewer({ id, name, ready, hides, portrait }) {
  const view = isPortrait() ? portrait?.view ?? '' : '';
  const frame = make('iframe', { title: name, src: `models/${id}/index.html${view}` });
  viewer = frame;
  frame.addEventListener('load', () => {
    const page = frame.contentDocument;
    frame.contentWindow.addEventListener('keydown', leaveOnEscape);
    if (hides) page.head.append(make('style', { textContent: `${hides} { display: none !important }` }));
    const reveal = () => {
      if (viewer !== frame) return;
      if (!page.querySelector(ready)) return requestAnimationFrame(reveal);
      frame.classList.add('ready');
      document.body.classList.remove('loading');
      frame.focus();
    };
    reveal();
  });
  document.body.append(frame);
}

async function closeViewer() {
  const frame = viewer;
  viewer = null;
  if (!frame) return;
  const wasVisible = frame.classList.contains('ready');
  frame.classList.add('leaving');
  if (wasVisible) await new Promise((done) => setTimeout(done, 250));
  frame.remove();
}

async function reshape(card, change) {
  if (!document.startViewTransition) return change();
  card.link.classList.add('moving');
  await document.startViewTransition(change).finished.catch(() => {});
  card.link.classList.remove('moving');
}

const play = document.querySelector('.play');

function offer(game) {
  play.hidden = !game;
  if (!game) return;
  play.href = game.url;
  play.querySelector('img').src = game.logo;
  play.querySelector('img').alt = game.name;
}

function arrange(card, isOpen) {
  const { body } = document;
  card.link.classList.toggle('open', isOpen);
  body.classList.toggle('loading', isOpen);
  document.querySelector('main').inert = isOpen;
  offer(isOpen ? card.model.game : null);
  document.title = isOpen ? card.model.name : title;
  if (!isOpen) {
    delete body.dataset.model;
    card.link.focus({ preventScroll: true });
    return;
  }
  body.dataset.model = card.model.id;
  body.style.setProperty('--ink', card.model.ink);
}

const wanted = () => {
  const card = cards.get(location.hash.slice(1));
  return card && !card.model.url ? card : null;
};
let isSettling = false;

async function settle() {
  if (isSettling) return;
  isSettling = true;
  while (shown !== wanted()) {
    if (shown) {
      const card = shown;
      await closeViewer();
      card.turnTo(card.model.resting);
      await reshape(card, () => arrange(card, false));
      shown = null;
    } else {
      const card = shown = wanted();
      card.load();
      card.turnTo((isPortrait() && card.model.portrait?.viewerFacing) || card.model.viewerFacing);
      await reshape(card, () => arrange(card, true));
      if (shown === wanted()) openViewer(card.model);
    }
  }
  isSettling = false;
}

function leaveOnEscape({ key }) {
  if (key === 'Escape' && shown) location.hash = 'all';
}

addEventListener('hashchange', settle);
addEventListener('keydown', leaveOnEscape);
settle();
