type ThemePreference = 'system' | 'light' | 'dark';
type MotionPreference = 'full' | 'reduced' | 'off';
type FontSizePreference = 'standard' | 'large';
type LineHeightPreference = 'comfortable' | 'relaxed';
type ContentWidthPreference = 'standard' | 'wide';

interface SearchItem {
  type: string;
  title: string;
  description: string;
  categories: string[];
  tags: string[];
  series?: string[];
  date: string;
  url: string;
  text: string;
}

const root = document.documentElement;
const systemTheme = window.matchMedia('(prefers-color-scheme: dark)');
const systemMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const toast = document.querySelector<HTMLElement>('[data-site-toast]');
let toastTimer: number | undefined;

function showToast(message: string): void {
  if (!toast) return;
  toast.textContent = message;
  toast.classList.add('is-visible');
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => toast.classList.remove('is-visible'), 2400);
}

function motionPreference(): MotionPreference {
  const value = root.dataset.motion;
  return value === 'reduced' || value === 'off' ? value : 'full';
}

function fullMotion(): boolean {
  return motionPreference() === 'full' && !systemMotion.matches;
}

function store(key: string, value: string): void {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // Preferences still apply for the current page when storage is unavailable.
  }
}

async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.append(textarea);
    textarea.select();
    let copied = false;
    try {
      copied = (document as unknown as { execCommand: (command: string) => boolean }).execCommand('copy');
    } catch {
      copied = false;
    }
    textarea.remove();
    return copied;
  }
}

/* Theme, motion and font-size preferences */
const themeToggle = document.querySelector<HTMLButtonElement>('[data-theme-toggle]');
const settingsForm = document.querySelector<HTMLFormElement>('[data-settings-form]');

function resolvedTheme(preference: ThemePreference): 'light' | 'dark' {
  if (preference === 'system') return systemTheme.matches ? 'dark' : 'light';
  return preference;
}

function syncPreferenceControls(): void {
  const isDark = root.dataset.theme === 'dark';
  themeToggle?.setAttribute('aria-pressed', String(isDark));
  themeToggle?.setAttribute('aria-label', isDark ? '切换到浅色模式' : '切换到深色模式');

  if (!settingsForm) return;
  const values: Record<string, string> = {
    theme: root.dataset.themePreference || 'system',
    motion: motionPreference(),
    'font-size': root.dataset.fontSize === 'large' ? 'large' : 'standard',
    'line-height': root.dataset.lineHeight === 'relaxed' ? 'relaxed' : 'comfortable',
    'content-width': root.dataset.contentWidth === 'wide' ? 'wide' : 'standard',
  };
  for (const [name, value] of Object.entries(values)) {
    const input = settingsForm.querySelector<HTMLInputElement>(
      `input[name="${name}"][value="${value}"]`,
    );
    if (input) input.checked = true;
  }
}

function applyThemePreference(
  preference: ThemePreference,
  origin?: HTMLElement,
  animate = true,
): void {
  const nextTheme = resolvedTheme(preference);
  const update = () => {
    root.dataset.themePreference = preference;
    root.dataset.theme = nextTheme;
    root.style.colorScheme = nextTheme;
    store('ciciyuan-theme-preference', preference);
    store('ciciyuan-theme', nextTheme);
    syncPreferenceControls();
  };

  if (
    animate &&
    origin &&
    root.dataset.theme !== nextTheme &&
    fullMotion() &&
    'startViewTransition' in document
  ) {
    const rect = origin.getBoundingClientRect();
    const x = rect.left + rect.width / 2;
    const y = rect.top + rect.height / 2;
    const radius = Math.hypot(
      Math.max(x, window.innerWidth - x),
      Math.max(y, window.innerHeight - y),
    );
    root.style.setProperty('--theme-transition-x', `${x}px`);
    root.style.setProperty('--theme-transition-y', `${y}px`);
    root.style.setProperty('--theme-transition-radius', `${radius}px`);
    root.classList.add('theme-transitioning');
    const transition = document.startViewTransition(update);
    transition.finished.finally(() => root.classList.remove('theme-transitioning'));
  } else {
    update();
  }
}

