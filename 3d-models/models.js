/** A model with a `url` has its own site; the others open here. `ready` is what appears in a viewer once it has loaded; film positions run from 0 to 1. */
export const models = [
  { id: 'anglerfish', name: 'Anglerfish', ink: '#a5f3d6', centre: '50% 42%', ready: 'canvas.ready', resting: 0.62, turns: [0.4, 1], viewerFacing: 0.27, portrait: { view: '?camera=12.35,-5.09,1.48', viewerFacing: 0.62 } },
  { id: 'hamburger', name: 'Hamburger', ink: '#5f2c12', ready: '.cooking[hidden]', hides: '.menu' },
  { id: 'seagull', name: 'Seagull', ink: '#1d2b36', centre: '46% 48%', ready: 'body.ready', viewerFacing: 0.6 },
  { id: 'spymobile', name: 'Spymobile', ink: '#61f6ff', zoom: 1.12, url: 'https://joshuaswanson.github.io/spymobile/' },
  { id: 'yellow-submarine', name: 'Yellow submarine', ink: '#ffd83d', centre: '50% 60%', zoom: 1.45, ready: 'body.ready', game: { name: 'Submania', logo: 'submania.webp', url: 'https://joshuaswanson.github.io/submania/' } },
  { id: 'hotel-rooms', name: 'Hotel rooms', ink: '#fff1d6', zoom: 1, url: 'https://joshuaswanson.github.io/hotel-rooms/' },
];
