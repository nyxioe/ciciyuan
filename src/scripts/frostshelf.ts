/* 霜架主题交互：原生实现，无第三方依赖 */
const root = document.documentElement;
const $ = <T extends Element = Element>(s: string, el: ParentNode = document) => el.querySelector<T>(s);
const $$ = <T extends Element = Element>(s: string, el: ParentNode = document) => [...el.querySelectorAll<T>(s)];
const store = {
  get(k: string) { try { return localStorage.getItem(k); } catch { return null; } },
  set(k: string, v: string) { try { localStorage.setItem(k, v); } catch { /* ignore */ } },
};
const motionOff = () => root.dataset.motion === 'off';

let toastTimer = 0;
function toast(msg: string) {
  const el = $('[data-toast]'); if (!el) return;
  el.textContent = msg; el.classList.add('show');
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => el.classList.remove('show'), 2400);
}

/* 主题 */
function applyTheme(pref: string, animateFrom?: { x: number; y: number }) {
  const theme = pref === 'system'
    ? (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light') : pref;
  const commit = () => {
    root.dataset.theme = theme;
    root.dataset.themePreference = pref;
    root.style.colorScheme = theme;
    const btn = $('[data-theme-toggle]');
    btn?.setAttribute('aria-pressed', String(theme === 'dark'));
    btn?.setAttribute('aria-label', theme === 'dark' ? '切换到浅色模式' : '切换到雪夜深色模式');
  };
  const doc = document as Document & { startViewTransition?: (cb: () => void) => { ready: Promise<void> } };
  if (animateFrom && !motionOff() && doc.startViewTransition && root.dataset.theme !== theme) {
    const vt = doc.startViewTransition(commit);
    vt.ready.then(() => {
      const r = Math.hypot(Math.max(animateFrom.x, innerWidth - animateFrom.x),
        Math.max(animateFrom.y, innerHeight - animateFrom.y));
      root.animate(
        { clipPath: [`circle(0px at ${animateFrom.x}px ${animateFrom.y}px)`,
                     `circle(${r}px at ${animateFrom.x}px ${animateFrom.y}px)`] },
        { duration: 550, easing: 'ease-in-out', pseudoElement: '::view-transition-new(root)' },
      );
    }).catch(() => {});
  } else commit();
}
applyTheme(root.dataset.themePreference || 'system');
$('[data-theme-toggle]')?.addEventListener('click', (e) => {
  const next = root.dataset.theme === 'dark' ? 'light' : 'dark';
  store.set('ciciyuan-theme-preference', next);
  const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
  applyTheme(next, { x: r.left + r.width / 2, y: r.top + r.height / 2 });
  syncSettings();
});
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => {
  if (root.dataset.themePreference === 'system') applyTheme('system');
});

/* 设置 */
const settingsForm = $<HTMLFormElement>('[data-settings-form]');
function syncSettings() {
  if (!settingsForm) return;
  const set = (name: string, value: string | undefined) => {
    const input = settingsForm.querySelector<HTMLInputElement>(`input[name="${name}"][value="${value}"]`);
    if (input) input.checked = true;
  };
  set('theme', root.dataset.themePreference);
  set('motion', root.dataset.motion);
  set('font-size', root.dataset.fontSize);
  set('line-height', root.dataset.lineHeight);
  set('content-width', root.dataset.contentWidth);
}
syncSettings();
settingsForm?.addEventListener('change', () => {
  const data = new FormData(settingsForm);
  const theme = String(data.get('theme') || 'system');
  store.set('ciciyuan-theme-preference', theme);
  applyTheme(theme);
  const map: [string, string, string][] = [
    ['motion', 'motion', 'ciciyuan-motion'],
    ['font-size', 'fontSize', 'ciciyuan-font-size'],
    ['line-height', 'lineHeight', 'ciciyuan-line-height'],
    ['content-width', 'contentWidth', 'ciciyuan-content-width'],
  ];
  for (const [field, key, storageKey] of map) {
    const v = String(data.get(field) || '');
    if (v) { root.dataset[key] = v; store.set(storageKey, v); }
  }
});