function applyMotionPreference(preference: MotionPreference): void {
  root.dataset.motion = preference;
  store('ciciyuan-motion', preference);
  syncPreferenceControls();
}

function applyFontSizePreference(preference: FontSizePreference): void {
  root.dataset.fontSize = preference;
  store('ciciyuan-font-size', preference);
  syncPreferenceControls();
}

function applyLineHeightPreference(preference: LineHeightPreference): void {
  root.dataset.lineHeight = preference;
  store('ciciyuan-line-height', preference);
  syncPreferenceControls();
}

function applyContentWidthPreference(preference: ContentWidthPreference): void {
  root.dataset.contentWidth = preference;
  store('ciciyuan-content-width', preference);
  syncPreferenceControls();
}

syncPreferenceControls();
themeToggle?.addEventListener('click', () => {
  applyThemePreference(root.dataset.theme === 'dark' ? 'light' : 'dark', themeToggle);
});
systemTheme.addEventListener('change', () => {
  if (root.dataset.themePreference === 'system') {
    applyThemePreference('system', undefined, false);
  }
});
settingsForm?.addEventListener('change', () => {
  const data = new FormData(settingsForm);
  const theme = data.get('theme');
  const motion = data.get('motion');
  const fontSize = data.get('font-size');
  const lineHeight = data.get('line-height');
  const contentWidth = data.get('content-width');
  if (theme === 'system' || theme === 'light' || theme === 'dark') {
    applyThemePreference(theme, themeToggle ?? undefined);
  }
  if (motion === 'full' || motion === 'reduced' || motion === 'off') {
    applyMotionPreference(motion);
  }
  if (fontSize === 'standard' || fontSize === 'large') {
    applyFontSizePreference(fontSize);
  }
  if (lineHeight === 'comfortable' || lineHeight === 'relaxed') {
    applyLineHeightPreference(lineHeight);
  }
  if (contentWidth === 'standard' || contentWidth === 'wide') {
    applyContentWidthPreference(contentWidth);
  }
});

/* Dialog helpers */
const dialogTriggers = new WeakMap<HTMLDialogElement, HTMLElement>();

function openDialog(
  dialog: HTMLDialogElement | null,
  trigger?: HTMLElement | null,
  focusTarget?: HTMLElement | null,
): void {
  if (!dialog || dialog.open) return;
  if (trigger) dialogTriggers.set(dialog, trigger);
  dialog.showModal();
  window.requestAnimationFrame(() => (focusTarget ?? dialog.querySelector<HTMLElement>('input, button'))?.focus());
}

document.querySelectorAll<HTMLDialogElement>('dialog.site-dialog').forEach((dialog) => {
  dialog.querySelectorAll<HTMLButtonElement>('[data-dialog-close]').forEach((button) => {
    button.addEventListener('click', () => dialog.close());
  });
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) dialog.close();
  });
  dialog.addEventListener('close', () => {
    dialogTriggers.get(dialog)?.focus({ preventScroll: true });
  });
});

const settingsDialog = document.querySelector<HTMLDialogElement>('[data-settings-dialog]');
document.querySelectorAll<HTMLButtonElement>('[data-settings-open]').forEach((button) => {
  button.addEventListener('click', () => {
    syncPreferenceControls();
    openDialog(settingsDialog, button);
  });
});

/* Header, navigation indicator and snowflake burst */
const header = document.querySelector<HTMLElement>('[data-site-header]');
const nav = document.querySelector<HTMLElement>('[data-site-nav]');
const navIndicator = document.querySelector<HTMLElement>('[data-nav-indicator]');
const navLinks = nav ? [...nav.querySelectorAll<HTMLAnchorElement>('a')] : [];
const activeNavLink = navLinks.find((link) => link.classList.contains('active'));

function moveNavIndicator(link: HTMLAnchorElement | undefined): void {
  if (!nav || !navIndicator || !link) return;
  navIndicator.style.width = `${link.offsetWidth}px`;
  navIndicator.style.transform = `translateX(${link.offsetLeft}px)`;
  navIndicator.classList.add('is-ready');
}

