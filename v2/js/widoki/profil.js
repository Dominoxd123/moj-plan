// Profil całej drogi: pięć szczytów po kolei i światełko w miejscu, do którego już doszedł.
import { linia, losowe, poszarp } from './gora.js';
import { SZCZYTY } from '../silnik/postep.js';

const RAZY = 3, KROK = 2 ** RAZY;
// Skala pierwiastkowa, bo przy zwykłej najniższy szczyt byłby ledwo widoczny.
const wysokosc = (m) => Math.sqrt(m / SZCZYTY.at(-1).metry);

export function ksztalt(W, H) {
  const dol = H - 14, zakres = H * 0.74, y = (u) => dol - zakres * u, x = (i) => W * (0.1 + 0.2 * i);
  const pkt = [[0, y(0.03)]];
  SZCZYTY.forEach((s, i) => {
    pkt.push([x(i), y(wysokosc(s.metry))]);
    const nast = SZCZYTY[i + 1];
    pkt.push(nast ? [x(i) + W * 0.075, y(wysokosc(s.metry) * 0.5)] : [W, y(0.5)]);
  });
  const gran = poszarp(pkt, 0.32, losowe(17), RAZY), szczyty = SZCZYTY.map((s, i) => (2 * i + 1) * KROK);
  // Drobne zęby nie mogą wystawać ponad sam szczyt.
  szczyty.forEach((n) => { for (let j = Math.max(0, n - KROK); j <= Math.min(gran.length - 1, n + KROK); j++) if (j !== n) gran[j][1] = Math.max(gran[j][1], gran[n][1] + 2); });
  return { gran, szczyty, dol };
}

// Gdzie na grani jest ktoś, kto przeszedł część drogi od poprzedniego szczytu do następnego.
export function miejsceNaGrani({ gran, szczyty }, droga) {
  if (!droga.cel) return { x: gran[szczyty.at(-1)][0], y: gran[szczyty.at(-1)][1], i: szczyty.at(-1) };
  const nr = SZCZYTY.indexOf(droga.cel), od = nr ? szczyty[nr - 1] : 0, doo = szczyty[nr];
  const dl = (j) => Math.hypot(gran[j][0] - gran[j - 1][0], gran[j][1] - gran[j - 1][1]);
  let cala = 0;
  for (let j = od + 1; j <= doo; j++) cala += dl(j);
  let zostalo = cala * droga.postep;
  for (let j = od + 1; j <= doo; j++) {
    const d = dl(j);
    if (zostalo <= d) { const t = d ? zostalo / d : 0; return { x: gran[j - 1][0] + (gran[j][0] - gran[j - 1][0]) * t, y: gran[j - 1][1] + (gran[j][1] - gran[j - 1][1]) * t, i: j - 1 }; }
    zostalo -= d;
  }
  return { x: gran[doo][0], y: gran[doo][1], i: doo };
}

