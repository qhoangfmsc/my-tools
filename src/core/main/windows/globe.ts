import { LAND_PATHS } from '../../shared/globe'

/** A cheerful tiny planet for the splash screen: pure SVG and CSS, looping. */

const LANDS = LAND_PATHS.map((d) => `<path d="${d}"/>`).join('')

/** Objects growing around the planet, origin at (0, 0), pointing up. */
const TREE = `<path d="M0 0v-12" stroke="#a9785a" stroke-width="5"/><circle cy="-22" r="14" fill="#5fc47a"/><circle cx="-5" cy="-26" r="4" fill="#8fe0a0"/>`
const PINE = `<path d="M0 0v-8" stroke="#a9785a" stroke-width="5"/><path d="M-13 -7L0 -42L13 -7z" fill="#46b077" stroke="#46b077" stroke-width="4" stroke-linejoin="round"/>`
const HOUSE = `<rect x="-14" y="-22" width="28" height="24" rx="3" fill="#fff4e0"/><path d="M-19 -20L0 -38L19 -20z" fill="#ff7f96" stroke="#ff7f96" stroke-width="4" stroke-linejoin="round"/><rect x="-4" y="-12" width="8" height="14" rx="3" fill="#a9785a"/>`
const TOWER = `<path d="M-11 0L-4 -44h8L11 0z" fill="#ffd166"/><path d="M-8 -16h16M-6 -30h12" stroke="#e8a93c" stroke-width="3"/><circle cy="-48" r="5" fill="#ff7f96"/>`
const FLOWER = `<path d="M0 0v-14" stroke="#46b077" stroke-width="3"/><g fill="#ff9ec0"><circle cy="-24" r="6"/><circle cx="7" cy="-18" r="6"/><circle cx="-7" cy="-18" r="6"/><circle cx="4" cy="-11" r="6"/><circle cx="-4" cy="-11" r="6"/></g><circle cy="-17" r="5" fill="#ffd166"/>`
const RIM = [TREE, HOUSE, FLOWER, PINE, TOWER, TREE, FLOWER, PINE]
  .map((thing, i, all) => `<g transform="rotate(${(360 / all.length) * i} 200 205) translate(200 113)">${thing}</g>`)
  .join('')

const STAR = 'M0 -11Q2 -2 11 0Q2 2 0 11Q-2 2 -11 0Q-2 -2 0 -11z'
const HEART = 'M0 6C-14 -4 -7 -14 0 -6C7 -14 14 -4 0 6z'
const CLOUD = 'M12 20a10 10 0 0 1 2-19.8A14 14 0 0 1 40 4a9 9 0 0 1 2 16z'

/** [x, y, size, phase offset] */
const stars = [[52, 190, 1.1, 0], [336, 96, 1.4, 0.5], [300, 330, 0.9, 1], [112, 52, 0.8, 1.4], [366, 224, 0.7, 0.8]]
  .map(([x, y, size, delay]) => `<g transform="translate(${x} ${y}) scale(${size})"><path class="twinkle" style="animation-delay:-${delay}s" d="${STAR}" fill="#ffd166" stroke="#fff" stroke-width="2"/></g>`)
  .join('')
const hearts = [[88, 300, 1.2, 0], [322, 168, 0.9, 0.8], [250, 62, 0.8, 1.6]]
  .map(([x, y, size, delay]) => `<g transform="translate(${x} ${y}) scale(${size})"><path class="love" style="animation-delay:-${delay}s" d="${HEART}" fill="#ff7fa8" stroke="#fff" stroke-width="2"/></g>`)
  .join('')

export const DIVE_MS = 1100
export const FADE_MS = 450