function resetNavIndicator(): void {
  moveNavIndicator(activeNavLink);
}

navLinks.forEach((link) => {
  link.addEventListener('mouseenter', () => moveNavIndicator(link));
  link.addEventListener('focus', () => moveNavIndicator(link));
  link.addEventListener('click', (event) => {
    if (
      !fullMotion() ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey ||
      event.button !== 0
    ) {
      return;
    }
    spawnSnowflakeBurst(event.clientX, event.clientY);
    try {
      window.sessionStorage.setItem(
        'ciciyuan-snow-burst',
        JSON.stringify({ x: event.clientX, y: event.clientY }),
      );
    } catch {
      // The immediate burst above is enough when session storage is unavailable.
    }
  });
});
nav?.addEventListener('mouseleave', resetNavIndicator);
nav?.addEventListener('focusout', (event) => {
  if (!nav.contains(event.relatedTarget as Node | null)) resetNavIndicator();
});
window.addEventListener('resize', resetNavIndicator);
window.requestAnimationFrame(resetNavIndicator);
document.fonts?.ready.then(resetNavIndicator).catch(() => undefined);

function spawnSnowflakeBurst(x: number, y: number): void {
  if (!fullMotion()) return;
  const pieces = 9;
  for (let index = 0; index < pieces; index += 1) {
    const piece = document.createElement('span');
    const angle = (Math.PI * 2 * index) / pieces + Math.random() * 0.35;
    const distance = 34 + Math.random() * 34;
    piece.className = 'snowflake-burst-piece';
    piece.style.left = `${x}px`;
    piece.style.top = `${y}px`;
    piece.style.setProperty('--burst-x', `${Math.cos(angle) * distance}px`);
    piece.style.setProperty('--burst-y', `${Math.sin(angle) * distance - 12}px`);
    piece.style.setProperty('--burst-rotate', `${Math.round(Math.random() * 260 - 130)}deg`);
    document.body.append(piece);
    window.setTimeout(() => piece.remove(), 780);
  }
}

try {
  const savedBurst = window.sessionStorage.getItem('ciciyuan-snow-burst');
  window.sessionStorage.removeItem('ciciyuan-snow-burst');
  if (savedBurst && fullMotion()) {
    const point = JSON.parse(savedBurst) as { x?: number; y?: number };
    if (typeof point.x === 'number' && typeof point.y === 'number') {
      window.setTimeout(() => spawnSnowflakeBurst(point.x as number, point.y as number), 90);
    }
  }
} catch {
  // Ignore malformed or unavailable session storage.
}

/* Mobile drawer */
const sidebar = document.querySelector<HTMLElement>('#site-sidebar');
const drawerOpen = document.querySelector<HTMLButtonElement>('[data-drawer-open]');
const drawerClose = document.querySelector<HTMLButtonElement>('[data-drawer-close]');
const drawerOverlay = document.querySelector<HTMLButtonElement>('[data-drawer-overlay]');
let drawerWasOpen = false;

function setDrawer(open: boolean, restoreFocus = true): void {
  if (!sidebar || !drawerOverlay || !drawerOpen) return;
  drawerWasOpen = open;
  document.body.classList.toggle('drawer-open', open);
  sidebar.classList.toggle('is-open', open);
  drawerOverlay.hidden = !open;
  drawerOpen.setAttribute('aria-expanded', String(open));
  drawerOpen.setAttribute('aria-label', open ? '关闭侧边栏' : '打开侧边栏');
  if (open) {
    drawerClose?.focus({ preventScroll: true });
  } else if (restoreFocus) {
    drawerOpen.focus({ preventScroll: true });
  }
}

drawerOpen?.addEventListener('click', () => setDrawer(!drawerWasOpen));
drawerClose?.addEventListener('click', () => setDrawer(false));
drawerOverlay?.addEventListener('click', () => setDrawer(false));
sidebar?.querySelectorAll<HTMLAnchorElement>('a').forEach((link) => {
  link.addEventListener('click', () => {
    if (drawerWasOpen) setDrawer(false, false);
  });
});
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && drawerWasOpen) setDrawer(false);
});
window.addEventListener('resize', () => {
  if (window.innerWidth > 980 && drawerWasOpen) setDrawer(false, false);
});

