// Everything that differs between the website and the iOS app.
//
// In the app the game runs inside a WebView, and React Native exposes
// window.ReactNativeWebView. The other end of these messages is
// apps/lullinthepond-mobile/bridge.js.

const rn = window.ReactNativeWebView
export const native = !!rn

const post = msg => rn?.postMessage(JSON.stringify(msg))
const KEY = 'lull'

/* Progress and settings. The app hands them in before the page loads and keeps
   them in a file; the website uses localStorage. */
export function load() {
  let raw = {}
  try {
    raw = (native ? window.__LULL_SAVED__ : JSON.parse(localStorage.getItem(KEY))) || {}
  } catch { /* damaged or blocked storage: start fresh */ }
  return clean(raw)
}

export function save(state) {
  if (native) { post({ type: 'save', state }); return }
  try { localStorage.setItem(KEY, JSON.stringify(state)) } catch { /* private browsing */ }
}

/* Never trust stored data: one bad value must not stop the game from starting. */
export function clean(s) {
  const int = (v, lo, hi, or) => Number.isInteger(v) && v >= lo && v <= hi ? v : or
  return {
    d: int(s.d, 0, 4, 1),
    steer: int(s.steer, 0, 1, 0),
    snd: int(s.snd, 0, 1, 1),
    frog: int(s.frog, 0, 1, 0),
    wins: [0, 1, 2, 3, 4].map(i => int(s.wins?.[i], 0, 1e9, 0))
  }
}

export const ready = () => post({ type: 'ready' })

/* kind: 'light' | 'medium' | 'warning' | 'success'. Does nothing on the web. */
export const haptic = kind => post({ type: 'haptic', kind })

/* Links out. The app must show its parental gate first (App Store guideline 1.3). */
export function wireLinks(before) {
  document.querySelectorAll('a[data-out]').forEach(a => a.addEventListener('click', e => {
    before()
    if (native) { e.preventDefault(); post({ type: 'open', url: a.href }) }
  }))
}
