// Góra: światełko idzie szlakiem na szczyt, a pozycja to procent dnia. Noc przechodzi w świt.
// Rysunek ma 400×340 jednostek, a pasma i las ciągną się na boki, żeby wypełnić szeroki ekran.
const BOK = 900;

export function losowe(s) {
  return () => {
    s = (s + 0x6D2B79F5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const skladowe = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
export const mieszaj = (a, b, t) => {
  const A = skladowe(a), B = skladowe(b), x = Math.max(0, Math.min(1, t));
  return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * x)).join(' ')})`;
};
export function poszarp(pkt, moc, los, razy = 4) {
  for (let k = 0; k < razy; k++) {
    const o = [pkt[0]];
    for (let i = 1; i < pkt.length; i++) {
      const a = pkt[i - 1], b = pkt[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
      o.push([(a[0] + b[0]) / 2 + (los() - 0.5) * moc * L * 0.35, (a[1] + b[1]) / 2 + (los() - 0.5) * moc * L * 0.6], b);
    }
    pkt = o;
  }
  return pkt;
}
export const linia = (p, start = 'M') => p.map((q, i) => `${i ? 'L' : start}${q[0].toFixed(1)} ${q[1].toFixed(1)}`).join('');

// Szlak jako gęsta łamana, więc każde miejsce na nim da się policzyć bez przeglądarki.
const ZAKRETY = [[38, 322], [120, 306], [176, 300], [150, 280], [92, 268], [112, 252], [176, 246], [196, 232], [168, 216], [132, 208], [150, 192], [190, 186], [206, 170], [190, 156], [176, 146], [196, 132], [210, 118], [204, 100], [212, 76]];
const SZLAK = (() => {
  const p = [ZAKRETY[0]];
  for (let i = 1; i < ZAKRETY.length - 1; i++) {
    const a = p.at(-1), c = ZAKRETY[i], b = [(c[0] + ZAKRETY[i + 1][0]) / 2, (c[1] + ZAKRETY[i + 1][1]) / 2];
    for (let k = 1; k <= 12; k++) {
      const t = k / 12, u = 1 - t;
      p.push([0, 1].map((n) => u * u * a[n] + 2 * u * t * c[n] + t * t * b[n]));
    }
  }
  p.push(ZAKRETY.at(-1));
  let suma = 0;
  return p.map((q, i) => { if (i) suma += Math.hypot(q[0] - p[i - 1][0], q[1] - p[i - 1][1]); return { x: q[0], y: q[1], droga: suma }; });
})();
export function naSzlaku(ile) {
  const cel = Math.max(0, Math.min(1, ile)) * SZLAK.at(-1).droga;
  const i = Math.max(1, SZLAK.findIndex((q) => q.droga >= cel - 1e-9)), a = SZLAK[i - 1], b = SZLAK[i];
  const t = b.droga > a.droga ? (cel - a.droga) / (b.droga - a.droga) : 0;
  return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, i };
}
const przebyte = (ile) => {
  const k = naSzlaku(ile);
  return linia([...SZLAK.slice(0, k.i).map((q) => [q.x, q.y]), [k.x, k.y]]);
};
const OBOZY = [0.25, 0.5, 0.75];

const choinka = (x, y, h) => `M${x.toFixed(1)} ${(y - h).toFixed(1)}${[[0.24, 0.42], [-0.1], [0.2, 0.36], [-0.1], [0.18, 0.34], [-0.84], [0.18, -0.34], [-0.1], [0.2, -0.36], [-0.1]].map(([a, b]) => (b == null ? `h${(a * h).toFixed(1)}` : `l${(a * h).toFixed(1)} ${(b * h).toFixed(1)}`)).join('')}Z`;

let numer = 0;

export function rysunekGory(id) {
  // Każdy kolor zależy od postępu dnia, więc zapamiętujemy przepisy na kolory.
  const kolory = [];
  const farba = (noc, dzien, f = (t) => t, cecha = 'fill') => { kolory.push([cecha, (t) => mieszaj(noc, dzien, f(t))]); return `data-kolor="${kolory.length - 1}"`; };
  // Trzeci kolor to fiolet przed świtem, żeby niebo po drodze nie szarzało.
  const zorza = (noc, przed, dzien, cecha = 'fill') => { kolory.push([cecha, (t) => (t < 0.6 ? mieszaj(noc, przed, t / 0.6) : mieszaj(przed, dzien, (t - 0.6) / 0.4))]); return `data-kolor="${kolory.length - 1}"`; };
  const los = losowe(7);
  let gwiazdy = '';
  for (let i = 0; i < 330; i++) gwiazdy += `<circle cx="${(200 + (los() - 0.5) * 1500).toFixed(1)}" cy="${(170 - los() * 420).toFixed(1)}" r="${(0.5 + los() * 0.9).toFixed(2)}" opacity="${(0.35 + los() * 0.6).toFixed(2)}"/>`;

  const pasmo = (pkt, ziarno, moc) => linia(poszarp(pkt, moc, losowe(ziarno)));
  const dalekie = `${pasmo([[-BOK, 190], [-760, 150], [-640, 205], [-520, 146], [-410, 198], [-330, 140], [-240, 192], [-150, 152], [-70, 196], [0, 205], [50, 170], [95, 196], [150, 150], [240, 205], [300, 158], [350, 190], [400, 160], [470, 200], [560, 138], [650, 196], [740, 150], [860, 204], [960, 148], [1080, 196], [1190, 156], [400 + BOK, 190]], 3, 0.5)}V341H${-BOK}Z`;
  const blizsze = `${pasmo([[-BOK, 250], [-700, 214], [-560, 262], [-400, 208], [-250, 258], [-130, 232], [-20, 280], [80, 300], [330, 300], [420, 268], [520, 226], [640, 264], [780, 212], [930, 262], [1100, 222], [400 + BOK, 256]], 31, 0.4)}V341H${-BOK}Z`;

  const szczyt = [212, 72];
  const lewa = poszarp([[0, 318], [60, 262], [104, 222], [142, 168], [176, 118], szczyt], 0.42, losowe(11));
  const prawa = poszarp([szczyt, [243, 112], [276, 158], [318, 214], [360, 252], [400, 300]], 0.42, losowe(12));
  const gran = poszarp([szczyt, [204, 118], [226, 160], [206, 212], [232, 268], [214, 340]], 0.55, losowe(13));
  const ponad = (e, y) => e.filter((q) => q[1] < y);
  const sL = ponad(lewa, 162), sP = ponad(prawa, 158), sG = ponad(gran, 176), dolG = sG.at(-1);
  const brzegL = poszarp([sL[0], [158, 150], [168, 170], [182, 152], [192, 178], dolG], 0.5, losowe(21), 2);
  const brzegP = poszarp([dolG, [228, 150], [238, 166], [250, 142], sP.at(-1)], 0.5, losowe(22), 2);
  const zleby = [[[120, 214], [150, 262]], [[80, 262], [118, 300]], [[160, 190], [176, 232]], [[262, 190], [250, 236]], [[306, 232], [288, 280]], [[182, 250], [196, 296]]]
    .map(([a, b]) => linia(poszarp([a, b], 0.5, losowe(a[0]), 3))).join('');

  const l = losowe(5);
  const las = [];
  for (let i = 0; i < 70; i++) {
    const x = l() * 400, brzeg = Math.abs(x - 200) / 200, y = 338 - l() * 26 * (0.35 + brzeg), h = 16 + l() * 20 * (0.5 + brzeg);
    if (x > 20 && x < 215 && y < 322) continue;
    las.push([x, y, h, l()]);
  }
  for (let x = 6; x < BOK; x += 4.5) for (const s of [-x, 400 + x]) las.push([s + l() * 4, 340 - l() * 36, 18 + l() * 30, l()]);
  // Dalsze drzewa rysujemy pierwsze, a odcieni jest kilka, żeby rysunek był lekki.
  const drzewa = las.sort((a, b) => a[1] - b[1]).map(([x, y, h, o]) => `<path d="${choinka(x, y, h)}" fill="${mieszaj('#0c1832', '#22345a', Math.round(o * 5) / 5)}"/>`).join('');

  const html = `<svg class="gora" viewBox="0 0 400 340" preserveAspectRatio="xMidYMax meet" role="img" xmlns="http://www.w3.org/2000/svg">
  <defs><linearGradient id="n${id}" gradientUnits="userSpaceOnUse" x1="0" y1="51" x2="0" y2="289"><stop offset="0" ${farba('#0f1d3d', '#2b4a7d', undefined, 'stop-color')}/><stop offset="1" ${zorza('#24396a', '#7f6b88', '#f0c98a', 'stop-color')}/></linearGradient>
  <radialGradient id="s${id}"><stop offset="0" stop-color="#ffe9b8" stop-opacity=".95"/><stop offset="1" stop-color="#ffd98a" stop-opacity="0"/></radialGradient>
  <radialGradient id="c${id}"><stop offset="0" stop-color="#ffd98a" stop-opacity=".6"/><stop offset="1" stop-color="#ffd98a" stop-opacity="0"/></radialGradient></defs>
  <rect x="${-BOK}" y="-900" width="${400 + 2 * BOK}" height="1242" fill="url(#n${id})"/>
  <g data-gwiazdy fill="#faf5ea">${gwiazdy}</g>
  <g data-slonce><circle cx="292" r="80" fill="url(#s${id})"/><circle cx="292" r="19" fill="#ffe7b0"/></g>
  <path d="${dalekie}" ${zorza('#2a4274', '#6a6890', '#a59da6')}/>
  <path d="${blizsze}" ${farba('#233866', '#77799a', (t) => t * 0.9)}/>
  <path d="${linia(lewa)}${linia(gran, 'L')}L-160 341Z" ${farba('#3d578c', '#efe0c2', (t) => t * 0.85)}/>
  <path d="${linia(gran)}L540 341L400 300${linia([...prawa].reverse(), 'L')}Z" ${farba('#1d3160', '#5b628a', (t) => t * 0.7)}/>
  <path d="${linia(sL)}${linia(sG, 'L')}${linia([...brzegL].reverse(), 'L')}Z" ${farba('#c3cde2', '#fffaf0')}/>
  <path d="${linia(sG)}${linia(brzegP, 'L')}${linia([...sP].reverse(), 'L')}Z" ${farba('#7f93bd', '#d9d2d6')}/>
  <path d="${zleby}" fill="none" stroke-width="2" stroke-linecap="round" opacity=".45" ${farba('#142449', '#4b4a68', undefined, 'stroke')}/>
  <path d="${linia(SZLAK.map((q) => [q.x, q.y]))}" fill="none" stroke-width="2" stroke-dasharray="1 5" stroke-linecap="round" ${farba('#9fb0d6', '#8a6a3a', (t) => t * 0.8, 'stroke')}/>
  <path data-przebyte fill="none" stroke="#e0a63f" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
  ${drzewa}
  ${OBOZY.map((q) => { const a = naSzlaku(q); return `<g class="oboz" data-oboz="${q}" transform="translate(${a.x.toFixed(1)} ${a.y.toFixed(1)})"><path d="M-8 3L0-10L8 3Z"/><path d="M0-10V3"/></g>`; }).join('')}
  <g class="flaga"><path d="M212 76V44" stroke="#5a3a1c" stroke-width="2.4"/><path class="platno" d="M213 45Q226 40 238 47Q228 52 238 59Q225 56 213 61Z" fill="#c4452f"/></g>
  <g data-swiatlo class="swiatlo"><circle class="blask" r="30" fill="url(#c${id})"/><circle r="12" fill="#ffe2a0" opacity=".35"/><circle r="5.5" fill="#fff6dc" stroke="#e0a63f" stroke-width="2"/></g></svg>`;
  return { html, kolory };
}

const spokojnie = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

export function nowaGora() {
  const { html, kolory } = rysunekGory(++numer);
  const svg = document.createRange().createContextualFragment(html).firstElementChild;
  const jeden = (s) => svg.querySelector(s);
  const kolorowe = [...svg.querySelectorAll('[data-kolor]')].map((e) => [e, ...kolory[e.dataset.kolor]]);
  const gwiazdy = jeden('[data-gwiazdy]'), slonce = jeden('[data-slonce]'), zloto = jeden('[data-przebyte]'), swiatlo = jeden('[data-swiatlo]');
  let jest = 0, klatka;

  function pokaz(t) {
    jest = t;
    for (const [e, cecha, kolor] of kolorowe) e.setAttribute(cecha, kolor(t));
    gwiazdy.setAttribute('opacity', Math.max(0, 1 - t * 1.08));
    slonce.setAttribute('transform', `translate(0 ${250 - 225 * Math.max(0, t - 0.5)})`);
    slonce.setAttribute('opacity', t < 0.6 ? 0 : Math.min(1, (t - 0.6) * 4));
    zloto.setAttribute('d', przebyte(t));
    const p = naSzlaku(t);
    swiatlo.setAttribute('transform', `translate(${p.x.toFixed(2)} ${(p.y - 4).toFixed(2)})`);
    for (const o of svg.querySelectorAll('[data-oboz]')) o.classList.toggle('zapalony', t >= +o.dataset.oboz - 1e-6);
    svg.classList.toggle('szczyt', t >= 1);
  }

  return {
    svg,
    ustaw(procent, odRazu = false) {
      const cel = Math.max(0, Math.min(1, procent / 100)), od = jest;
      svg.setAttribute('aria-label', cel === 1 ? 'Góra o świcie. Flaga stoi na szczycie.' : `Góra. Światełko przeszło ${Math.round(cel * 100)}% szlaku na szczyt.`);
      cancelAnimationFrame(klatka);
      if (odRazu || spokojnie() || od === cel) { pokaz(cel); return; }
      const czas = Math.min(2600, 900 + 2400 * Math.abs(cel - od)), t0 = performance.now();
      const krok = (teraz) => {
        const p = Math.max(0, Math.min(1, (teraz - t0) / czas)), e = p < 0.5 ? 4 * p ** 3 : 1 - (2 - 2 * p) ** 3 / 2;
        pokaz(p < 1 ? od + (cel - od) * e : cel);
        if (p < 1) klatka = requestAnimationFrame(krok);
      };
      klatka = requestAnimationFrame(krok);
    },
  };
}
