(() => {
  try {
    const root = document.documentElement;
    const THEME_KEY = 'ol.showcase.theme';
    const ACCENT_KEY = 'ol.showcase.accent';
    const DENSITY_KEY = 'ol.showcase.density';
    const LANG_KEY = 'ol.showcase.lang';

    const ACCENTS = {
      cobalt: true,
      iris: true,
      amethyst: true,
      cerulean: true,
      solar: true,
      crimson: true,
    };

    root.removeAttribute('data-brand');

    const theme = window.localStorage.getItem(THEME_KEY);
    if (theme === 'dark') {
      root.setAttribute('data-theme', 'dark');
      root.classList.add('dark');
      root.classList.remove('light');
    } else if (theme === 'light') {
      root.setAttribute('data-theme', 'light');
      root.classList.add('light');
      root.classList.remove('dark');
    } else {
      root.removeAttribute('data-theme');
      root.classList.remove('dark', 'light');
    }

    const accent = window.localStorage.getItem(ACCENT_KEY);
    if (accent && Object.hasOwn(ACCENTS, accent)) {
      root.setAttribute('data-accent', accent);
    } else {
      root.setAttribute('data-accent', 'cobalt');
      try {
        window.localStorage.setItem(ACCENT_KEY, 'cobalt');
      } catch {
        // Ignore storage write errors
      }
    }

    const density = window.localStorage.getItem(DENSITY_KEY);
    if (density === 'compact' || density === 'comfortable') {
      root.setAttribute('data-density', density);
    } else {
      root.setAttribute('data-density', 'compact');
    }

    const lang = window.localStorage.getItem(LANG_KEY);
    if (lang === 'zh-CN' || lang === 'en') {
      root.setAttribute('lang', lang);
    } else {
      root.setAttribute('lang', 'en');
    }
  } catch {
    // Ignore storage access errors in restricted contexts
  }
})();
