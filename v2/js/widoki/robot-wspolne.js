// Wspólne dla obu rysunków: część wypełnia się od dołu, a pełny komplet otwiera oczy.
export const CZESCI = ['cialo', 'glowa', 'wyglad', 'rozwoj'];

// Każda część to dwa rysunki tego samego kształtu: zgaszony i zapalony, przycięty do wysokości wypełnienia.
export function czesc(id, [x, y, w, h], ksztalt, przedrostek) {
  return `<clipPath id="${przedrostek}-${id}"><rect x="${x}" y="${y + h}" width="${w}" height="0" data-klip="${id}" data-y="${y}" data-h="${h}"/></clipPath>
  <g class="zgaszona" data-czesc="${id}">${ksztalt}</g>
  <g class="zapalona" clip-path="url(#${przedrostek}-${id})">${ksztalt}</g>`;
}

const spokojnie = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

export function ustawRobota(svg, { czesci, obudzony }, odRazu = false) {
  for (const id of CZESCI) {
    const r = svg.querySelector(`[data-klip="${id}"]`);
    const y = +r.dataset.y, h = +r.dataset.h, cel = czesci[id] ?? 0;
    const od = +(r.dataset.jest || 0);
    svg.querySelector(`[data-czesc="${id}"]`).classList.toggle('zablokowana', czesci[id] == null);
    cancelAnimationFrame(r.klatka);
    const ustaw = (v) => {
      r.dataset.jest = v;
      r.setAttribute('y', y + h * (1 - v));
      r.setAttribute('height', h * v);
    };
    if (odRazu || spokojnie() || od === cel) { ustaw(cel); continue; }
    const t0 = performance.now();
    const krok = (t) => {
      const p = Math.min(1, (t - t0) / 700), e = 1 - (1 - p) ** 3;
      ustaw(od + (cel - od) * e);
      if (p < 1) r.klatka = requestAnimationFrame(krok);
    };
    r.klatka = requestAnimationFrame(krok);
  }
  // Powieki mają kolor twarzy dopiero, gdy wypełnienie sięga oczu.
  svg.classList.toggle('twarz', (czesci.wyglad ?? 0) >= 0.5);
  svg.classList.toggle('obudzony', obudzony);
}
