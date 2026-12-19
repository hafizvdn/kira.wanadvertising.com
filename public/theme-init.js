// Runs before the app paints, so the page opens in the right theme (no flash).
// A file, not an inline script, so the Content Security Policy can block all inline scripts.
(() => {
  try {
    // Same rule as src/lib/theme.ts: Auto = dark 7 pm to 7 am Malaysia time (UTC+8).
    const saved = localStorage.getItem('wan-theme-v2')
    const h = (new Date().getUTCHours() + 8) % 24
    const skins = { sand: 0, ivory: 0, midnight: 1, contrast: 1 }
    const skin = Object.hasOwn(skins, saved) ? saved : null
    const dark = skin ? skins[skin] === 1 : saved === 'dark' || (saved !== 'light' && (h >= 19 || h < 7))
    if (skin) document.documentElement.classList.add('theme-' + skin)
    if (dark) {
      document.documentElement.classList.add('dark')
      document.documentElement.style.colorScheme = 'dark'
      const m = document.querySelector('meta[name="theme-color"]')
      if (m) m.setAttribute('content', '#1d1c19')
    }
  } catch {}
})()
