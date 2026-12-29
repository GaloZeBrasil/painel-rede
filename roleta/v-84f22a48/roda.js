// Desenhos dos prêmios e a roleta em SVG.
const K = '#3a0f0a';
export const DESENHO = {
  batata: `<g stroke="${K}" stroke-width="3" stroke-linejoin="round"><path fill="#FFC93C" d="M20 40 16 10l9-2 5 30zM33 38V4h9v34zM44 38l5-31 9 2-6 30zM54 40l9-24 8 3-9 24zM10 42 6 20l8-2 6 22z"/><path fill="#E23B2E" d="M8 36c14 8 48 8 62 0l-7 40H15z"/><path fill="#fff" stroke="none" d="M29 52h20v5H29zM32 61h14v5H32z"/></g>`,
  polenta: `<g stroke="${K}" stroke-width="3" stroke-linejoin="round"><path fill="#FFD45E" d="M8 50 46 34l6 11-38 17zM20 34l40-4 1 12-40 5zM26 18l38 8-3 12-38-9z"/><path fill="#fff" d="M4 58h70c-2 12-12 17-35 17S6 70 4 58z"/></g>`,
  mandioca: `<g stroke="${K}" stroke-width="3" stroke-linejoin="round"><path fill="#FFF0C2" d="M12 48 28 12c3-6 13-2 11 4L27 54zM30 50l8-36c2-7 13-5 12 2l-6 36zM46 50l12-30c3-6 12-3 10 4L60 54z"/><path fill="#C8482F" d="M6 48h66l-7 27H13z"/><path fill="none" d="M10 60h58"/></g>`,
  churros: `<g stroke="${K}" stroke-width="3" stroke-linejoin="round"><path fill="#D98A3A" d="M22 46 14 14c-1-7 10-9 12-2l8 32zM36 44V10c0-7 12-7 12 0v34zM50 46l8-30c2-7 13-4 11 3l-8 29z"/><path fill="none" d="m17 24 10-3M20 34l10-3M36 20h12M36 31h12M56 25l10 3M53 35l10 3"/><path fill="#fff" d="M12 44h54l-6 31H18z"/><path fill="#7A1915" stroke="none" d="M16 52h46l-1 6H17z"/></g>`,
  refri: `<g stroke="${K}" stroke-width="3" stroke-linejoin="round"><path fill="#E8E2DC" d="M22 8h34l5 9H17z"/><path fill="#E23B2E" d="M17 17h44v48H17z"/><path fill="#E8E2DC" d="M17 65h44l-5 9H22z"/><path fill="#fff" stroke="none" d="M19 46c12-14 26 4 40-12v12c-14 14-28-2-40 12z"/></g>`,
  molho: `<g stroke="${K}" stroke-width="3" stroke-linejoin="round"><path fill="#fff" d="M8 32h62l-8 42H16z"/><ellipse cx="39" cy="32" rx="31" ry="13" fill="#FF922D"/><path fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" d="M24 32c5-6 12 5 18-1 4-4 8-2 11 1"/></g>`,
  frango: `<g stroke="${K}" stroke-width="3" stroke-linejoin="round"><path fill="#fff" d="m50 46 16 16c5-2 9 3 6 7-1 1-3 2-4 2 0 5-7 7-10 3-1-2-2-4 0-6L43 53z"/><path fill="#D98A3A" d="M10 34C8 16 24 4 40 8c15 4 20 20 14 34-4 9-14 14-25 12C18 52 11 45 10 34z"/><path fill="none" d="M20 28c2-7 8-10 14-10M24 40c5 4 12 4 17 0"/></g>`,
  desconto: `<g stroke="${K}" stroke-width="3" stroke-linejoin="round"><path fill="#7A1915" d="m39 4 9 8 12-2 3 12 11 5-4 12 4 12-11 5-3 12-12-2-9 8-9-8-12 2-3-12-11-5 4-12-4-12 11-5 3-12 12 2z"/><path stroke="#fff" stroke-width="6" stroke-linecap="round" d="m52 27-26 25"/><circle cx="28" cy="29" r="5" fill="none" stroke="#fff" stroke-width="5"/><circle cx="50" cy="50" r="5" fill="none" stroke="#fff" stroke-width="5"/></g>`,
  desc10: `<g stroke="${K}" stroke-width="3" stroke-linejoin="round"><path fill="#7A1915" d="m39 1 10 8 13-1 3 12 12 6-4 13 4 13-12 6-3 12-13-1-10 8-10-8-13 1-3-12-12-6 4-13-4-13 12-6 3-12 13 1z"/><text x="39" y="42" fill="#fff" stroke="none" style="font:900 26px Outfit,Arial,sans-serif;text-anchor:middle;dominant-baseline:middle">10%</text></g>`,
  desc20: `<g stroke="${K}" stroke-width="3" stroke-linejoin="round"><path fill="#7A1915" d="m39 1 10 8 13-1 3 12 12 6-4 13 4 13-12 6-3 12-13-1-10 8-10-8-13 1-3-12-12-6 4-13-4-13 12-6 3-12 13 1z"/><text x="39" y="42" fill="#fff" stroke="none" style="font:900 26px Outfit,Arial,sans-serif;text-anchor:middle;dominant-baseline:middle">20%</text></g>`,
  entrega: `<g stroke="${K}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"><path fill="#E23B2E" d="M4 24h28v24H4z"/><path fill="#fff" stroke="none" d="M10 32h16v6H10z"/><path fill="#7A1915" d="M8 50h34l8-16h-6v-7h13l10 27c4 2 6 5 6 10h-9l-4-6-8 6H8c-5-4-5-10 0-14z"/><path fill="none" stroke-width="5" d="m52 27-3-11h-8"/><circle cx="19" cy="65" r="9" fill="#fff"/><circle cx="62" cy="65" r="9" fill="#fff"/><circle cx="19" cy="65" r="2" fill="${K}"/><circle cx="62" cy="65" r="2" fill="${K}"/></g>`,
  presente: `<g stroke="${K}" stroke-width="3" stroke-linejoin="round"><path fill="#FF922D" d="M12 38h54v36H12z"/><path fill="#fff" d="M7 24h64v15H7z"/><path fill="#7A1915" d="M33 24h12v50H33z"/><path fill="none" stroke-width="5" stroke="#7A1915" d="M39 23C26 22 20 8 29 6c7-1 10 9 10 17 0-8 3-18 10-17 9 2 3 16-10 17z"/></g>`
};
export const desenho = (icone, lado = 78) => `<svg class="des" viewBox="0 0 78 80" width="${lado}" height="${lado}" aria-hidden="true">${DESENHO[icone] || DESENHO.presente}</svg>`;
const esc = t => String(t).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);

