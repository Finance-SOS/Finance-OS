// Aplica o tema claro/escuro e a cor de acento salvos antes da renderização do React para evitar FOUC
(function () {
  function mixHex(baseHex, targetHex, ratio) {
    var b = parseInt(baseHex.slice(1), 16);
    var t = parseInt(targetHex.slice(1), 16);
    var r1 = (b >> 16) & 255, g1 = (b >> 8) & 255, bl1 = b & 255;
    var r2 = (t >> 16) & 255, g2 = (t >> 8) & 255, bl2 = t & 255;
    var r = Math.max(0, Math.min(255, Math.round(r1 + (r2 - r1) * ratio)));
    var g = Math.max(0, Math.min(255, Math.round(g1 + (g2 - g1) * ratio)));
    var bl = Math.max(0, Math.min(255, Math.round(bl1 + (bl2 - bl1) * ratio)));
    return '#' + [r, g, bl].map(function (v) { return v.toString(16).padStart(2, '0'); }).join('');
  }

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
      if (prefs && typeof prefs.accentTheme === 'string') {
        var accent = prefs.accentTheme.trim().toLowerCase();
        var meta = document.querySelector('meta[name="theme-color"]');
        var colors = {
          indigo: '#156773',
          emerald: '#059669',
          cyan: '#1f5c7a',
          rose: '#b82d43',
          amber: '#a85b18'
        };
        if (colors[accent]) {
          document.documentElement.setAttribute('data-accent-theme', accent);
          if (meta) meta.setAttribute('content', colors[accent]);
        } else if (/^#[0-9a-f]{6}$/.test(accent)) {
          document.documentElement.setAttribute('data-accent-theme', 'custom');
          var rootStyle = document.documentElement.style;
          rootStyle.setProperty('--accent-50', mixHex(accent, '#ffffff', 0.93));
          rootStyle.setProperty('--accent-100', mixHex(accent, '#ffffff', 0.85));
          rootStyle.setProperty('--accent-200', mixHex(accent, '#ffffff', 0.7));
          rootStyle.setProperty('--accent-300', mixHex(accent, '#ffffff', 0.48));
          rootStyle.setProperty('--accent-400', mixHex(accent, '#ffffff', 0.26));
          rootStyle.setProperty('--accent-500', mixHex(accent, '#ffffff', 0.1));
          rootStyle.setProperty('--accent-600', accent);
          rootStyle.setProperty('--accent-700', mixHex(accent, '#000000', 0.14));
          rootStyle.setProperty('--accent-800', mixHex(accent, '#000000', 0.28));
          rootStyle.setProperty('--accent-900', mixHex(accent, '#000000', 0.44));
          rootStyle.setProperty('--accent-950', mixHex(accent, '#000000', 0.62));
          rootStyle.setProperty('--hero-stop-1', mixHex(accent, '#0a161b', 0.34));
          rootStyle.setProperty('--hero-stop-2', mixHex(accent, '#14242b', 0.12));
          rootStyle.setProperty('--hero-stop-3', mixHex(accent, '#d6e3e5', 0.42));
          rootStyle.setProperty('--hero-stop-4', mixHex(accent, '#eef3f4', 0.76));
          rootStyle.setProperty('--hero-dark-1', mixHex(accent, '#070f13', 0.72));
          rootStyle.setProperty('--hero-dark-2', mixHex(accent, '#0b181f', 0.56));
          rootStyle.setProperty('--hero-dark-3', mixHex(accent, '#0b1317', 0.78));
          if (meta) meta.setAttribute('content', accent);
        }
      }
      if (prefs && prefs.animatedBg === false) {
        document.documentElement.setAttribute('data-reduced-motion', 'true');
      }
    }
  } catch (e) {}
})();
