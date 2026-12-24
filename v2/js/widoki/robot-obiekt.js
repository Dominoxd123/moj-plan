// Robot jako przedmiot: kość słoniowa i mosiądz, światło z lewej góry. Zgaszone części są z granatowego metalu.
import { czesc } from './robot-wspolne.js';

const linie = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('');
const lustro = (s) => `${s}<g transform="matrix(-1 0 0 1 420 0)">${s}</g>`;
const nit = (x, y, r = 3.2) => `<circle class="m2" cx="${x}" cy="${y}" r="${r}"/><circle class="bl" cx="${x - r * 0.3}" cy="${y - r * 0.35}" r="${r * 0.35}"/>`;

const cialo = `
  <path class="mk" d="M172 384H248V436H172Z"/>
  ${linie(9, (i) => `<path class="cn" d="M${178 + i * 8} 386V430"/>`)}
  <path class="m1" d="M166 392H254V400H166ZM164 420H256V430H164Z"/>
  <path class="ot" d="M150 428H270V456H150Z"/>
  <path class="k1" d="M52 512C56 468 104 446 164 434C176 452 244 452 256 434C316 446 364 468 368 512Z"/>
  <path class="ci" d="M210 446C246 447 254 440 256 434C316 446 364 468 368 512H262C262 484 240 458 210 446Z"/>
  <path class="m2" d="M160 435C172 460 248 460 260 435L268 437C252 472 168 472 152 437Z"/>
  <path class="cn" d="M112 452C100 470 96 490 96 512M308 452C320 470 324 490 324 512"/>
  <path class="sw" d="M70 492C80 470 110 458 142 450"/>
  ${nit(124, 470)}${nit(296, 470)}`;

const rozwoj = `
  ${lustro(`<circle class="mk" cx="98" cy="236" r="35"/><circle class="m1" cx="98" cy="236" r="29"/><circle class="k1" cx="98" cy="236" r="20"/><circle class="m2" cx="98" cy="236" r="10"/><circle class="bl" cx="94" cy="231" r="3"/>
  <path class="m1" d="M93 202L96 128H100L103 202Z"/><circle class="m1" cx="98" cy="124" r="6"/>`)}
  <path class="ot" d="M122 262H298L284 330H136Z"/>
  <path class="m1" d="M126 284C126 336 146 382 184 396H236C274 382 294 336 294 284L262 312H158Z"/>
  <path class="ci" d="M236 396C274 382 294 336 294 284L268 306C268 346 256 378 236 396Z"/>
  <path class="ot" d="M172 334C190 339 230 339 248 334C246 343 232 347 210 347C188 347 174 343 172 334Z"/>
  <path class="sw" style="stroke-width:1.6" d="M180 351C198 355 222 355 238 351"/>
  ${linie(3, (r) => linie(7 - r * 2, (i) => `<circle class="ot" cx="${210 + (i - (6 - r * 2) / 2) * 9}" cy="${364 + r * 8}" r="2.3"/>`))}
  <path class="cn" d="M146 326C150 346 158 362 168 372"/>
  <path class="sw" d="M137 316C140 344 152 368 172 384"/>
  ${nit(150, 322)}${nit(270, 322)}`;

const wyglad = `
  <path class="k1" d="M114 190C150 176 270 176 306 190C310 236 304 272 290 296C268 304 250 306 238 320H182C170 306 152 304 130 296C116 272 110 236 114 190Z"/>
  <path class="ci" d="M306 190C310 236 304 272 290 296C268 304 250 306 238 320H222C232 300 274 292 282 262C288 240 288 210 284 184C292 186 300 188 306 190Z"/>
  <path class="ci2" d="M210 204L226 280C222 290 214 292 210 292Z"/><path class="sw2" d="M208 206L195 279C198 288 204 291 209 291Z"/>
  <path class="cn" d="M194 280C188 292 160 288 146 274M226 280C232 292 260 288 274 274"/>
  <path class="cn" d="M196 306C204 303 216 303 224 306"/>
  ${lustro('<path class="ot" d="M132 240C138 218 184 214 198 238C190 260 146 264 132 240Z"/><path class="m1" d="M124 214C140 196 178 194 202 212L200 220C178 204 146 206 126 222Z"/>')}
  <path class="sw" d="M122 206C121 236 126 262 136 284"/>`;