/* Search */
const searchDialog = document.querySelector<HTMLDialogElement>('[data-search-dialog]');
const searchInput = document.querySelector<HTMLInputElement>('[data-search-input]');
const searchResults = document.querySelector<HTMLElement>('[data-search-results]');
const searchStatus = document.querySelector<HTMLElement>('[data-search-status]');
let searchIndexPromise: Promise<SearchItem[]> | undefined;
let currentResults: SearchItem[] = [];
let activeResultIndex = -1;
let searchTimer: number | undefined;

function loadSearchIndex(): Promise<SearchItem[]> {
  searchIndexPromise ??= fetch('/search.json').then(async (response) => {
    if (!response.ok) throw new Error(`Search index failed: ${response.status}`);
    return (await response.json()) as SearchItem[];
  });
  return searchIndexPromise;
}

function openSearch(trigger?: HTMLElement | null): void {
  openDialog(searchDialog, trigger, searchInput);
  void loadSearchIndex().catch(() => {
    if (searchStatus) searchStatus.textContent = '搜索索引加载失败，请稍后再试。';
  });
}

document.querySelectorAll<HTMLButtonElement>('[data-search-open]').forEach((button) => {
  button.addEventListener('click', () => openSearch(button));
});
document.addEventListener('keydown', (event) => {
  if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
    event.preventDefault();
    if (searchDialog?.open) searchInput?.focus();
    else openSearch(document.activeElement instanceof HTMLElement ? document.activeElement : null);
  }
});

function normalized(value: string): string {
  return value.toLocaleLowerCase('zh-CN');
}

function searchScore(item: SearchItem, terms: string[]): number {
  const fields = [
    { value: normalized(item.title), weight: 12 },
    { value: normalized(item.type), weight: 4 },
    { value: normalized((item.series ?? []).join(' ')), weight: 9 },
    { value: normalized(item.tags.join(' ')), weight: 8 },
    { value: normalized(item.categories.join(' ')), weight: 7 },
    { value: normalized(item.description), weight: 5 },
    { value: normalized(item.text), weight: 2 },
  ];
  let score = 0;
  for (const term of terms) {
    let termScore = 0;
    for (const field of fields) {
      if (field.value.includes(term)) termScore += field.weight;
    }
    if (termScore === 0) return 0;
    score += termScore;
  }
  return score;
}

function resultSnippet(item: SearchItem, terms: string[]): string {
  const source = item.description || item.text;
  const lower = normalized(source);
  const firstMatch = Math.min(
    ...terms.map((term) => {
      const index = lower.indexOf(term);
      return index === -1 ? Number.POSITIVE_INFINITY : index;
    }),
  );
  if (!Number.isFinite(firstMatch) || firstMatch < 36) return source.slice(0, 120);
  return `…${source.slice(firstMatch - 28, firstMatch + 92)}…`;
}

function setActiveResult(index: number): void {
  if (!searchResults || currentResults.length === 0) return;
  activeResultIndex = (index + currentResults.length) % currentResults.length;
  const options = [...searchResults.querySelectorAll<HTMLElement>('[role="option"]')];
  options.forEach((option, optionIndex) => {
    const active = optionIndex === activeResultIndex;
    option.classList.toggle('is-active', active);
    option.setAttribute('aria-selected', String(active));
    if (active) option.scrollIntoView({ block: 'nearest' });
  });
  searchInput?.setAttribute('aria-activedescendant', `search-result-${activeResultIndex}`);
}