/* 弹窗 */
function openDialog(sel: string) {
  const dlg = $<HTMLDialogElement>(sel);
  if (dlg && !dlg.open) dlg.showModal();
  return dlg;
}
$$('[data-dialog-close]').forEach((b) => b.addEventListener('click', () => {
  b.closest('dialog')?.close();
}));
$$('dialog.dlg').forEach((dlg) => dlg.addEventListener('click', (e) => {
  if (e.target === dlg) (dlg as HTMLDialogElement).close();
}));
$('[data-settings-open]')?.addEventListener('click', () => { syncSettings(); openDialog('[data-settings-dialog]'); });

/* 搜索 */
interface SearchItem { title: string; url: string; type: string; description?: string; tags?: string[]; categories?: string[]; text?: string }
let searchIndex: SearchItem[] | null = null;
let searchSel = -1;
const searchInput = $<HTMLInputElement>('[data-search-input]');
const searchResults = $('[data-search-results]');
const searchStatus = $('[data-search-status]');
async function loadIndex() {
  if (searchIndex) return searchIndex;
  const res = await fetch('/search.json');
  searchIndex = (await res.json()) as SearchItem[];
  return searchIndex;
}
function renderSearch(items: SearchItem[], q: string) {
  if (!searchResults || !searchStatus) return;
  searchResults.replaceChildren();
  searchSel = items.length ? 0 : -1;
  searchStatus.textContent = q
    ? (items.length ? `找到 ${items.length} 条结果` : '没有找到相关内容，换个关键词试试')
    : '输入关键词开始搜索';
  items.slice(0, 12).forEach((item, i) => {
    const a = document.createElement('a');
    a.href = item.url; a.setAttribute('role', 'option');
    if (i === searchSel) a.classList.add('sel');
    const kind = document.createElement('span'); kind.className = 'kind'; kind.textContent = item.type;
    const b = document.createElement('b'); b.textContent = item.title;
    const desc = document.createElement('span'); desc.textContent = item.description || '';
    a.append(kind, b, desc);
    searchResults.append(a);
  });
}
async function runSearch() {
  const q = (searchInput?.value || '').trim().toLowerCase();
  if (!q) { renderSearch([], ''); return; }
  const index = await loadIndex();
  const hits = index.filter((item) => {
    const hay = [item.title, item.description || '', ...(item.tags || []),
      ...(item.categories || []), item.text || ''].join(' ').toLowerCase();
    return q.split(/\s+/).every((w) => hay.includes(w));
  });
  renderSearch(hits, q);
}
searchInput?.addEventListener('input', () => { void runSearch(); });
searchInput?.addEventListener('keydown', (e) => {
  const links = $$<HTMLAnchorElement>('a', searchResults || document);
  if (!links.length) return;
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
    e.preventDefault();
    searchSel = (searchSel + (e.key === 'ArrowDown' ? 1 : -1) + links.length) % links.length;
    links.forEach((l, i) => l.classList.toggle('sel', i === searchSel));
    links[searchSel].scrollIntoView({ block: 'nearest' });
  } else if (e.key === 'Enter' && searchSel >= 0) {
    e.preventDefault();
    location.href = links[searchSel].href;
  }
});
function openSearch() {
  openDialog('[data-search-dialog]');
  void loadIndex().catch(() => {});
  window.setTimeout(() => searchInput?.focus(), 60);
}
$$('[data-search-open]').forEach((b) => b.addEventListener('click', openSearch));

/* 快捷键 */
document.addEventListener('keydown', (e) => {
  const target = e.target as HTMLElement;
  const typing = /INPUT|TEXTAREA|SELECT/.test(target.tagName) || target.isContentEditable;
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
    e.preventDefault(); openSearch();
  } else if (e.key === '?' && !typing) {
    e.preventDefault(); openDialog('[data-shortcuts-dialog]');
  } else if (e.key === 'Escape') {
    closeDrawer();
  }
});

