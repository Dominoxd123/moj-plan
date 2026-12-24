// Dymek z wartością: pod myszą, pod palcem i przy strzałkach na klawiaturze.
export function wlaczDymek() {
  const d = document.createElement('div');
  d.className = 'dymek';
  d.setAttribute('role', 'status');
  document.body.append(d);
  let gdzie = null;
  const schowaj = () => { gdzie?.classList.remove('pod'); gdzie = null; d.classList.remove('widac'); };
  function pokaz(e) {
    if (e === gdzie) return;
    schowaj();
    if (!e) return;
    gdzie = e;
    e.classList.add('pod');
    const [wartosc, czego] = e.dataset.opis.split('|'), b = document.createElement('b'), s = document.createElement('span');
    b.textContent = wartosc;
    s.textContent = czego;
    d.replaceChildren(b, s);
    const r = e.getBoundingClientRect(), pole = e.closest('.pole-wykresu')?.getBoundingClientRect() || r, w = d.offsetWidth;
    d.style.left = `${Math.max(8, Math.min(innerWidth - w - 8, r.left + r.width / 2 - w / 2))}px`;
    d.style.top = `${Math.max(8, pole.top - d.offsetHeight - 6)}px`;
    d.classList.add('widac');
  }
  const pod = (e) => {
    const x = document.elementFromPoint(e.clientX, e.clientY), w = x?.closest?.('[data-wykres]');
    if (!w) { schowaj(); return; }
    const o = x.closest('[data-opis]');
    if (o) pokaz(o);
  };
  document.addEventListener('pointermove', pod);
  document.addEventListener('pointerdown', pod);
  document.addEventListener('scroll', schowaj, { passive: true, capture: true });
  document.addEventListener('focusout', (e) => { if (e.target.matches?.('[data-wykres]')) schowaj(); });
  document.addEventListener('keydown', (e) => {
    if (!e.target.matches?.('[data-wykres]') || !['ArrowLeft', 'ArrowRight'].includes(e.key)) return;
    const lista = [...e.target.querySelectorAll('[data-opis]')], i = lista.indexOf(gdzie), krok = e.key === 'ArrowLeft' ? -1 : 1;
    if (!lista.length) return;
    e.preventDefault();
    pokaz(i < 0 ? lista.at(krok < 0 ? -1 : 0) : lista[Math.max(0, Math.min(lista.length - 1, i + krok))]);
  });
  return schowaj;
}