function renderSearchResults(items: SearchItem[], terms: string[]): void {
  if (!searchResults || !searchStatus) return;
  currentResults = items;
  activeResultIndex = items.length > 0 ? 0 : -1;
  searchResults.replaceChildren();
  searchInput?.removeAttribute('aria-activedescendant');

  if (terms.length === 0) {
    searchStatus.textContent = '输入关键词开始搜索';
    return;
  }
  searchStatus.textContent =
    items.length > 0 ? `找到 ${items.length} 条相关结果` : '没有找到相关内容，换个关键词试试。';

  items.forEach((item, index) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'search-result';
    button.id = `search-result-${index}`;
    button.setAttribute('role', 'option');
    button.setAttribute('aria-selected', String(index === 0));

    const title = document.createElement('strong');
    title.textContent = item.title;
    const meta = document.createElement('span');
    meta.className = 'search-result-meta';
    const type = document.createElement('span');
    type.className = 'search-result-type';
    type.textContent = item.type;
    meta.append(
      type,
      document.createTextNode(
        [
          item.date,
          ...(item.series ?? []).map((series) => `系列 · ${series}`),
          ...item.categories,
          ...item.tags.map((tag) => `#${tag}`),
        ]
          .filter(Boolean)
          .join(' · '),
      ),
    );
    const snippet = document.createElement('span');
    snippet.className = 'search-result-snippet';
    snippet.textContent = resultSnippet(item, terms);

    button.append(title, meta, snippet);
    button.addEventListener('mouseenter', () => setActiveResult(index));
    button.addEventListener('click', () => {
      window.location.href = item.url;
    });
    searchResults.append(button);
  });

  if (items.length > 0) setActiveResult(0);
}

async function runSearch(): Promise<void> {
  const query = searchInput?.value.trim() ?? '';
  const terms = normalized(query).split(/\s+/).filter(Boolean);
  if (terms.length === 0) {
    renderSearchResults([], terms);
    return;
  }
  if (searchStatus) searchStatus.textContent = '正在搜索…';
  try {
    const index = await loadSearchIndex();
    const results = index
      .map((item) => ({ item, score: searchScore(item, terms) }))
      .filter(({ score }) => score > 0)
      .sort((a, b) => b.score - a.score || b.item.date.localeCompare(a.item.date))
      .slice(0, 12)
      .map(({ item }) => item);
    renderSearchResults(results, terms);
  } catch {
    currentResults = [];
    searchResults?.replaceChildren();
    if (searchStatus) searchStatus.textContent = '搜索索引加载失败，请稍后再试。';
  }
}

searchInput?.addEventListener('input', () => {
  window.clearTimeout(searchTimer);
  searchTimer = window.setTimeout(() => void runSearch(), 80);
});
searchInput?.addEventListener('keydown', (event) => {
  if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
    event.preventDefault();
    setActiveResult(activeResultIndex + (event.key === 'ArrowDown' ? 1 : -1));
  } else if (event.key === 'Enter' && activeResultIndex >= 0) {
    event.preventDefault();
    const item = currentResults[activeResultIndex];
    if (item) window.location.href = item.url;
  }
});

/* Random post */
document.querySelectorAll<HTMLButtonElement>('[data-random-post]').forEach((button) => {
  button.addEventListener('click', () => {
    try {
      const urls = JSON.parse(button.dataset.postUrls || '[]') as string[];
      const candidates = urls.filter((url) => url !== window.location.pathname);
      const pool = candidates.length > 0 ? candidates : urls;
      const target = pool[Math.floor(Math.random() * pool.length)];
      if (target) window.location.href = target;
    } catch {
      showToast('暂时没有可随机打开的手记。');
    }
  });
});

/* Scroll UI */
const progress = document.querySelector<HTMLElement>('.reading-progress span');
const backToTop = document.querySelector<HTMLButtonElement>('[data-back-to-top]');
const toc = document.querySelector<HTMLElement>('[data-article-toc]');
const articleShell = document.querySelector<HTMLElement>('.article-shell');
let scrollFrame = 0;

function updateTocProgress(): void {
  if (!toc || !articleShell) return;
  const rect = articleShell.getBoundingClientRect();
  const total = Math.max(1, rect.height - window.innerHeight * 0.55);
  const read = Math.min(total, Math.max(0, window.innerHeight * 0.35 - rect.top));
  toc.style.setProperty('--toc-progress', `${Math.round((read / total) * 100)}%`);
}