function rysunek(W, H, droga, id, klasa) {
  const k = ksztalt(W, H), { gran, szczyty, dol } = k, tu = miejsceNaGrani(k, droga);
  const pasmo = (ziarno, od, skok, amp) => { const l = losowe(ziarno), p = []; for (let x = -20; x <= W + skok; x += skok) p.push([x, od - (p.length % 2 ? amp * (0.6 + l() * 0.6) : 0)]); return `${linia(poszarp(p, 0.4, l, 3))}V${H}H-20Z`; };
  const snieg = szczyty.slice(1).map((n, i) => {
    const s = gran[n], g = 10 + 5 * i, lewo = gran.slice(n - KROK, n + 1).filter((q) => q[1] < s[1] + g), prawo = gran.slice(n, n + KROK + 1).filter((q) => q[1] < s[1] + g);
    if (lewo.length < 2 || prawo.length < 2) return '';
    const a = lewo[0], b = prawo.at(-1), zab = poszarp([b, [(s[0] + b[0]) / 2, b[1] + 5], [s[0], s[1] + g * 0.7], [(s[0] + a[0]) / 2, a[1] + 6], a], 0.4, losowe(40 + i), 1);
    return `<path d="${linia([...lewo, ...prawo.slice(1)])}${linia(zab, 'L')}Z"/>`;
  }).join('');
  const las = (() => { const l = losowe(9); let d = ''; for (let x = -4; x < W + 6; x += 5 + l() * 5) { const h = 9 + l() * 11, w = h * 0.3; d += `M${x.toFixed(1)} ${(H - 6 - h).toFixed(1)}l${w.toFixed(1)} ${h.toFixed(1)}h${(-2 * w).toFixed(1)}Z`; } return d; })();
  const znak = szczyty.map((n, i) => {
    const [x, y] = gran[n];
    return droga.metry >= SZCZYTY[i].metry
      ? `<path d="M${x} ${y}v-20" stroke="#f6efdf" stroke-width="1.8"/><path d="M${x + 1} ${y - 20}q8 -3 14 1q-6 3 0 6q-7 -2 -14 1Z" fill="#dc6a4b"/>`
      : `<circle cx="${x}" cy="${y}" r="3.4" fill="#14264a" stroke="#cdd6e8" stroke-width="1.6"/>`;
  }).join('');
  return `<svg class="${klasa}" viewBox="0 0 ${W} ${H}" aria-hidden="true"><defs><linearGradient id="pg${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5a76ae"/><stop offset="1" stop-color="#1c2f5b"/></linearGradient>
    <radialGradient id="ps${id}"><stop offset="0" stop-color="#ffd98a" stop-opacity=".75"/><stop offset="1" stop-color="#ffd98a" stop-opacity="0"/></radialGradient></defs>
    <path d="${pasmo(3, H * 0.62, W / 14, H * 0.3)}" fill="#1c3160"/><path d="${pasmo(8, H * 0.8, W / 18, H * 0.24)}" fill="#223a6e"/>
    <path d="${linia(gran)}V${H}H0Z" fill="url(#pg${id})"/><g fill="#e9edf5">${snieg}</g>
    <path d="${linia(gran)}" fill="none" stroke="#a9b8d8" stroke-width="1.6" stroke-dasharray="1 5" stroke-linecap="round"/>
    <path d="${linia([...gran.slice(0, tu.i + 1), [tu.x, tu.y]])}" fill="none" stroke="#e0a63f" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="${las}V${H}" fill="#0f1d3b"/><rect y="${dol + 7}" width="${W}" height="${H - dol}" fill="#0f1d3b"/>${znak}
    ${droga.cel ? `<g transform="translate(${tu.x.toFixed(1)} ${(tu.y - 3).toFixed(1)})"><circle class="blask" r="22" fill="url(#ps${id})"/><circle r="5.5" fill="#fff6dc" stroke="#e0a63f" stroke-width="2"/></g>` : ''}</svg>`;
}

// Dwa rysunki o innych proporcjach: na telefonie wyższy, na laptopie szeroki.
export const PROFILE = { telefon: [390, 176], laptop: [1240, 250] };
export function profilDrogi(droga) {
  const etykiety = SZCZYTY.map((s, i) => {
    const stan = droga.metry >= s.metry ? 'zdobyty' : droga.cel === s ? 'nastepny' : 'dalszy';
    const gora = ([W, H]) => { const k = ksztalt(W, H); return (100 * (1 - k.gran[k.szczyty[i]][1] / H)).toFixed(1); };
    return `<li class="${stan}" style="left:${10 + 20 * i}%;--dol:${gora(PROFILE.telefon)}%;--dol-l:${gora(PROFILE.laptop)}%"><b>${s.nazwa}</b><span>${s.metry} m</span></li>`;
  }).join('');
  return `<div class="profil">${rysunek(...PROFILE.telefon, droga, 't', 'tylko-telefon')}${rysunek(...PROFILE.laptop, droga, 'l', 'tylko-laptop')}<ol>${etykiety}</ol></div>`;
}
