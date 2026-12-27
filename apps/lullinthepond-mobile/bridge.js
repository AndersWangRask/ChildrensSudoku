// Messages from the game page to the app. The other end is
// apps/lullinthepond-web/src/platform.js. Plain JS, so node can test it.

// The only places a link may lead to, once the parental gate is passed.
export function allowedUrl(url) {
  return typeof url === 'string' && /^https:\/\/famerlo\.com(\/|$)/.test(url);
}

const HAPTICS = ['light', 'medium', 'warning', 'success'];

// Returns a message we understand, or null for anything else.
export function parseMessage(text) {
  let m;
  try {
    m = JSON.parse(text);
  } catch {
    return null;
  }
  switch (m?.type) {
    case 'ready': return { type: 'ready' };
    case 'save': return m.state && typeof m.state === 'object' ? { type: 'save', state: m.state } : null;
    case 'haptic': return HAPTICS.includes(m.kind) ? { type: 'haptic', kind: m.kind } : null;
    case 'open': return allowedUrl(m.url) ? { type: 'open', url: m.url } : null;
    default: return null;
  }
}

// Script that runs before the page: hands over the saved progress and, in a
// screenshot build only, the scene to show. `savedText` is the raw file content.
export function bootScript(savedText, scene) {
  let saved = {};
  try {
    saved = JSON.parse(savedText) || {};
  } catch {
    // Damaged or missing file: start fresh.
  }
  return `window.__LULL_SAVED__=${JSON.stringify(saved)};window.__LULL_SCENE__=${JSON.stringify(scene || null)};true;`;
}

// The game is one page held in memory. It must never navigate anywhere.
export function mayLoad(url) {
  return url === 'about:blank' || url.startsWith('about:blank#');
}