function updateScrollUi(): void {
  scrollFrame = 0;
  header?.classList.toggle('is-compact', window.scrollY > 72);
  const scrollable = document.documentElement.scrollHeight - window.innerHeight;
  const ratio = scrollable > 0 ? Math.min(1, Math.max(0, window.scrollY / scrollable)) : 0;
  if (progress) progress.style.transform = `scaleX(${ratio})`;
  backToTop?.classList.toggle('is-visible', window.scrollY > 640);
  updateTocProgress();
}

function requestScrollUpdate(): void {
  if (scrollFrame) return;
  scrollFrame = window.requestAnimationFrame(updateScrollUi);
}

updateScrollUi();
window.addEventListener('scroll', requestScrollUpdate, { passive: true });
window.addEventListener('resize', requestScrollUpdate);
backToTop?.addEventListener('click', () => {
  window.scrollTo({ top: 0, behavior: fullMotion() ? 'smooth' : 'auto' });
});

/* Article enhancements */
const tocLinks = toc ? [...toc.querySelectorAll<HTMLAnchorElement>('[data-toc-link]')] : [];
if (tocLinks.length > 0 && 'IntersectionObserver' in window) {
  const linkById = new Map(
    tocLinks.map((link) => [decodeURIComponent(link.hash.slice(1)), link]),
  );
  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        tocLinks.forEach((link) => {
          const active = link === linkById.get(entry.target.id);
          link.classList.toggle('is-active', active);
          if (active) link.setAttribute('aria-current', 'true');
          else link.removeAttribute('aria-current');
        });
      }
    },
    { rootMargin: '-18% 0px -68% 0px', threshold: 0 },
  );
  linkById.forEach((_link, id) => {
    const heading = document.getElementById(id);
    if (heading) observer.observe(heading);
  });
}

document
  .querySelectorAll<HTMLElement>('.prose h2[id], .prose h3[id], .prose h4[id]')
  .forEach((heading) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'heading-anchor';
    button.textContent = '#';
    button.setAttribute('aria-label', `复制「${heading.textContent?.trim() ?? '本节'}」的链接`);
    button.addEventListener('click', async () => {
      const url = new URL(window.location.href);
      url.hash = heading.id;
      const copied = await copyText(url.toString());
      showToast(copied ? '章节链接已复制。' : '复制失败，请从地址栏复制链接。');
      if (copied) history.replaceState(null, '', url);
    });
    heading.append(button);
  });

document.querySelectorAll<HTMLPreElement>('.prose pre').forEach((pre) => {
  const wrapper = document.createElement('div');
  wrapper.className = 'code-block';
  pre.before(wrapper);
  wrapper.append(pre);
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'code-copy-button';
  button.textContent = '复制';
  button.setAttribute('aria-label', '复制代码');
  button.addEventListener('click', async () => {
    const copied = await copyText(pre.innerText);
    button.textContent = copied ? '已复制' : '复制失败';
    showToast(copied ? '代码已复制。' : '代码复制失败。');
    window.setTimeout(() => {
      button.textContent = '复制';
    }, 1800);
  });
  wrapper.append(button);
});

const lightboxDialog = document.querySelector<HTMLDialogElement>('[data-lightbox-dialog]');
const lightboxImage = document.querySelector<HTMLImageElement>('[data-lightbox-image]');
const lightboxCaption = document.querySelector<HTMLElement>('[data-lightbox-caption]');

document.querySelectorAll<HTMLImageElement>('img').forEach((image) => {
  const markLoaded = () => image.classList.add('is-loaded');
  if (image.complete) markLoaded();
  else image.addEventListener('load', markLoaded, { once: true });
});

document.querySelectorAll<HTMLImageElement>('.prose img').forEach((image) => {
  image.tabIndex = 0;
  image.setAttribute('role', 'button');
  image.setAttribute('aria-label', `查看大图${image.alt ? `：${image.alt}` : ''}`);
  const open = () => {
    if (!lightboxDialog || !lightboxImage) return;
    lightboxImage.src = image.currentSrc || image.src;
    lightboxImage.alt = image.alt;
    if (lightboxCaption) {
      lightboxCaption.textContent = image.title || image.alt;
      lightboxCaption.hidden = !(image.title || image.alt);
    }
    openDialog(lightboxDialog, image);
  };
  image.addEventListener('click', open);
  image.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      open();
    }
  });
});

