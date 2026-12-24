// Robot jako rysunek techniczny w półprzekroju: z lewej obudowa, z prawej mechanizm w środku.
import { czesc } from './robot-wspolne.js';

const zeby = (cx, cy, r, n, d) => Array.from({ length: n }, (_, i) => {
  const a = (i / n) * 2 * Math.PI, s = 0.32 * (2 * Math.PI / n);
  const p = (kat, pr) => `${(cx + pr * Math.cos(kat)).toFixed(1)} ${(cy + pr * Math.sin(kat)).toFixed(1)}`;
  return `${i ? 'L' : 'M'}${p(a - s * 1.3, r)}L${p(a - s * 0.7, r + d)}L${p(a + s * 0.7, r + d)}L${p(a + s * 1.3, r)}`;
}).join('') + 'Z';
const sruba = (x, y, r = 3.6, kat = 35) => {
  const a = kat * Math.PI / 180, dx = r * 0.6 * Math.cos(a), dy = r * 0.6 * Math.sin(a);
  return `<circle class="f" cx="${x}" cy="${y}" r="${r}"/><path class="c" d="M${x - dx} ${y - dy}L${x + dx} ${y + dy}"/>`;
};
const linie = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('');

const glowa = `
  <path class="f g" d="M260 46C208 46 168 84 163 146L161 188H260Z"/>
  <path class="c" d="M260 58C222 60 192 92 188 142L186 188M260 46V188M163 146C192 138 226 134 260 134"/>
  <path class="c" d="M200 84C212 70 230 61 248 58"/>
  ${sruba(176, 174)}${sruba(248, 176, 3.6, 80)}${sruba(174, 150, 3, 10)}${sruba(248, 122, 3, 60)}
  <path class="f kresk" d="M260 46C312 46 352 84 357 146L359 188H346L344 148C339 94 304 59 260 59Z"/>
  <path class="f mos" d="${zeby(298, 116, 25, 16, 5)}"/>
  <circle class="f" cx="298" cy="116" r="17"/><circle class="c" cx="298" cy="116" r="11"/><circle class="f mos" cx="298" cy="116" r="4.5"/>
  ${linie(5, (i) => { const a = i * 1.2566 - 0.6; return `<path class="c" d="M${298 + 5 * Math.cos(a)} ${116 + 5 * Math.sin(a)}L${298 + 16 * Math.cos(a)} ${116 + 16 * Math.sin(a)}"/>`; })}
  <path class="f mos" d="${zeby(270, 88, 10, 9, 3.6)}"/><circle class="f" cx="270" cy="88" r="3"/>
  <path class="f" d="M264 156H340V178H264Z"/>
  ${linie(4, (i) => `<rect class="f ${i % 2 ? 'g' : 'mos'}" x="${270 + i * 17}" y="161" width="11" height="8"/>`)}
  <path class="c" d="M266 174H338M322 132V156M330 126V156"/>
  <path class="f" d="M254 36H266L264 46H256Z"/>`;

const wyglad = `
  <path class="f" d="M160 193H260V292L246 306L222 298L198 312L176 288C165 262 160 230 160 193Z"/>
  <path class="f g" d="M160 193H260V205C230 201 206 204 186 214L164 218Z"/>
  <path class="c" d="M260 226L243 274L260 283M176 288C190 282 200 270 204 262M243 274C232 282 222 290 222 298"/>
  <path class="c" d="M170 262C178 266 188 264 196 258"/>
  <circle class="f" cx="209" cy="236" r="28"/><circle class="f" cx="209" cy="236" r="22"/>
  ${sruba(170, 206, 3, 70)}${sruba(182, 280, 3, 20)}${sruba(250, 212, 3, 0)}
  <path class="f kresk" d="M360 193H347C347 228 341 258 333 282L344 288C355 262 360 230 360 193Z"/>
  <path class="f kresk" d="M260 193H347V203H260Z"/>
  <circle class="f" cx="311" cy="236" r="28"/><circle class="f" cx="311" cy="236" r="22"/>
  <path class="c" d="M311 203V214M311 258V269M278 236H289M333 236H346"/>
  <path class="f mos" d="M270 262H292V282H270Z"/><path class="c" d="M281 262V246L289 240M274 268H288M274 274H288"/>
  <circle class="f" cx="281" cy="246" r="3"/>
  <path class="c" d="M260 226L272 270L260 283"/>`;