// Repete os prêmios até a roleta ter pelo menos 6 fatias.
export function fatias(premios) { let l = [...premios]; while (l.length < 6) l = l.concat(premios); return l; }

export function roleta(premios) {
  const l = fatias(premios), n = l.length, passo = 360 / n, R = 440, cx = 500;
  const pt = (g, r) => { const a = (g - 90) * Math.PI / 180; return [(cx + r * Math.cos(a)).toFixed(1), (cx + r * Math.sin(a)).toFixed(1)]; };
  const cor = i => n % 2 && i === n - 1 ? ['#F6B02C', K] : i % 2 ? ['#FFF7EF', '#7A1915'] : ['#FF922D', K];
  const partes = l.map((p, i) => {
    const m = i * passo, [x1, y1] = pt(m - passo / 2, R), [x2, y2] = pt(m + passo / 2, R), [f, t] = cor(i), pal = p.curto.split(' ');
    const linhas = (n > 6 ? p.curto.length > 7 : p.curto.length > 9) && pal.length > 1 && pal.at(-1).length > 1 + (n < 7) ? [pal.slice(0, -1).join(' '), pal.at(-1)] : [p.curto];
    const larg = Math.max(...linhas.map(x => x.length)), tam = Math.min(56, (n > 8 ? 215 : 330) / (larg * .6));
    return `<path d="M500 500 ${x1} ${y1}A${R} ${R} 0 0 1 ${x2} ${y2}z" fill="${f}" stroke="#252525" stroke-width="6"/>
      <g transform="rotate(${m} 500 500)"><g transform="translate(${n > 8 ? 460 : 422} ${(n > 8 ? 150 : 146) + (linhas.length > 1 ? 32 : 0)}) scale(${n > 8 ? 1.03 : 2})">${DESENHO[p.icone] || DESENHO.presente}</g>
      ${linhas.map((x, k) => `<text x="500" y="${(114 + (linhas.length > 1 ? 16 : 0) + (k - (linhas.length - 1) / 2) * tam * .98).toFixed(0)}" font-size="${tam.toFixed(0)}" fill="${t}">${esc(x)}</text>`).join('')}</g>`;
  });
  const luzes = Array.from({ length: 24 }, (_, i) => { const [x, y] = pt(i * 15, 466); return `<circle cx="${x}" cy="${y}" r="10" class="luz l${i % 2}"/>`; });
  return `<svg class="roda" viewBox="0 0 1000 1000" role="img" aria-label="Roleta com ${premios.map(p => esc(p.nome)).join(', ')}">
    <circle cx="500" cy="500" r="494" fill="#252525"/><g id="gira">${partes.join('')}</g>${luzes.join('')}
    <circle cx="500" cy="500" r="100" fill="#7A1915" stroke="#fff" stroke-width="12"/><image href="img/galo-branco.png" x="444" y="430" width="108" height="137"/>
    <path d="M452 2h96l-48 92z" fill="#fff" stroke="#252525" stroke-width="8" stroke-linejoin="round" id="seta"/></svg>`;
}