document.querySelectorAll<HTMLButtonElement>('[data-copy-link]').forEach((button) => {
  button.addEventListener('click', async () => {
    const copied = await copyText(window.location.href);
    showToast(copied ? '文章链接已复制。' : '复制失败，请从地址栏复制链接。');
  });
});

document.querySelectorAll<HTMLButtonElement>('[data-share-post]').forEach((button) => {
  button.addEventListener('click', async () => {
    const shareData = {
      title: button.dataset.title || document.title,
      text: button.dataset.text || '',
      url: window.location.href,
    };
    if (navigator.share) {
      try {
        await navigator.share(shareData);
        return;
      } catch (error) {
        if (error instanceof DOMException && error.name === 'AbortError') return;
      }
    }
    const copied = await copyText(window.location.href);
    showToast(copied ? '分享链接已复制。' : '复制失败，请从地址栏复制链接。');
  });
});

document.querySelectorAll<HTMLButtonElement>('[data-print-post]').forEach((button) => {
  button.addEventListener('click', () => window.print());
});


/* Archive filters */
const archiveFilterForm = document.querySelector<HTMLFormElement>('[data-archive-filters]');
if (archiveFilterForm) {
  const selects = [...archiveFilterForm.querySelectorAll<HTMLSelectElement>('[data-archive-filter]')];
  const items = [...document.querySelectorAll<HTMLElement>('[data-archive-item]')];
  const yearSections = [...document.querySelectorAll<HTMLElement>('[data-archive-year]')];
  const status = archiveFilterForm.querySelector<HTMLElement>('[data-archive-status]');
  const clearButton = archiveFilterForm.querySelector<HTMLButtonElement>('[data-archive-clear]');

  const parseList = (value: string | undefined): string[] => {
    try {
      const parsed = JSON.parse(value || '[]') as unknown;
      return Array.isArray(parsed) ? parsed.filter((item): item is string => typeof item === 'string') : [];
    } catch {
      return [];
    }
  };

  const applyArchiveFilters = () => {
    const values = Object.fromEntries(
      selects.map((select) => [select.dataset.archiveFilter || '', select.value]),
    );
    let visible = 0;
    for (const item of items) {
      const matches =
        (!values.year || item.dataset.year === values.year) &&
        (!values.category || parseList(item.dataset.categories).includes(values.category)) &&
        (!values.tag || parseList(item.dataset.tags).includes(values.tag));
      item.hidden = !matches;
      if (matches) visible += 1;
    }
    for (const section of yearSections) {
      const hasVisible = [...section.querySelectorAll<HTMLElement>('[data-archive-item]')].some(
        (item) => !item.hidden,
      );
      section.hidden = !hasVisible;
    }
    if (status) {
      status.textContent =
        visible === items.length ? `共 ${items.length} 篇手记` : `筛选后 ${visible} 篇手记`;
    }
  };

  selects.forEach((select) => select.addEventListener('change', applyArchiveFilters));
  clearButton?.addEventListener('click', () => {
    selects.forEach((select) => {
      select.value = '';
    });
    applyArchiveFilters();
    selects[0]?.focus();
  });
  applyArchiveFilters();
}

/* Keyboard shortcut help */
const shortcutsDialog = document.querySelector<HTMLDialogElement>('[data-shortcuts-dialog]');
document.addEventListener('keydown', (event) => {
  if (event.key !== '?' || event.ctrlKey || event.metaKey || event.altKey) return;
  const target = event.target;
  if (
    target instanceof HTMLInputElement ||
    target instanceof HTMLTextAreaElement ||
    target instanceof HTMLSelectElement ||
    (target instanceof HTMLElement && target.isContentEditable)
  ) {
    return;
  }
  if (document.querySelector('dialog[open]')) return;
  event.preventDefault();
  openDialog(
    shortcutsDialog,
    document.activeElement instanceof HTMLElement ? document.activeElement : null,
  );
});
