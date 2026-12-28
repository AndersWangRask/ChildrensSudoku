// What to do in a pond, as a picture and a few words. The pictures are drawn like the
// things in the pond (game.js), so that a child who can't read yet can match the two.
const STAR = (x, y, r) => 'M' + Array.from({ length: 10 }, (_, i) => {
  const a = i * Math.PI / 5 - Math.PI / 2, q = i % 2 ? r * .46 : r
  return (x + Math.cos(a) * q).toFixed(1) + ' ' + (y + Math.sin(a) * q).toFixed(1)
}).join('L') + 'Z'
// A larger one has a ruffled edge
const RUFFLE = (x, y, r) => 'M' + Array.from({ length: 72 }, (_, i) => {
  const a = i * Math.PI / 36, q = r * (1 + .05 * Math.sin(a * 12))
  return (x + Math.cos(a) * q).toFixed(1) + ' ' + (y + Math.sin(a) * q).toFixed(1)
}).join('L') + 'Z'
export const CROWN = [[-1, 0], [-1.12, -.92], [-.5, -.45], [0, -1.15], [.5, -.45], [1.12, -.92], [1, 0]]

const drop = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#ffd23f" stroke="#fff6cf" stroke-width="2"/>` +
  [-1, 1].map(s => `<circle cx="${x + s * r * .36}" cy="${y + r * .12}" r="${r * .2}" fill="#fffdf2"/><circle cx="${x + s * r * .36}" cy="${y + r * .17}" r="${r * .11}" fill="#4a2f00"/>`).join('')
const PICTURES = {
  grow: drop(24, 30, 14) + `<path d="M${CROWN.map(([x, y]) => (24 + x * 10).toFixed(1) + ' ' + (17 + y * 10).toFixed(1)).join('L')}Z" fill="#ffd23f" stroke="#5a3d00" stroke-width="2" stroke-linejoin="round"/>`,
  size: '<circle cx="24" cy="24" r="21" fill="none" stroke="#fff6cf" stroke-width="2.6" stroke-linecap="round" stroke-dasharray="1.6 5"/>' + drop(24, 24, 11),
  elder: `<path d="${RUFFLE(21, 28, 17)}" fill="#f4553f" stroke="#ffd9c9" stroke-width="2"/>` +
    '<path d="M11 28q3.5 4 7 0M23 28q3.5 4 7 0" fill="none" stroke="#4b0c14" stroke-width="2.4" stroke-linecap="round"/>' +
    '<path d="M33 13h6l-6 7h6M41 3h4.5l-4.5 5.5h4.5" fill="none" stroke="#f3fbf6" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>',
  lanterns: `<circle cx="24" cy="24" r="20" fill="#c4fbe8" fill-opacity=".62" stroke="#effffa" stroke-width="2"/><path d="${STAR(24, 25, 13)}" fill="#ffd23f" stroke="#5a3d00" stroke-width="1.8" stroke-linejoin="round"/>`,
  none: '<g fill="#fff6cf"><circle cx="31" cy="24" r="2"/><circle cx="38" cy="22" r="1.7"/><circle cx="44" cy="19" r="1.4"/></g>' + drop(15, 27, 12)
}
const WORDS = {
  grow: ['Be the largest', 'Outgrow the one with the crown.'],
  size: ['Fill the ring', 'Absorb others until you fill it.'],
  elder: ['Absorb the sleeper', 'First grow larger than it.'],
  lanterns: ['Catch the stars', 'Grow to reach the larger ones.'],
  none: ['Endless drift', 'Nothing to win or lose.']
}
export const picture = goal => `<svg viewBox="0 0 48 48" aria-hidden="true">${PICTURES[goal]}</svg>`
export const title = w => w.goal === 'lanterns' ? `Catch ${w.lan} stars` : WORDS[w.goal][0]
export const hint = w => WORDS[w.goal][1]
export const stars = (got, all) => Array.from({ length: all }, (_, i) =>
  `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${STAR(12, 12.5, 10)}" ${i < got ? 'fill="#ffd23f" stroke="#5a3d00"' : 'fill="#0005" stroke="#fff6cf"'} stroke-width="1.8" stroke-linejoin="round"/></svg>`).join('')