const glowa = `
  <path class="k1" d="M112 186C102 98 146 40 210 40C274 40 318 98 308 186C270 170 150 170 112 186Z"/>
  <path class="ci" d="M236 43C290 54 316 106 308 186C298 182 286 179 272 177C282 122 270 74 236 43Z"/>
  ${lustro('<path class="cn" d="M176 47C146 76 134 120 138 178M192 42C174 76 166 122 168 173"/>')}
  <path class="m1" d="M200 42L210 14L220 42L225 172H195Z"/><path class="ci2" d="M210 14L220 42L225 172H210Z"/>
  <path class="m2" d="M110 190C150 172 270 172 310 190L309 180C270 162 150 162 111 180Z"/>
  <circle class="mk" cx="210" cy="120" r="21"/><circle class="ot" cx="210" cy="120" r="16"/>
  <path class="zar" d="M201 126C201 112 207 112 207 120C207 128 213 128 213 120C213 112 219 112 219 126"/>
  <path class="sw" d="M124 142C128 104 146 74 172 58"/>
  ${nit(128, 160)}${nit(292, 160)}`;

const oko = (x) => `<g class="oko"><clipPath id="ob-oko${x}"><path d="M${x - 33} 240C${x - 27} 218 ${x + 19} 214 ${x + 33} 238C${x + 25} 260 ${x - 19} 264 ${x - 33} 240Z"/></clipPath>
  <g clip-path="url(#ob-oko${x})"><circle class="swiatlo" cx="${x}" cy="238" r="34"/><circle class="teczowka" cx="${x}" cy="238" r="14"/><circle class="zrenica" cx="${x}" cy="238" r="6"/><circle class="blysk" cx="${x - 5}" cy="232" r="3"/>
  <path class="powieka" d="M${x - 40} 206H${x + 40}V246C${x + 20} 256 ${x - 20} 256 ${x - 40} 246Z"/></g></g>`;

const przejscie = (id, kolory, x2 = 1, y2 = 0.6) => `<linearGradient id="${id}" x1="0" y1="0" x2="${x2}" y2="${y2}">${kolory.map((k, i) => `<stop offset="${i / (kolory.length - 1)}" stop-color="${k}"/>`).join('')}</linearGradient>`;

export const robotObiekt = () => `<svg class="robot obiekt" viewBox="0 0 420 520" role="img" aria-label="Głowa robota">
  <defs>
    ${przejscie('kosc', ['#fffaf0', '#f1e6d0', '#cdb891'])}
    ${przejscie('mos', ['#f7e2ae', '#c99b52', '#8a5f2a'])}
    ${przejscie('mosPion', ['#7a5224', '#f3d99c', '#b98842', '#6b451c'], 1, 0)}
    ${przejscie('metal', ['#54709f', '#365081', '#22365e'])}
    ${przejscie('metal2', ['#5f7bab', '#3c5789', '#263c67'])}
    <radialGradient id="zarowka"><stop offset="0" stop-color="#ffe9b0"/><stop offset=".45" stop-color="#f0b95a" stop-opacity=".75"/><stop offset="1" stop-color="#f0b95a" stop-opacity="0"/></radialGradient>
  </defs>
  ${czesc('cialo', [40, 382, 340, 134], cialo, 'rb')}
  ${czesc('rozwoj', [56, 112, 308, 288], rozwoj, 'rb')}
  ${czesc('wyglad', [106, 176, 208, 148], wyglad, 'rb')}
  ${czesc('glowa', [100, 10, 220, 184], glowa, 'rb')}
  ${oko(165)}${oko(255)}
</svg>`;