export const globeHtml = () => `<!doctype html><meta charset="utf-8"><style>
  html, body { margin: 0; width: 100%; height: 100%; background: transparent; overflow: hidden; }
  body { display: grid; place-items: center; }
  svg { width: 400px; height: 400px; overflow: visible; animation: pop 1.1s cubic-bezier(0.3, 1.5, 0.5, 1) both; }
  /* Đoạn kết: nhún lấy đà rồi lao thẳng vào tâm trái đất. */
  body.dive svg { transform-origin: 50% 51%; animation: dive ${DIVE_MS}ms forwards; }
  #portal { position: fixed; opacity: 0; box-sizing: border-box; border: 3px solid #fff; box-shadow: 0 18px 60px rgb(20 60 120 / 0.3); }
  body { transition: opacity ${FADE_MS}ms ease-out; }
  body.bye { opacity: 0; }
  .bounce { transform-origin: 200px 300px; animation: bounce 1.9s ease-in-out infinite; }
  .rim { transform-origin: 200px 205px; animation: turn 22s linear infinite; }
  .spin { animation: spin 9s linear infinite; }
  .orbit { transform-origin: 200px 205px; animation: turn 5s linear infinite; }
  .eyes { transform-origin: 110px 97px; animation: blink 3.2s infinite; }
  .float { animation: float 3.2s ease-in-out infinite; }
  .twinkle, .love { transform-box: fill-box; transform-origin: center; }
  .twinkle { animation: twinkle 2.4s ease-in-out infinite; }
  .love { animation: love 3.6s ease-out infinite; }
  @keyframes dive {
    0% { transform: scale(1); animation-timing-function: ease-out; }
    22% { transform: scale(0.86); animation-timing-function: cubic-bezier(0.6, 0, 0.9, 0.5); }
    70% { opacity: 1; }
    100% { transform: scale(7); opacity: 0; }
  }
  @keyframes pop { from { opacity: 0; transform: scale(0.4) rotate(-14deg); } }
  @keyframes bounce { 0%, 100% { transform: translateY(0) scale(1.03, 0.97); } 50% { transform: translateY(-12px) scale(0.98, 1.02); } }
  @keyframes turn { to { transform: rotate(360deg); } }
  @keyframes spin { to { transform: translateX(-200px); } }
  @keyframes blink { 0%, 90%, 100% { transform: scaleY(1); } 95% { transform: scaleY(0.1); } }
  @keyframes float { 50% { transform: translateY(-12px); } }
  @keyframes twinkle { 50% { opacity: 0.25; transform: scale(0.5) rotate(45deg); } }
  @keyframes love { 0% { opacity: 0; transform: translateY(12px) scale(0.4); } 30% { opacity: 1; } 100% { opacity: 0; transform: translateY(-34px) scale(1.15); } }
  @media (prefers-reduced-motion: reduce) { * { animation: none !important; } }
</style>
<svg viewBox="0 0 400 400">
  <defs>
    <clipPath id="ball"><circle cx="110" cy="100" r="68"/></clipPath>
    <radialGradient id="sea" cx="35%" cy="30%" r="80%"><stop offset="0" stop-color="#aee3ff"/><stop offset="1" stop-color="#3f8ae0"/></radialGradient>
    <radialGradient id="glow"><stop offset="0.5" stop-color="#fff" stop-opacity="0.95"/><stop offset="0.75" stop-color="#d6ecff" stop-opacity="0.7"/><stop offset="1" stop-color="#d6ecff" stop-opacity="0"/></radialGradient>
  </defs>
  <circle cx="200" cy="205" r="190" fill="url(#glow)"/>
  <g class="bounce">
    <g class="rim">${RIM}</g>
    <g transform="translate(200 205) scale(1.37) translate(-110 -100)">
      <circle cx="110" cy="100" r="68" fill="url(#sea)"/>
      <g clip-path="url(#ball)">
        <g class="spin" fill="#8fdc8f"><g transform="translate(20 0)">${LANDS}</g><g transform="translate(220 0)">${LANDS}</g></g>
      </g>
      <circle cx="110" cy="100" r="68" fill="none" stroke="#fff" stroke-width="4"/>
      <ellipse cx="82" cy="60" rx="17" ry="9" fill="#fff" opacity="0.5" transform="rotate(-35 82 60)"/>
      <g class="eyes">
        <g fill="#222a39"><ellipse cx="89" cy="97" rx="8" ry="10"/><ellipse cx="131" cy="97" rx="8" ry="10"/></g>
        <g fill="#fff"><circle cx="92" cy="93" r="3.4"/><circle cx="134" cy="93" r="3.4"/><circle cx="86" cy="101" r="1.6"/><circle cx="128" cy="101" r="1.6"/></g>
      </g>
      <path d="M97 111q13 3 26 0q-2 19 -13 19t-13 -19z" fill="#7a2f45" stroke="#222a39" stroke-width="2.5" stroke-linejoin="round"/>
      <path d="M102 125q8 -8 16 0q-8 7 -16 0z" fill="#ff8fa8"/>
      <g fill="#ff8fb1" opacity="0.75"><ellipse cx="72" cy="114" rx="10" ry="6"/><ellipse cx="148" cy="114" rx="10" ry="6"/></g>
    </g>
  </g>
  <g class="orbit">
    <path d="M97 98a149 149 0 0 1 74 -40" fill="none" stroke="#479fd8" stroke-width="4" stroke-linecap="round" stroke-dasharray="2 12"/>
    <g transform="translate(200 55) scale(1.9)" stroke="#479fd8" stroke-width="1.4" stroke-linejoin="round">
      <path d="M-2 -2l-7 -11h6l11 11z" fill="#ff8fb1"/>
      <path d="M-13 -3l-4 -8h5l7 8z" fill="#ff8fb1"/>
      <rect x="-15" y="-5" width="32" height="10" rx="5" fill="#fff"/>
      <path d="M0 1l-8 12h6l12 -12z" fill="#ff8fb1"/>
      <circle cx="10" cy="-1" r="2" fill="#479fd8" stroke="none"/>
    </g>
  </g>
  <g class="float">
    <path d="M46 92l8 22M74 92l-8 22" stroke="#a9785a" stroke-width="2"/>
    <ellipse cx="60" cy="68" rx="26" ry="30" fill="#ff8fa8"/>
    <ellipse cx="60" cy="68" rx="11" ry="30" fill="#ffd166"/>
    <rect x="52" y="112" width="16" height="12" rx="3" fill="#a9785a"/>
  </g>
  <g class="float" style="animation-delay:-1.1s">
    <path d="${CLOUD}" fill="#fff" transform="translate(30 318) scale(1.5)"/>
    <path d="${CLOUD}" fill="#fff" transform="translate(300 290) scale(1.2)"/>
  </g>
  ${stars}${hearts}
</svg>
<div id="portal"></div>
<script>
  // Cánh cổng mở từ giữa trái đất, giãn đúng vào chỗ cửa sổ app sắp hiện (null: chỉ lao vào rồi thôi).
  window.dive = (to) => {
    document.body.classList.add('dive')
    const done = new Promise((resolve) => setTimeout(resolve, ${DIVE_MS}))
    if (to) {
      const size = 190
      const px = (rect) => ({ left: rect.x + 'px', top: rect.y + 'px', width: rect.width + 'px', height: rect.height + 'px' })
      const from = { x: (innerWidth - size) / 2, y: (innerHeight - size) / 2, width: size, height: size }
      document.getElementById('portal').animate([
        { ...px(from), borderRadius: '50%', background: '#5aa4ea', opacity: 0 },
        { opacity: 1, background: '#bfe0fb', offset: 0.35 },
        { ...px(to), borderRadius: '12px', background: '#f5f6f8', opacity: 1 }
      ], { duration: ${DIVE_MS} * 0.62, delay: ${DIVE_MS} * 0.38, easing: 'cubic-bezier(0.65, 0, 0.25, 1)', fill: 'forwards' })
    }
    return done
  }
</script>`