/* 抽屉 */
const rail = $('#site-rail');
const scrim = $<HTMLElement>('[data-drawer-overlay]');
const drawerBtn = $('[data-drawer-open]');
let lastFocus: Element | null = null;
function openDrawer() {
  lastFocus = document.activeElement;
  rail?.classList.add('open');
  if (scrim) scrim.hidden = false;
  drawerBtn?.setAttribute('aria-expanded', 'true');
  document.body.style.overflow = 'hidden';
  $<HTMLElement>('[data-drawer-close]')?.focus();
}
function closeDrawer() {
  if (!rail?.classList.contains('open')) return;
  rail.classList.remove('open');
  if (scrim) scrim.hidden = true;
  drawerBtn?.setAttribute('aria-expanded', 'false');
  document.body.style.overflow = '';
  (lastFocus as HTMLElement | null)?.focus?.();
}
drawerBtn?.addEventListener('click', openDrawer);
$('[data-drawer-close]')?.addEventListener('click', closeDrawer);
scrim?.addEventListener('click', closeDrawer);
rail?.addEventListener('click', (e) => {
  if ((e.target as HTMLElement).closest('a')) closeDrawer();
});

/* 页眉收缩 + 导航指示 + 阅读进度 + 回顶 */
const capsule = $('[data-capsule]');
const nav = $('[data-nav]');
const pill = $<HTMLElement>('[data-nav-pill]');
function movePill() {
  const active = nav?.querySelector<HTMLElement>('a.active');
  if (!active || !pill || !nav) return;
  pill.style.width = `${active.offsetWidth}px`;
  pill.style.transform = `translateX(${active.offsetLeft}px)`;
  pill.style.opacity = '1';
}
movePill();
addEventListener('resize', movePill);
nav?.addEventListener('mouseover', (e) => {
  const a = (e.target as HTMLElement).closest('a');
  if (!a || !pill) return;
  pill.style.width = `${a.offsetWidth}px`;
  pill.style.transform = `translateX(${a.offsetLeft}px)`;
  pill.style.opacity = '1';
});
nav?.addEventListener('mouseleave', movePill);

const readBar = $<HTMLElement>('[data-read-bar]');
const toTop = $('[data-to-top]');
function onScroll() {
  capsule?.classList.toggle('shrunk', scrollY > 90);
  toTop?.classList.toggle('show', scrollY > 600);
  if (readBar) {
    const max = document.documentElement.scrollHeight - innerHeight;
    readBar.style.width = `${max > 0 ? Math.min(100, (scrollY / max) * 100) : 0}%`;
  }
}
addEventListener('scroll', onScroll, { passive: true });
onScroll();
toTop?.addEventListener('click', () => scrollTo({ top: 0, behavior: motionOff() ? 'auto' : 'smooth' }));

/* 导航雪花迸发 */
nav?.addEventListener('click', (e) => {
  if (motionOff() || root.dataset.motion === 'reduced') return;
  const a = (e.target as HTMLElement).closest('a'); if (!a) return;
  const r = a.getBoundingClientRect();
  for (let i = 0; i < 7; i++) {
    const s = document.createElement('span');
    s.className = 'flake-burst'; s.textContent = '✦';
    s.style.left = `${r.left + r.width / 2}px`;
    s.style.top = `${r.top + r.height / 2}px`;
    s.style.setProperty('--bx', `${(Math.random() - 0.5) * 90}px`);
    s.style.setProperty('--by', `${(Math.random() - 0.7) * 70}px`);
    document.body.append(s);
    window.setTimeout(() => s.remove(), 750);
  }
});

/* 随机手记 */
$$<HTMLElement>('[data-random-post]').forEach((b) => b.addEventListener('click', () => {
  try {
    const urls = JSON.parse(b.dataset.postUrls || '[]') as string[];
    if (urls.length) location.href = urls[Math.floor(Math.random() * urls.length)];
  } catch { /* ignore */ }
}));

