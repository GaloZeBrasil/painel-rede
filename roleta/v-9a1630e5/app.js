import * as N from './nucleo.js';
import { servidor, teste, demonstracao } from './guardar.js';
import { roleta, fatias, desenho } from './roda.js';

const $ = s => document.querySelector(s), tela = $('#tela'), barra = $('#barra'), janela = $('#regras');
const esc = t => String(t ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const calmo = matchMedia('(prefers-reduced-motion:reduce)').matches;
// A fonte Matiz não tem letras com acento: a letra vai sem ele e o acento é desenhado por cima.
// Cada palavra fica inteira na linha: se não couber, cabe() diminui a letra em vez de partir a palavra.
const mz = t => `<span aria-hidden="true">${String(t).split(/\s+/).map(p => `<span class="pal">${[...p].map(l => {
  const d = l.normalize('NFD'), a = { '\u0301': 1, '\u0303': 2, '\u0302': 3, '\u0300': 4 }[d[1]];
  return a ? `<span class="ac a${a}">${esc(d[0])}</span>` : esc(l);
}).join('')}</span>`).join(' ')}</span><span style="position:absolute;clip-path:inset(50%);width:1px;height:1px;overflow:hidden;white-space:nowrap">${esc(t)}</span>`;
const apartir = n => n > 0 ? ` a partir de ${N.reais(n).replace(' ', '\u00a0')}` : '';
const tempo = n => n === 1 ? '1 minuto' : n < 60 ? `${n} minutos` : n === 60 ? '1 hora' : `${n / 60} horas`;
const separado = c => c.slice(0, 3) + ' ' + c.slice(3);
// Dentro do Claude a página roda numa moldura; o endereço que abre no celular é o da própria página de teste.
const PREVIA = 'https://claude.ai/artifact/Hpthupo73R8THvuaBrXqYc';
const minha = c => (window.claude?.use ? PREVIA : location.href.split(/[?#]/)[0]) + '#v-' + c;
function qr(t) { const q = qrcode(0, 'M'); q.addData(t); q.make(); return `<div class="qr">${q.createSvgTag({ cellSize: 4, margin: 0, scalable: true })}</div>`; }
const hora = ms => new Date(ms).toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
function cabe() {
  for (const e of tela.querySelectorAll('.ganhou .mz,.cupom .mz')) {
    e.style.fontSize = '';
    const larga = Math.max(...[...e.querySelectorAll('.pal')].map(p => p.getBoundingClientRect().width)), vao = e.clientWidth;
    if (vao && larga > vao) e.style.fontSize = Math.floor(parseFloat(getComputedStyle(e).fontSize) * vao / larga * 9.8) / 10 + 'px';
  }
}
document.fonts?.ready.then(cabe); document.fonts?.addEventListener?.('loadingdone', cabe); addEventListener('resize', cabe);
const pinta = (fundo, html) => { document.body.dataset.fundo = fundo; tela.innerHTML = html; cabe(); scrollTo(0, 0); };
let api, est, papel = null, noSite = null, demo = null, convidado = false, foiAvaliar = false;

async function tentar(botao, onde, f) {
  if (botao.disabled) return;
  botao.disabled = true; if (onde) onde.textContent = '';
  try { return await f(); } catch (e) { if (onde) onde.textContent = e.claro ? e.message : 'Algo deu errado. Tente de novo.'; if (!e.claro) console.error(e); }
  finally { botao.disabled = false; }
}

/* ---------- cliente ---------- */
async function cliente() {
  est = await api.cliente();
  const c = est.cupom;
  if (c?.situacao === 'girado') return ganhou(c, false);
  if (c && !est.podeGirar) return guardado(c);
  if (!est.ativo) return pinta('', `<div class="jogo"><span></span><header><img src="img/logo-laranja.png" alt="Galo Zé"><h1 class="mz" style="font-size:44px">${mz('Já volta')}</h1><p>A roleta está parada agora. Pergunte no balcão quando ela volta.</p></header><span></span></div>`);
  if (est.avaliar && !convidado) return convite();
  pinta('', `<div class="jogo"><header><img src="img/logo-laranja.png" alt="Galo Zé"><h1 class="mz">${mz('Gira, Zé!')}</h1>
    <p>Todo mundo ganha um prêmio para o próximo pedido${apartir(est.minimo)}. É um por CPF.</p></header>
    <div class="palco">${roleta(est.premios)}</div>
    <div class="acao"><button class="bt" id="girar">Girar a roleta</button><p class="erro" id="er" role="alert" hidden></p><button class="bt fino" id="ver-regras">Ver as regras e a tabela de prêmios</button>${api.modo === 'teste' && est.premios.some(p => p.exemplo) ? '<span class="ex" style="margin:0">Prêmios de exemplo</span>' : ''}</div></div>`);
  $('#ver-regras').onclick = regras;
  $('#girar').onclick = ev => { $('#er').hidden = false; return tentar(ev.currentTarget, $('#er'), async () => {
    const { cupom, repetido } = await api.girar();
    if (repetido) return cliente();
    await rodar(cupom.premio.id);
    ganhou(cupom, true);
  }); };
}
const ESTRELAS = `<svg viewBox="0 0 190 38" width="190" height="38" aria-hidden="true">${[0, 1, 2, 3, 4].map(i => `<path transform="translate(${i * 38} 0)" d="m19 3 4.9 10.6 11.6 1.4-8.6 7.9 2.3 11.4L19 28.6l-10.2 5.7 2.3-11.4L2.5 15l11.6-1.4z" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linejoin="round"/>`).join('')}</svg>`;
const CONVITE = () => `Conte no Google o que achou da Galo Zé ${esc(est.loja)}, de bom ou de ruim.`;
// O convite nunca trava nada: os dois botões têm o mesmo destaque e o site não sabe, nem pergunta, quem avaliou.
function convite() {
  const segue = () => { convidado = true; ir(); };
  pinta('laranja', `<div class="chega"><img src="img/logo-laranja.png" alt="Galo Zé"><section>${ESTRELAS}<h1>Como foi a sua visita?</h1><p>${CONVITE()} Só se você quiser.</p></section>
    <div class="acao"><a class="bt pt" id="goo" target="_blank" rel="noopener" href="${esc(est.avaliar)}">Avaliar no Google</a><button class="bt pt" id="pular">Pular</button></div></div>`);
  $('#goo').onclick = () => { foiAvaliar = true; setTimeout(segue, 600); };
  $('#pular').onclick = segue;
}
async function rodar(id) {
  const l = fatias(est.premios), certos = l.map((p, i) => p.id === id ? i : -1).filter(i => i >= 0), passo = 360 / l.length;
  if (!certos.length || calmo) return new Promise(ok => setTimeout(ok, 500));
  const i = certos[Math.floor(Math.random() * certos.length)], fim = 360 * 6 - i * passo + (Math.random() - .5) * passo * .6;
  const g = $('#gira'), palco = $('.palco');
  palco.classList.add('girando');
  setTimeout(() => palco.classList.remove('girando'), 4300);
  await g.animate([{ transform: 'rotate(0)' }, { transform: 'rotate(-14deg)', offset: .06, easing: 'cubic-bezier(.14,.62,.12,1)' }, { transform: `rotate(${fim}deg)` }], { duration: 5400, fill: 'forwards' }).finished;
  navigator.vibrate?.([60, 40, 120]);
  await new Promise(ok => setTimeout(ok, 550));
}
function ganhou(c, festejar) {
  pinta('laranja', `<div class="ganhou"><div class="bola">${desenho(c.premio.icone)}</div>
    <div class="nome"><h1>Você ganhou</h1><span class="mz">${mz(c.premio.nome)}</span></div>
    <p>Vale no seu próximo pedido${apartir(c.minimo)}.</p>
    <div class="acao"><button class="bt pt" id="reg">Registrar meu prêmio</button><p class="erro" id="er" role="alert"></p></div></div>`);
  if (festejar && !calmo) confete();
  $('#reg').onclick = () => cadastro(c);
}
const soNum = t => t.replace(/\D/g, '');
const mCpf = t => { const n = soNum(t).slice(0, 11); return n.replace(/^(\d{3})(\d)/, '$1.$2').replace(/^(\d{3}\.\d{3})(\d)/, '$1.$2').replace(/^(\d{3}\.\d{3}\.\d{3})(\d)/, '$1-$2'); };
const mFone = t => { let n = soNum(t); if (n.length > 11 && n.startsWith('55')) n = n.slice(2); n = n.slice(0, 11); return n.length < 3 ? n : `(${n.slice(0, 2)}) ${n.slice(2, 7)}${n.length > 7 ? '-' + n.slice(7) : ''}`; };
function cadastro(c) {
  $('#festa')?.remove();
  const dias = Math.round((Date.parse(c.valeAte) - Date.parse(c.valeDe)) / 864e5) + 1;
  pinta('claro', `<form class="painel cad" id="fc" novalidate><div class="cabe">${desenho(c.premio.icone, 58)}<h1>Registre seu prêmio: ${esc(c.premio.nome)}</h1></div>
    <div class="bloco"><label class="campo">Nome completo<input type="text" id="nome" autocomplete="name" autocapitalize="words" maxlength="80"></label>
    <label class="campo">CPF<input type="text" id="cpf" inputmode="numeric" autocomplete="off" placeholder="000.000.000-00" maxlength="14"></label>
    <label class="campo">WhatsApp com DDD<input type="text" id="zap" inputmode="tel" autocomplete="tel-national" placeholder="(17) 90000-0000" maxlength="19"></label></div>
    <p class="prazo">O prêmio vale por ${dias} ${dias > 1 ? 'dias' : 'dia'} depois de ganhar, até ${N.br(c.valeAte)}${c.minimo > 0 ? `, em um novo pedido${apartir(c.minimo)}` : ', no próximo pedido'}.</p>
    <p class="nota">${demo ? 'Esta é uma demonstração: nada do que você escrever aqui é enviado ou guardado. Use dados inventados.' : 'Usamos seu nome, CPF e WhatsApp para registrar o prêmio, garantir um por CPF e falar com você sobre ele. O cadastro é para maiores de 18 anos.'}</p>
    <fieldset class="oferta"><legend>Você aceita que a Galo Zé use seus dados para mandar ofertas no seu WhatsApp?</legend><p>Resposta obrigatória. O prêmio é seu nas duas respostas.</p>
      <div class="simnao"><label><input type="radio" name="ofe" value="sim"><span>Sim</span></label><label><input type="radio" name="ofe" value="nao"><span>Não</span></label></div></fieldset>
    <p class="erro" id="er" role="alert" hidden></p><button class="bt pt" id="envia">Registrar meu prêmio</button>
    <button type="button" class="lk" id="ver-regras">Ver as regras e o uso dos seus dados</button>
    </form>`);
  $('#cpf').oninput = e => { e.target.value = mCpf(e.target.value); };
  $('#zap').oninput = e => { e.target.value = mFone(e.target.value); };
  $('#ver-regras').onclick = regras;
  $('#fc').addEventListener('input', () => { $('#er').textContent = ''; });
  $('#fc').onsubmit = ev => { ev.preventDefault(); $('#er').hidden = false; tentar($('#envia'), $('#er'), async () => {
    guardado((await api.registrar(c.codigo, { nome: $('#nome').value, cpf: $('#cpf').value, whatsapp: $('#zap').value, ofertas: { sim: true, nao: false }[$('[name=ofe]:checked')?.value] })).cupom, true);
  }); };
}
function guardado(c, novo, deFora) {
  $('#festa')?.remove();
  const vivo = ['cedo', 'valendo'].includes(c.situacao), link = minha(c.codigo);
  const recado = `${demo ? 'Demonstração, este cupom ainda não vale. ' : ''}Meu prêmio na Galo Zé ${est?.loja || ''}: ${c.premio.nome}. Código ${separado(c.codigo)}. Vale de ${N.br(c.valeDe)} a ${N.br(c.valeAte)}${c.minimo > 0 ? `, em pedido${apartir(c.minimo)}` : ''}. ${link}`;
  pinta('', `<div class="guardado"><h1>${novo ? 'Prêmio registrado!' : c.situacao === 'usado' ? 'Esse prêmio já foi entregue' : c.situacao === 'vencido' ? 'Esse prêmio venceu' : 'Seu prêmio está guardado'}</h1>
    <article class="cupom ${vivo ? '' : 'gasto'}"><div class="alto">${desenho(c.premio.icone)}<div><small>Seu prêmio</small><span class="mz">${mz(c.premio.nome)}</span></div></div>
    <div class="baixo ${vivo ? 'comqr' : ''}">${vivo ? qr(link) : ''}<div><div class="cod">${c.codigo.slice(0, 3)}<br>${c.codigo.slice(3)}</div>
    <p>${c.situacao === 'usado' ? `Entregue em ${hora(c.usadoEm)}` : `Vale de ${N.br(c.valeDe)} a ${N.br(c.valeAte)}`}</p></div>
    ${vivo ? `${c.minimo > 0 ? `<p class="min">Em pedido${apartir(c.minimo)}</p>` : ''}<p class="peq">${demo ? 'Cupom de demonstração: ainda não vale na loja.' : `Mostre ou informe este código ao fazer o pedido. ${esc(c.premio.condicao)}`}</p>` : ''}</div></article>
    ${est?.avaliar && !deFora && !foiAvaliar && c.situacao !== 'vencido' ? `<section class="convite">${ESTRELAS}<h2>Como foi a sua visita?</h2><p>${CONVITE()}</p><a class="bt pt" id="goo" target="_blank" rel="noopener" href="${esc(est.avaliar)}">Avaliar no Google</a></section>` : ''}
    ${vivo ? `<a class="bt fino" id="zapg" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(recado)}">Guardar o cupom no meu WhatsApp</a>` : ''}
    <button class="lk" id="ver-regras">Ver as regras</button>${api.modo !== 'site' && !deFora ? `<button class="lk" id="outro" style="justify-self:center">Girar como outro cliente</button><button class="lk" id="depois" style="justify-self:center">Girar ${tempo(est?.periodo || 1)} depois</button>` : ''}</div>`);
  $('#ver-regras').onclick = regras;
  const deNovo = f => () => { f(); convidado = foiAvaliar = false; api.outroCliente(); api.amanha(0); if (location.hash) location.hash = ''; else ir(); };
  if ($('#outro')) { $('#outro').onclick = deNovo(() => {}); $('#depois').onclick = deNovo(() => api.avancar(est.periodo)); }
}
async function regras() {
  est = await api.cliente().catch(e => { if (est) return est; throw e; });
  const v = est.validade;
  janela.innerHTML = `<div class="jan"><h2 id="reg-t" tabindex="-1" autofocus style="outline:0;box-shadow:none">Regras da roleta</h2>
    <ul>${demo ? '<li><b>Esta é uma demonstração. Os prêmios ainda não valem e nenhum dado é enviado ou guardado.</b></li>' : ''}<li>Todo mundo que gira ganha. O prêmio muda a cada ${tempo(est.periodo).replace(/^1 /, '')} e é igual para todos que giram no mesmo ${est.periodo === 1 ? 'minuto' : 'horário'}. A tabela abaixo mostra cada um.</li><li>É um prêmio por CPF. Para registrar, é preciso ter 18 anos ou mais.</li><li>O prêmio pode ser usado a partir do dia seguinte ao giro, em até ${v} ${v > 1 ? 'dias' : 'dia'}, na Galo Zé ${esc(est.loja)}. Não vale em aplicativos de entrega.</li>${est.minimo > 0 ? `<li>O prêmio só vale em um novo pedido${apartir(est.minimo)}.</li>` : ''}<li>Só um prêmio por pedido.</li>${[...new Set(est.premios.map(p => p.condicao).filter(Boolean))].map(k => `<li>${esc(est.premios.filter(p => p.condicao === k).map(p => p.nome).join(', '))}: ${esc(k[0].toLowerCase() + k.slice(1))}</li>`).join('')}<li>O prêmio não é trocado por dinheiro.</li>${est.autorizacao ? `<li>Autorização do Ministério da Fazenda: ${esc(est.autorizacao)}.</li>` : ''}</ul>
    <div><h3>Tabela de prêmios</h3><label class="campo">Dia<select id="tab-dia">${Array.from({ length: 7 }, (_, i) => N.soma(est.hoje, i)).map((d, i) => `<option value="${d}">${i ? '' : 'Hoje, '}${N.br(d)}</option>`).join('')}</select></label>${est.periodo < 60 ? `<label class="campo" style="margin-top:8px">Horário<select id="tab-hora">${Array.from({ length: 24 }, (_, i) => `<option value="${i}" ${i === Math.floor(est.vez * est.periodo / 60) ? 'selected' : ''}>${(i + 5) % 24}h às ${(i + 6) % 24}h</option>`).join('')}</select></label>` : ''}<ol class="horas" id="horas"></ol><p class="nota">Cada prêmio vale por ${tempo(est.periodo)} a partir do horário mostrado. A cada dia a ordem avança um prêmio. O dia da tabela começa às 5h.</p></div>
    <div><h3>Seus dados</h3><p>${est.empresa ? `Quem cuida dos seus dados é ${esc(est.empresa)}, CNPJ ${esc(est.cnpj)}. ` : ''}A Galo Zé ${esc(est.loja)} guarda nome completo, CPF e WhatsApp numa planilha privada, para registrar o prêmio, garantir um por CPF e falar com você sobre ele. Só manda ofertas para quem respondeu Sim. Um número aleatório fica neste celular para reconhecer o seu cupom.</p><p style="margin-top:8px">Você pode pedir no balcão${est.contato ? ` ou em ${esc(est.contato)}` : ''}, quando quiser, para ver, corrigir ou apagar seus dados, ou para parar de receber ofertas. Eles ficam guardados enquanto forem usados para isso, ou até você pedir para apagar.</p></div>
    <button class="bt pt" id="fecha">Fechar</button></div>`;
  const horas = () => { const d = $('#tab-dia').value; $('#horas').innerHTML = N.tabela(est.premios, d, est.periodo).filter(x => est.periodo >= 60 || Math.floor(x.vez * est.periodo / 60) === Number($('#tab-hora').value)).map(({ vez, inicio, premio }) => `<li ${d === est.hoje && vez === est.vez ? 'aria-current="time"' : ''}><b>${inicio}</b><span>${esc(premio.nome)}</span></li>`).join(''); };
  $('#tab-dia').onchange = horas; if ($('#tab-hora')) $('#tab-hora').onchange = horas; horas();
  janela.showModal(); janela.scrollTop = 0; $('#fecha').onclick = () => janela.close();
}
janela.addEventListener('click', e => { if (e.target === janela) janela.close(); });

function confete() {
  const t = document.createElement('canvas'); t.id = 'festa'; document.body.append(t);
  const x = t.getContext('2d'), e = Math.min(devicePixelRatio, 2), W = t.width = innerWidth * e, H = t.height = innerHeight * e, cor = ['#7A1915', '#fff', '#252525', '#F6B02C', '#E23B2E'];
  const ps = Array.from({ length: 130 }, () => ({ x: W / 2, y: H * .36, vx: (Math.random() - .5) * 24 * e, vy: (-Math.random() * 19 - 4) * e, r: Math.random() * 6, g: (Math.random() - .5) * .4, l: (6 + Math.random() * 9) * e, c: cor[Math.floor(Math.random() * 5)] }));
  let q = 0;
  (function passo() {
    x.clearRect(0, 0, W, H);
    for (const p of ps) { p.vy += .42 * e; p.vx *= .985; p.x += p.vx; p.y += p.vy; p.r += p.g; x.save(); x.translate(p.x, p.y); x.rotate(p.r); x.fillStyle = p.c; x.fillRect(-p.l / 2, -p.l / 4, p.l, p.l / 2); x.restore(); }
    if (++q < 210 && t.isConnected) requestAnimationFrame(passo); else t.remove();
  })();
}

/* ---------- caixa ---------- */
const FRASE = { valendo: 'Pode entregar', cedo: 'Ainda não vale', usado: 'Já foi entregue', vencido: 'Venceu', girado: 'Falta registrar' };
async function caixa(codigo = '') {
  pinta('claro', `<div class="painel"><form class="bloco" id="busca"><h1>Conferir prêmio</h1><label class="bloco"><span class="nota">Digite o código que aparece no celular do cliente</span>
    <input type="text" id="cod" inputmode="text" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="7" placeholder="ABC 234" aria-label="Código do prêmio" value="${esc(codigo)}"></label>
    <button class="bt pt" id="conf">Conferir</button><p class="erro" id="er" role="alert"></p></form><section id="res" aria-live="polite"></section><section class="bloco" id="nums"></section></div>`);
  $('#busca').onsubmit = ev => { ev.preventDefault(); $('#res').innerHTML = ''; tentar($('#conf'), $('#er'), async () => { const { cupom } = await api.consultar($('#cod').value); $('#cod').blur(); resultado(cupom); }); };
  if (codigo) $('#busca').requestSubmit();
  numeros();
}
function resultado(c, desfaz) {
  const s = c.situacao, det = { valendo: `Vale até ${N.br(c.valeAte)}. ${c.premio.condicao}`, cedo: `Vale a partir de ${N.br(c.valeDe)}, no próximo pedido.`, usado: `Entregue em ${c.usadoEm ? hora(c.usadoEm) : ''}.`, vencido: `Valia até ${N.br(c.valeAte)}.`, girado: 'Peça para o cliente tocar em Registrar meu prêmio e preencher o cadastro.' }[s];
  $('#res').innerHTML = `<div class="res" data-s="${desfaz ? 'valendo' : s}"><span class="sit">${desfaz ? 'Entrega registrada' : FRASE[s]}</span><div class="linha">${desenho(c.premio.icone)}<div><b>${esc(c.premio.nome)}</b>${esc(separado(c.codigo))}${c.nome ? `<br>${esc(c.nome)}` : ''}</div></div>${c.minimo > 0 && !desfaz && ['valendo', 'cedo'].includes(s) ? `<p class="min">Só em pedido${apartir(c.minimo)}. Confira o valor antes de entregar.</p>` : ''}<p>${esc(det)}</p>
    ${s === 'valendo' ? '<button class="bt br" id="dar">Entregar e dar baixa</button>' : ''}${desfaz ? '<button class="bt fino" id="volta">Desfazer</button>' : ''}
    ${s === 'cedo' && api.modo === 'teste' ? '<button class="bt fino" id="pula">Teste: fazer de conta que já é amanhã</button>' : ''}<p class="erro" id="er2" role="alert" hidden></p></div>`;
  const liga = (id, f) => { const b = $(id); if (b) b.onclick = () => { $('#er2').hidden = false; tentar(b, $('#er2'), f); }; };
  liga('#dar', async () => { const r = await api.baixar(c.codigo); $('#cod').value = ''; resultado(r.cupom, true); numeros(); });
  liga('#volta', async () => { resultado((await api.desfazer(c.codigo)).cupom); numeros(); });
  liga('#pula', async () => { api.amanha(api.adiantado + 1); barraTopo(); resultado((await api.consultar(c.codigo)).cupom); });
}
async function numeros() {
  const onde = $('#nums');
  try {
    const n = await api.numeros(); if (!onde.isConnected) return;
    onde.innerHTML = `${n.planilha === false ? '<p class="erro">A planilha de cadastros ainda não está ligada ao site.</p>' : ''}${n.faltam ? `<p class="erro">${Number(n.faltam)} ${n.faltam > 1 ? 'cadastros ainda não foram' : 'cadastro ainda não foi'} para a planilha. O site tenta de novo sozinho.</p>` : ''}<h2>Últimos 30 dias</h2><div class="cont"><div><b>${n.girados}</b><span>giros</span></div><div><b>${n.registrados}</b><span>registrados</span></div><div><b>${n.usados}</b><span>entregues</span></div></div>
      ${n.por.length ? `<table class="tab"><thead><tr><th>Prêmio</th><th class="num">Giros</th><th class="num">Entregues</th></tr></thead><tbody>${n.por.map(p => `<tr><td>${esc(p.nome)}</td><td class="num">${Number(p.girados)}</td><td class="num">${Number(p.usados)}</td></tr>`).join('')}</tbody></table>` : '<p class="nota">Nenhum giro ainda.</p>'}
      ${n.ultimos.length ? `<h2>Últimas entregas</h2><table class="tab"><tbody>${n.ultimos.map(c => `<tr><td>${esc(c.premio.nome)}</td><td>${esc(separado(c.codigo))}</td><td class="num">${hora(c.usadoEm)}</td></tr>`).join('')}</tbody></table>` : ''}`;
  } catch (e) { onde.innerHTML = `<p class="erro">${esc(e.claro ? e.message : 'Não consegui ler os números.')}</p>`; }
}

/* ---------- prêmios ---------- */
async function premios() {
  const c = structuredClone(await api.config()); let mudou = false;
  const ico = { batata: 'Batata', polenta: 'Polenta', mandioca: 'Mandioca', churros: 'Churros', refri: 'Lata', molho: 'Molho', frango: 'Frango', desc10: 'Selo 10%', desc20: 'Selo 20%', desconto: 'Desconto', entrega: 'Entrega', presente: 'Presente' };
  const suja = () => { mudou = true; $('#av').textContent = 'Mudanças ainda não salvas'; $('#sal').hidden = $('#salvar').hidden = false; };
  function desenha() {
    const y = scrollY, ms = Date.now() + (api.adiantado || 0) * 864e5, vez = N.premioDe(c.premios, N.diaDe(ms), N.vezDe(ms, Number(c.periodo) || 60)).id;
    pinta('claro', `<form class="painel" id="cfg" novalidate><h1>Prêmios da roleta</h1>
      <section class="bloco"><p class="nota">A cada período vale o prêmio seguinte desta lista, igual para todos que giram naquele horário. A cada dia a ordem avança um. A tabela aparece nas regras, e mudar a lista muda a tabela.</p>${c.premios.map((p, i) => `<div class="premio" data-i="${i}"><div class="topo">${desenho(p.icone)}<b>${i + 1}. ${esc(p.nome || 'Novo prêmio')}</b>${p.id === vez ? '<span class="vez">Neste horário</span>' : ''}${p.exemplo ? '<span class="ex">Exemplo</span>' : ''}</div>
        <div class="dois"><label class="campo">Prêmio<input type="text" id="n${i}" data-k="nome" maxlength="40" value="${esc(p.nome)}"></label><label class="campo">Nome curto na roleta<input type="text" id="c${i}" data-k="curto" maxlength="14" value="${esc(p.curto)}"></label></div>
        <div class="dois"><label class="campo">Condição<input type="text" id="d${i}" data-k="condicao" maxlength="120" value="${esc(p.condicao)}"></label><label class="campo">Desenho<select id="i${i}" data-k="icone">${N.ICONES.map(k => `<option value="${k}" ${k === p.icone ? 'selected' : ''}>${ico[k]}</option>`).join('')}</select></label></div>
        ${c.premios.length > 1 ? `<button type="button" class="lk" data-tira="${i}" style="justify-self:start">Tirar este prêmio</button>` : ''}</div>`).join('')}
        ${c.premios.length < 12 ? '<button type="button" class="bt fino" id="mais">Incluir prêmio</button>' : ''}</section>
      <section class="bloco"><h2>Troca, validade e valor</h2><label class="campo">O prêmio muda a cada<select id="per">${N.PERIODOS.map(n => `<option value="${n}" ${n === Number(c.periodo || 60) ? 'selected' : ''}>${tempo(n)}</option>`).join('')}</select></label><div class="dois"><label class="campo">Prazo para usar o prêmio, em dias<input type="number" id="val" min="1" max="180" value="${Number(c.validade)}"></label><label class="campo">Pedido mínimo, em reais<input type="text" id="min" inputmode="decimal" maxlength="7" value="${esc(String(c.minimo || 0).replace('.', ','))}"></label></div></section>
      <section class="bloco"><h2>Convite para avaliar no Google</h2><p class="nota">Aparece antes da roleta, com opção de pular, e não muda nada no prêmio. O Google proíbe dar brinde em troca de avaliação.</p>
        <label class="chave"><input type="checkbox" id="avl" ${c.avaliar.ligado ? 'checked' : ''}>Mostrar o convite</label><label class="campo">Link de avaliação da loja<input type="url" id="avk" value="${esc(c.avaliar.link)}"></label></section>
      ${api.modo === 'site' ? `<section class="bloco"><h2>Dados da empresa</h2><p class="nota">Aparecem nas regras, na parte sobre o uso dos dados do cliente. Sem eles a roleta não liga.</p><label class="campo">Razão social<input type="text" id="emp" maxlength="100" value="${esc(c.empresa || '')}"></label><label class="campo">CNPJ<input type="text" id="cnj" maxlength="20" value="${esc(c.cnpj || '')}"></label><label class="campo">WhatsApp ou e-mail para pedidos sobre dados<input type="text" id="cto" maxlength="80" value="${esc(c.contato || '')}"></label></section>
      <section class="bloco"><h2>Roleta para os clientes</h2><p class="nota">Antes de ligar, peça a um advogado para conferir se a tabela por horário dispensa a autorização do Ministério da Fazenda.</p><label class="chave"><input type="checkbox" id="cnf" ${c.conferido ? 'checked' : ''}>Um advogado conferiu as regras, com este período de troca</label><label class="campo">Número da autorização, se houver<input type="text" id="aut" maxlength="40" value="${esc(c.autorizacao)}"></label><label class="chave"><input type="checkbox" id="atv" ${c.ativo ? 'checked' : ''}>Roleta valendo</label></section>` : ''}
      <div class="salvo" id="sal" ${mudou ? '' : 'hidden'}><p id="av" role="status">${mudou ? 'Mudanças ainda não salvas' : ''}</p><button class="bt" id="salvar">Salvar</button></div></form>`);
    scrollTo(0, y);
    const f = $('#cfg');
    f.oninput = ev => {
      const e = ev.target, i = e.closest('.premio')?.dataset.i;
      if (i !== undefined) {
        const p = c.premios[i]; p[e.dataset.k] = e.value; p.exemplo = false; e.closest('.premio').querySelector('.ex')?.remove();
        if (e.dataset.k === 'nome') { e.closest('.premio').querySelector('.topo b').textContent = `${Number(i) + 1}. ${e.value || 'Novo prêmio'}`; }
        if (e.dataset.k === 'icone') e.closest('.premio').querySelector('.topo svg').outerHTML = desenho(e.value);
      } else if (e.id === 'per') { c.periodo = Number(e.value); c.conferido = false; if ($('#cnf')) $('#cnf').checked = false; } else if (e.id === 'val') c.validade = e.value; else if (e.id === 'min') c.minimo = e.value;
      else if (e.id === 'avl') c.avaliar.ligado = e.checked; else if (e.id === 'avk') c.avaliar.link = e.value; else if (e.id === 'cnf') c.conferido = e.checked; else if (e.id === 'atv') c.ativo = e.checked; else if (e.id === 'aut') c.autorizacao = e.value; else if (e.id === 'emp') c.empresa = e.value; else if (e.id === 'cnj') c.cnpj = e.value; else if (e.id === 'cto') c.contato = e.value;
      suja();
    };
    f.onclick = ev => {
      const t = ev.target.dataset?.tira;
      if (t !== undefined) { c.premios.splice(t, 1); mudou = true; desenha(); }
      if (ev.target.id === 'mais') { c.premios.push({ id: 'p' + Date.now().toString(36), nome: '', curto: '', icone: 'presente', condicao: 'Em um novo pedido na loja.', exemplo: false }); mudou = true; desenha(); $('#n' + (c.premios.length - 1)).focus(); }
    };
    f.onsubmit = ev => { ev.preventDefault(); tentar($('#salvar'), $('#av'), async () => { Object.assign(c, await api.salvar(c)); mudou = false; est = null; $('#salvar').hidden = true; $('#av').textContent = 'Salvo. A roleta já mostra os prêmios novos.'; setTimeout(() => { if (!mudou && $('#sal')) desenha(); }, 1800); }); };
  }
  desenha();
}

/* ---------- cadastros (só na página de teste; no site eles vão para a planilha) ---------- */
async function cadastros() {
  const l = (await api.cadastros()).sort((a, b) => b.em - a.em);
  pinta('claro', `<div class="painel largo"><div class="bloco"><h1>Cadastros</h1><p class="nota">No site de verdade, cada cadastro vira uma linha da planilha privada da Galo Zé, com estas colunas. Aqui no teste, use só dados inventados.</p></div>
    ${l.length ? `<div class="rola"><table class="tab"><thead><tr><th>Nome completo</th><th>CPF</th><th>WhatsApp</th><th>Aceita ofertas</th><th>Prêmio</th><th>Código</th><th>Quando</th></tr></thead><tbody>${l.map(c => `<tr><td>${esc(c.nome)}</td><td>${esc(mCpf(c.cpf))}</td><td>${esc(mFone(c.whatsapp))}</td><td>${c.ofertas === true ? 'Sim' : 'Não'}</td><td>${esc(c.premio)}</td><td>${esc(c.codigo)}</td><td>${hora(Number(c.em))}</td></tr>`).join('')}</tbody></table></div>` : '<p class="nota">Nenhum cadastro ainda.</p>'}</div>`);
}

/* ---------- entrada da equipe no site próprio ---------- */
function entrada(depois) {
  pinta('claro', `<form class="painel" id="ent"><div class="bloco"><h1>Entrar no caixa da roleta</h1><label class="campo">Código da loja<input type="password" id="pin" inputmode="numeric" autocomplete="off" maxlength="8"></label><button class="bt pt" id="ok">Entrar</button><p class="erro" id="er" role="alert"></p></div></form>`);
  $('#ent').onsubmit = ev => { ev.preventDefault(); tentar($('#ok'), $('#er'), async () => { papel = (await api.entrar($('#pin').value)).papel; barraTopo(); await depois(); }); };
}
function barraTopo() {
  const h = location.hash.slice(1), naEquipe = /^(caixa|premios|cadastros)$/.test(h) || h.startsWith('v-');
  const t = api.modo === 'teste';
  if (api.modo === 'demo') { barra.hidden = false; barra.innerHTML = '<p>Demonstração: os prêmios ainda não valem</p>'; return; }
  barra.hidden = !(t || (papel && naEquipe));
  if (barra.hidden) return;
  const abas = [['', 'Cliente'], ['caixa', 'Caixa'], ...(papel === 'gerente' ? [['premios', 'Prêmios']] : []), ...(t ? [['cadastros', 'Cadastros']] : [])];
  barra.innerHTML = `<span>${t ? (api.adiantado ? `Teste, ${api.adiantado} dia${api.adiantado > 1 ? 's' : ''} à frente` : 'Teste') : 'Equipe'}</span>${abas.map(([k, n]) => `<a href="#${k}" ${(k === h || (k === 'caixa' && h.startsWith('v-'))) ? 'aria-current="page"' : ''}>${n}</a>`).join('')}${t ? '' : '<button id="sai">Sair</button>'}`;
  if (!t) $('#sai').onclick = async () => { await api.sair().catch(() => {}); papel = null; location.hash = ''; };
}
async function ir() {
  let h = location.hash.slice(1);
  if (demo && !noSite && !h.startsWith('v-')) h = '';
  if (janela.open) janela.close();
  if (demo && noSite) api = /^(caixa|premios)$/.test(h) || (papel && h.startsWith('v-')) ? noSite : demo;
  barraTopo();
  try {
    if (h === 'caixa') return papel ? await caixa() : entrada(caixa);
    if (h === 'premios') return papel === 'gerente' ? await premios() : entrada(ir);
    if (h === 'cadastros' && api.cadastros) return await cadastros();
    if (h.startsWith('v-')) {
      const cod = N.limparCodigo(h.slice(2));
      if (papel) return await caixa(cod);
      est = await api.cliente();
      return guardado((await api.ver(cod)).cupom, false, est.cupom?.codigo !== cod);
    }
    await cliente();
  } catch (e) {
    if (!e.claro) console.error(e);
    pinta('', `<div class="jogo"><span></span><header><img src="img/logo-laranja.png" alt="Galo Zé"><p>${esc(e.claro ? e.message : 'A roleta não abriu.')}</p></header><div class="acao"><button class="bt" id="denovo">Tentar de novo</button></div></div>`);
    $('#denovo').onclick = ir;
  }
}
addEventListener('hashchange', ir);
(async () => {
  if (window.claude?.use) {
    const db = await Promise.race([claude.use('db').catch(() => null), new Promise(ok => setTimeout(ok, 10000, null))]);
    api = teste(db);
  } else if ('demo' in document.documentElement.dataset) { // cópia sem servidor (painel-rede/roleta)
    api = demo = demonstracao({ ...N.EXEMPLO, avaliar: N.EXEMPLO.avaliar.link });
  } else if (/^(localhost|127\.)/.test(location.hostname) && location.search === '?teste') api = teste(null);
  else {
    api = noSite = servidor();
    // Enquanto a roleta não estiver ligada no servidor, o endereço aberto mostra só a demonstração.
    const c = await api.cliente().catch(() => null);
    if (c && !c.ativo) demo = demonstracao(c);
  }
  papel = api.quem && (await api.quem().catch(() => ({}))).papel || null;
  ir();
})();
