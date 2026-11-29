// Aplica o tema claro/escuro e a cor de acento salvos antes da renderização do React para evitar FOUC
(function () {
  try {
    var storedTheme = localStorage.getItem('theme');
    var prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
    var isDark = storedTheme === 'dark' || (!storedTheme && prefersDark);
    if (isDark) {
      document.documentElement.classList.add('dark');
      document.documentElement.style.colorScheme = 'dark';
    } else {
      document.documentElement.classList.remove('dark');
      document.documentElement.style.colorScheme = 'light';
    }

    var userRaw = localStorage.getItem('user_data');
    var userId = null;
    if (userRaw) {
      var u = JSON.parse(userRaw);
      userId = u && (u.id || u._id || u.userId || null);
    }
    var key = userId ? 'appPreferences_' + userId : 'appPreferences';
    var raw = localStorage.getItem(key) || (!userId ? localStorage.getItem('appPreferences') : null);
    if (raw) {
      var prefs = JSON.parse(raw);
      if (prefs && prefs.accentTheme) {
        document.documentElement.setAttribute('data-accent-theme', prefs.accentTheme);
        var meta = document.querySelector('meta[name="theme-color"]');
        var colors = {
          indigo: '#4f46e5',
          emerald: '#059669',
          cyan: '#0891b2',
          rose: '#e11d48',
          amber: '#d97706'
        };
        if (meta && colors[prefs.accentTheme]) {
          meta.setAttribute('content', colors[prefs.accentTheme]);
        }
      }
    }
  } catch (e) {}
})();