const rozwoj = `
  <circle class="f" cx="146" cy="244" r="23"/><circle class="f g" cx="146" cy="244" r="16"/><circle class="f mos" cx="146" cy="244" r="6"/>
  ${linie(6, (i) => { const a = i * Math.PI / 3; return `<circle class="f" cx="${(146 + 19.5 * Math.cos(a)).toFixed(1)}" cy="${(244 + 19.5 * Math.sin(a)).toFixed(1)}" r="1.6"/>`; })}
  <path class="f g" d="M174 294L198 319L222 305L246 313L260 300V394C222 394 190 374 180 338Z"/>
  <path class="c" d="M184 330C194 338 204 340 214 340M210 384C206 372 206 362 212 352"/>
  <path class="f" d="M216 334H260V350H220Z"/>${linie(5, (i) => `<path class="c" d="M${224 + i * 8} 334V350"/>`)}
  ${sruba(196, 334, 3, 50)}${sruba(240, 378, 3, 15)}
  <path class="f kresk" d="M346 294C342 340 316 394 260 394V381C302 381 328 338 333 288Z"/>
  <path class="f" d="M362 222H398V268H362Z"/><path class="c" d="M362 230H398M362 260H398M368 222V214H392V222"/>
  <path class="f mos" d="${zeby(372, 245, 9, 10, 3.4)}"/><circle class="f" cx="372" cy="245" r="3.4"/>
  <path class="f" d="M366 249L322 318L329 322L377 253Z"/><circle class="f mos" cx="325.500" cy="320" r="5"/>
  <path class="f mos" d="M260 334H300V349H260Z"/>${linie(5, (i) => `<path class="c" d="M${267 + i * 7.4} 334V349"/>`)}
  <path class="f" d="M266 358L284 352V378L266 372Z"/><path class="f g" d="M284 352L298 346V376L284 378"/>
  <path class="c" d="M262 306H318M262 312H312"/>`;

const cialo = `
  ${linie(5, (i) => `<rect class="f ${i % 2 ? '' : 'g'}" x="${212 - (i === 4 ? 4 : 0)}" y="${398 + i * 10}" width="${48 + (i === 4 ? 4 : 0)}" height="10" rx="4"/>`)}
  <path class="f" d="M134 486V472C158 456 186 450 206 448H260V486Z"/>
  <path class="c" d="M134 476H260M158 464L164 476M184 456L188 476M232 448V476"/>
  ${sruba(148, 481, 2.6, 0)}${sruba(200, 466, 3.4, 45)}
  <path class="f" d="M260 398H270V472H260Z"/>
  <path class="c" d="${linie(6, (i) => `M270 ${404 + i * 7}L288 ${408 + i * 7}L270 ${411 + i * 7}`)}"/>
  <path class="f mos" d="M296 398H304V424H296Z"/><path class="f g" d="M291 422H309V456H291Z"/><path class="c" d="M291 430H309"/>
  <path class="f kresk" d="M386 486V472C362 456 334 450 314 448H309V460C334 462 352 468 366 476H260V486Z"/>
  ${linie(4, (i) => `<circle class="f mos" cx="${280 + i * 16}" cy="468" r="5"/>`)}`;

const oko = (x) => `<g class="oko">
  <g class="otwarte"><circle class="teczowka" cx="${x}" cy="236" r="13"/><circle class="zrenica" cx="${x}" cy="236" r="6"/><circle class="blysk" cx="${x - 4}" cy="231" r="2.6"/></g>
  <g class="zamkniete"><circle class="powieka" cx="${x}" cy="236" r="22"/><path class="c gr" d="M${x - 21} 241C${x - 12} 250 ${x + 12} 250 ${x + 21} 241"/><path class="c" d="M${x - 17} 228C${x - 9} 221 ${x + 9} 221 ${x + 17} 228"/></g>
</g>`;

// Odnośniki: kropka na części, linia do marginesu, podpis z liczbą.
const odnosnik = (id, d, [kx, ky], [x, y], kotwica) => `<g class="odnosnik" data-odnosnik="${id}">
  <path d="${d}"/><circle cx="${kx}" cy="${ky}" r="3.4"/>
  <text x="${x}" y="${y}" text-anchor="${kotwica}" class="nazwa"></text><text x="${x}" y="${y + 31}" text-anchor="${kotwica}" class="ile"></text></g>`;

export const robotRysunek = () => `<svg class="robot rysunek" viewBox="0 0 520 512" role="img" aria-label="Rysunek głowy robota">
  <defs><pattern id="kreska" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path d="M0 0V6" class="kr"/></pattern></defs>
  <path class="os" d="M260 14V504M126 236H412"/>
  ${czesc('cialo', [130, 396, 260, 92], cialo, 'ra')}
  ${czesc('rozwoj', [120, 212, 282, 184], rozwoj, 'ra')}
  ${czesc('wyglad', [158, 191, 204, 124], wyglad, 'ra')}
  ${czesc('glowa', [158, 34, 204, 156], glowa, 'ra')}
  ${oko(209)}${oko(311)}
  <path class="ziemia" d="M116 486H404"/>
  ${odnosnik('glowa', 'M318 92L404 58H516', [318, 92], [516, 48], 'end')}
  ${odnosnik('wyglad', 'M186 222L112 166H4', [186, 222], [4, 156], 'start')}
  ${odnosnik('rozwoj', 'M312 366L408 344H516', [312, 366], [516, 334], 'end')}
  ${odnosnik('cialo', 'M176 470L108 404H4', [176, 470], [4, 394], 'start')}
</svg>`;
