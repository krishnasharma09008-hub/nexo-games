const games = [
  {
    id: 'ninja-clash-open-world',
    title: 'Ninja Clash: Open World',
    description: 'Explore forests, mountains, rivers, villages, temples and a royal castle in a cinematic 3D adventure.',
    category: 'action',
    categoryLabel: 'Open-world adventure',
    image: 'assets/ninja-open-world-thumbnail.svg',
    imageAlt: 'Masked ninja overlooking a cinematic royal castle, mountains and an open highway',
    href: 'Ninja%20Clash%20Open%20World.html',
    featured: true,
    recentRank: 3,
    glow: 'rgba(170, 53, 242, .38)'
  },
  {
    id: 'ninja-clash',
    title: 'Ninja Clash',
    description: 'Become a legendary ninja. Fight, dodge, and survive in this fast-paced adventure.',
    category: 'action',
    categoryLabel: 'Action adventure',
    image: 'assets/ninja-clash.svg',
    imageAlt: 'Samurai facing misty Japanese mountains beneath red maple leaves',
    href: 'Ninja%20Clash%20(1).html',
    featured: true,
    recentRank: 2,
    glow: 'rgba(170, 53, 242, .27)'
  },
  {
    id: 'neon-siege',
    title: 'Neon Siege',
    description: 'Fight through waves in a futuristic neon arena. Dash, aim, and blast your way through.',
    category: 'shooter',
    categoryLabel: 'Arcade shooter',
    image: 'assets/neon-siege.svg',
    imageAlt: 'Neon-lit armored tank in a futuristic arena',
    href: 'Neon_Siege_Stages_Tank_Skins.html',
    featured: true,
    recentRank: 1,
    glow: 'rgba(27, 180, 246, .27)'
  }
];
window.NEXO_GAMES = Object.freeze(games.map((game) => Object.freeze({ ...game })));

const byId = (id) => document.getElementById(id);
const make = (tag, className, text) => {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text !== undefined) element.textContent = text;
  return element;
};

function createGameCard(game, variant) {
  const card = make('article', `game-card game-card--${variant}${game.category === 'shooter' ? ' game-card--cyan' : ''}`);
  card.dataset.gameId = game.id;
  card.dataset.category = game.category;
  card.style.setProperty('--card-glow', game.glow);

  const artLink = make('a', 'game-card__art');
  artLink.href = game.href;
  artLink.setAttribute('aria-label', `Play ${game.title}`);
  const image = make('img');
  image.src = game.image;
  image.alt = game.imageAlt;
  image.loading = variant === 'featured' ? 'eager' : 'lazy';
  artLink.append(image);

  const body = make('div', 'game-card__body');
  const eyebrow = make('span', 'game-card__eyebrow', variant === 'recent' ? 'JUST ADDED' : 'AVAILABLE NOW');
  const title = make('h3', 'game-card__title', game.title);
  const description = make('p', 'game-card__description', game.description);
  const footer = make('div', 'game-card__footer');
  const category = make('span', 'game-card__category', game.categoryLabel);
  const play = make('a', 'play-link');
  play.href = game.href;
  play.setAttribute('aria-label', `Play ${game.title} now`);
  play.append(make('span', '', '▶'), document.createTextNode(' PLAY NOW'));
  footer.append(category, play);
  const download = make('a', 'game-download-link', 'DOWNLOAD ANDROID APK ↓');
  download.href = `https://github.com/krishnasharma09008-hub/nexo-games/releases/latest/download/${encodeURIComponent(game.id)}.apk`;
  download.setAttribute('aria-label', `Download the official Android APK for ${game.title}`);
  download.target = '_blank';
  download.rel = 'noopener noreferrer';
  body.append(eyebrow, title, description, footer);
  body.append(download);
  card.append(artLink, body);
  return card;
}

const featuredRoot = byId('featured-games');
const recentRoot = byId('recent-games');
const libraryRoot = byId('game-library');
const searchInput = byId('game-search');
const resultsCount = byId('results-count');
const emptyState = byId('empty-state');
const categoryButtons = [...document.querySelectorAll('.filter-chip')];
let activeCategory = 'all';

featuredRoot.replaceChildren(...games.filter((game) => game.featured).map((game) => createGameCard(game, 'featured')));
recentRoot.replaceChildren(...[...games].sort((a, b) => b.recentRank - a.recentRank).map((game) => createGameCard(game, 'recent')));
byId('hero-game-count').textContent = String(games.length).padStart(2, '0');

function renderLibrary() {
  const query = searchInput.value.trim().toLocaleLowerCase();
  const visibleGames = games.filter((game) => {
    const matchesCategory = activeCategory === 'all' || game.category === activeCategory;
    const searchable = `${game.title} ${game.description} ${game.categoryLabel} ${game.category}`.toLocaleLowerCase();
    return matchesCategory && searchable.includes(query);
  });

  libraryRoot.replaceChildren(...visibleGames.map((game) => createGameCard(game, 'library')));
  const count = visibleGames.length;
  resultsCount.textContent = `${count} ${count === 1 ? 'game' : 'games'} available`;
  emptyState.hidden = count !== 0;
  libraryRoot.hidden = count === 0;
}

searchInput.addEventListener('input', renderLibrary);
categoryButtons.forEach((button) => {
  button.addEventListener('click', () => {
    activeCategory = button.dataset.category;
    categoryButtons.forEach((chip) => {
      const selected = chip === button;
      chip.classList.toggle('is-selected', selected);
      chip.setAttribute('aria-pressed', String(selected));
    });
    renderLibrary();
  });
});
byId('reset-filters').addEventListener('click', () => {
  searchInput.value = '';
  activeCategory = 'all';
  categoryButtons.forEach((chip) => {
    const selected = chip.dataset.category === 'all';
    chip.classList.toggle('is-selected', selected);
    chip.setAttribute('aria-pressed', String(selected));
  });
  renderLibrary();
  searchInput.focus();
});
renderLibrary();

const navToggle = document.querySelector('.nav-toggle');
const primaryNav = byId('primary-nav');
function closeNavigation() {
  navToggle.setAttribute('aria-expanded', 'false');
  navToggle.setAttribute('aria-label', 'Open navigation');
  primaryNav.classList.remove('is-open');
}
navToggle.addEventListener('click', () => {
  const expanded = navToggle.getAttribute('aria-expanded') === 'true';
  navToggle.setAttribute('aria-expanded', String(!expanded));
  navToggle.setAttribute('aria-label', expanded ? 'Open navigation' : 'Close navigation');
  primaryNav.classList.toggle('is-open', !expanded);
});
primaryNav.addEventListener('click', (event) => {
  if (event.target.closest('a')) closeNavigation();
});
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') closeNavigation();
});
window.matchMedia('(min-width: 701px)').addEventListener('change', (event) => {
  if (event.matches) closeNavigation();
});

const observedSections = ['home', 'featured', 'library', 'about', 'contact'].map(byId);
if ('IntersectionObserver' in window) {
  const sectionObserver = new IntersectionObserver((entries) => {
    const current = entries.filter((entry) => entry.isIntersecting).sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
    if (!current) return;
    document.querySelectorAll('.nav-link').forEach((link) => {
      const active = link.hash === `#${current.target.id}`;
      link.classList.toggle('is-active', active);
      if (active) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
  }, { rootMargin: '-28% 0px -58% 0px', threshold: [0, .2, .5, .8] });
  observedSections.forEach((section) => sectionObserver.observe(section));
}
