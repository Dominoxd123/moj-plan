// Półka: co jest, do czego służy, co się kończy i co kupić.
export function polka(dane, stan) {
  const lista = (dane.kosmetyki || []).map((k) => {
    const z = stan.polka[k.id] || {}, mam = z.mam ?? !!k.mam;
    return { ...k, mam, konczySie: mam && !!z.konczySie, kupione: z.kupione || k.kupione || null, odstawiony: /odstawion/i.test(k.do || '') };
  });
  return {
    lista, mam: lista.filter((k) => k.mam && !k.konczySie && !k.odstawiony),
    doKupienia: lista.filter((k) => k.konczySie || !k.mam), odstawione: lista.filter((k) => k.mam && !k.konczySie && k.odstawiony),
    ileMam: lista.filter((k) => k.mam).length, ileSieKonczy: lista.filter((k) => k.konczySie).length,
  };
}

// co: „konczySie” (przełącznik), „kupione” albo „skonczylSie”
export function oznaczKosmetyk(stan, id, co, k) {
  const z = stan.polka[id] ||= {};
  if (co === 'konczySie') z.konczySie = !z.konczySie;
  else if (co === 'kupione') Object.assign(z, { mam: true, konczySie: false, kupione: k });
  else Object.assign(z, { mam: false, konczySie: false });
}