/* 文章操作 */
async function copyText(text: string, ok: string) {
  try { await navigator.clipboard.writeText(text); toast(ok); }
  catch { toast('复制失败，请手动复制地址栏链接'); }
}
$('[data-copy-link]')?.addEventListener('click', () => void copyText(location.href, '链接已复制'));
$('[data-share-post]')?.addEventListener('click', async (e) => {
  const b = e.currentTarget as HTMLElement;
  const data = { title: b.dataset.title || document.title, text: b.dataset.text || '', url: location.href };
  if (navigator.share) { try { await navigator.share(data); } catch { /* user cancelled */ } }
  else void copyText(location.href, '链接已复制，可粘贴分享');
});
$('[data-print-post]')?.addEventListener('click', () => print());

/* 正文增强：标题锚点 / 代码复制 / 图片预览 */
$$('.prose h2[id], .prose h3[id]').forEach((h) => {
  const a = document.createElement('a');
  a.className = 'heading-anchor'; a.href = `#${h.id}`; a.textContent = '#';
  a.setAttribute('aria-label', '复制本节链接');
  a.addEventListener('click', (e) => {
    e.preventDefault();
    history.replaceState(null, '', `#${h.id}`);
    void copyText(`${location.origin}${location.pathname}#${h.id}`, '本节链接已复制');
  });
  h.append(a);
});
$$('.prose pre').forEach((pre) => {
  const btn = document.createElement('button');
  btn.className = 'code-copy'; btn.type = 'button'; btn.textContent = '复制';
  btn.addEventListener('click', () => {
    void copyText(pre.querySelector('code')?.textContent || pre.textContent || '', '代码已复制');
  });
  pre.append(btn);
});
const lightbox = $<HTMLDialogElement>('[data-lightbox-dialog]');
$$<HTMLImageElement>('.prose img').forEach((img) => {
  img.addEventListener('click', () => {
    const big = $<HTMLImageElement>('[data-lightbox-image]');
    const cap = $('[data-lightbox-caption]');
    if (!big || !lightbox) return;
    big.src = img.currentSrc || img.src;
    big.alt = img.alt || '';
    if (cap) cap.textContent = img.alt || '';
    lightbox.showModal();
  });
});

/* 丝线目录 */
const tocLinks = $$<HTMLAnchorElement>('[data-toc-link]');
if (tocLinks.length) {
  const fill = $<HTMLElement>('[data-toc-fill]');
  const byId = new Map(tocLinks.map((l) => [decodeURIComponent(l.hash.slice(1)), l]));
  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      tocLinks.forEach((l) => l.classList.remove('active'));
      const link = byId.get(entry.target.id);
      link?.classList.add('active');
      if (fill && link) {
        const idx = tocLinks.indexOf(link);
        fill.style.height = `${((idx + 1) / tocLinks.length) * 100}%`;
      }
    }
  }, { rootMargin: '-15% 0px -70% 0px' });
  byId.forEach((_, id) => {
    const el = document.getElementById(id);
    if (el) observer.observe(el);
  });
}

/* 归档筛选 */
const filters = $('[data-archive-filters]');
if (filters) {
  const selects = $$<HTMLSelectElement>('[data-archive-filter]', filters);
  const items = $$<HTMLElement>('[data-archive-item]');
  const status = $('[data-archive-status]');
  const apply = () => {
    const value = (name: string) => selects.find((s) => s.dataset.archiveFilter === name)?.value || '';
    const year = value('year'); const cat = value('category'); const tag = value('tag');
    let shown = 0;
    for (const item of items) {
      const cats = JSON.parse(item.dataset.categories || '[]') as string[];
      const tags = JSON.parse(item.dataset.tags || '[]') as string[];
      const ok = (!year || item.dataset.year === year)
        && (!cat || cats.includes(cat)) && (!tag || tags.includes(tag));
      item.hidden = !ok;
      if (ok) shown++;
    }
    $$<HTMLElement>('[data-archive-year]').forEach((section) => {
      section.hidden = !$$('[data-archive-item]:not([hidden])', section).length;
    });
    if (status) status.textContent = shown === items.length
      ? `共 ${items.length} 篇手记` : `筛选出 ${shown} 篇（共 ${items.length} 篇）`;
  };
  selects.forEach((s) => s.addEventListener('change', apply));
  $('[data-archive-clear]')?.addEventListener('click', () => {
    selects.forEach((s) => { s.value = ''; });
    apply();
  });
}
