// Regras da roleta. O mesmo arquivo roda na página de teste e no servidor do site.
// Todo cliente ganha o prêmio do horário, igual para todos que giram naquele horário, por uma tabela fixa que fica nas regras.
// No site próprio, a roleta só liga depois que o gerente marca que um advogado conferiu as regras, ou com o número da autorização federal.
export const ICONES = ['batata', 'polenta', 'mandioca', 'churros', 'refri', 'molho', 'frango', 'desc10', 'desc20', 'desconto', 'entrega', 'presente'];
const HORA = 36e5, LETRAS = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';

// O dia da loja vira às 5h da manhã no horário de Brasília.
export const diaDe = ms => new Date(ms - 8 * HORA).toISOString().slice(0, 10);
export const soma = (dia, n) => new Date(Date.parse(dia + 'T12:00:00Z') + n * 864e5).toISOString().slice(0, 10);
export const br = dia => dia.split('-').reverse().join('/');
export const reais = n => 'R$ ' + Number(n).toLocaleString('pt-BR', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 });
export const limparCodigo = t => String(t || '').toUpperCase().replace(/[^0-9A-Z]/g, '').slice(0, 6);

const p = (id, nome, curto, icone, exemplo = true, condicao = 'Em um novo pedido na loja.') => ({ id, nome, curto, icone, condicao, exemplo });
export const EXEMPLO = {
  loja: 'Rio Preto', ativo: false, conferido: false, autorizacao: '', empresa: '', cnpj: '', contato: '', periodo: 1, validade: 7, minimo: 50,
  premios: [p('desc20', '20% de desconto', 'Desconto', 'desc20', false), p('batata', 'Batata P', 'Batata P', 'batata', false),
    p('entrega', 'Entrega grátis', 'Entrega grátis', 'entrega', false, 'Em um novo pedido no delivery próprio da loja.'), p('desc10', '10% de desconto', 'Desconto', 'desc10', false),
    p('refri', 'Refrigerante lata', 'Refri lata', 'refri'), p('polenta', 'Polenta P', 'Polenta P', 'polenta'), p('mandioca', 'Mandioca P', 'Mandioca P', 'mandioca'), p('molho', 'Molho extra', 'Molho extra', 'molho')],
  avaliar: { ligado: true, link: 'https://search.google.com/local/writereview?placeid=ChIJofNeNkytvZQRKKI5fOUfdkA' }
};

const falha = (t, status = 400) => { throw Object.assign(new Error(t), { claro: true, status }); };
const texto = (v, max) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, max);
const inteiro = (v, min, max) => { const n = Math.round(Number(v)); return n >= min && n <= max ? n : null; };
// Prêmio do horário: a tabela é fixa e sai desta conta. O dia da loja começa às 5h; a cada período vale o prêmio
// seguinte da lista e, a cada dia, a ordem avança um. Quem gira no mesmo horário ganha o mesmo prêmio.
// Períodos aceitos, em minutos. Quanto mais curto, mais o prêmio depende do instante do toque: a conferência do advogado precisa cobrir o período escolhido.
export const PERIODOS = [1, 5, 15, 30, 60, 120, 180, 240];
export const vezDe = (ms, periodo) => Math.floor((ms - 8 * HORA) % 864e5 / 6e4 / periodo);
export const premioDe = (premios, dia, vez) => premios[(Date.parse(dia) / 864e5 + vez) % premios.length];
export const tabela = (premios, dia, periodo) => Array.from({ length: 1440 / periodo }, (_, vez) => {
  const m = (300 + vez * periodo) % 1440;
  return { vez, inicio: Math.floor(m / 60) + 'h' + (m % 60 ? String(m % 60).padStart(2, '0') : ''), premio: premioDe(premios, dia, vez) };
});
function novoCodigo() {
  let c = '';
  while (c.length < 6) for (const b of crypto.getRandomValues(new Uint8Array(12))) if (b < 248 && c.length < 6) c += LETRAS[b % 31];
  return c;
}

export function cpfValido(t) {
  const n = String(t ?? '').replace(/\D/g, '');
  if (n.length !== 11 || /^(\d)\1+$/.test(n)) return '';
  const dig = k => { let q = 0; for (let i = 0; i < k; i++) q += n[i] * (k + 1 - i); return q * 10 % 11 % 10; };
  return dig(9) === +n[9] && dig(10) === +n[10] ? n : '';
}
export function limparCadastro(d) {
  const nome = texto(d?.nome, 80);
  if (!/^\p{L}[\p{L}\p{M}'’.-]*( [\p{L}\p{M}'’.-]+)+$/u.test(nome)) falha('Escreva o nome completo, só com letras.');
  const cpf = cpfValido(d.cpf) || falha('Confira o CPF: os números não batem.');
  let whatsapp = String(d.whatsapp ?? '').replace(/\D/g, '');
  if (whatsapp.length === 13 && whatsapp.startsWith('55')) whatsapp = whatsapp.slice(2);
  if (!/^[1-9][1-9]9\d{8}$/.test(whatsapp)) falha('Confira o WhatsApp, com DDD e 9 na frente.');
  if (typeof d.ofertas !== 'boolean') falha('Responda Sim ou Não para as ofertas no WhatsApp.');
  return { nome, cpf, whatsapp, ofertas: d.ofertas };
}
// CNPJ com 14 posições; as 12 primeiras podem ter letras. Peso vale igual para números e letras (código do caractere menos 48).
export function cnpjBom(v) {
  const c = String(v || '').toUpperCase().replace(/[^0-9A-Z]/g, '');
  if (!/^[0-9A-Z]{12}\d{2}$/.test(c) || /^(.)\1+$/.test(c)) return null;
  const dv = n => { let s = 0; for (let i = 0; i < n; i++) s += (c.charCodeAt(i) - 48) * ((n - 1 - i) % 8 + 2); const r = s % 11; return r < 2 ? 0 : 11 - r; };
  return dv(12) === Number(c[12]) && dv(13) === Number(c[13]) ? c.replace(/^(..)(...)(...)(....)(..)$/, '$1.$2.$3/$4-$5') : null;
}
export function limparConfig(d) {
  const premios = (Array.isArray(d?.premios) ? d.premios : []).slice(0, 12).map((x, i) => {
    const nome = texto(x.nome, 40);
    if (!nome) falha(`Escreva o nome do prêmio ${i + 1}.`);
    return { id: texto(x.id, 24).replace(/[^\w-]/g, '') || 'p' + i, nome, curto: texto(x.curto, 14) || nome.slice(0, 14), icone: ICONES.includes(x.icone) ? x.icone : 'presente', condicao: texto(x.condicao, 120), exemplo: !!x.exemplo };
  });
  if (!premios.length) falha('Precisa de pelo menos um prêmio.');
  if (new Set(premios.map(x => x.id)).size !== premios.length) falha('Dois prêmios estão com a mesma identificação.');
  const validade = inteiro(d.validade, 1, 180) ?? falha('A validade vai de 1 a 180 dias.');
  const minimo = Math.round(Number(String(d.minimo ?? 0).replace(',', '.')) * 100) / 100;
  if (!(minimo >= 0 && minimo <= 1000)) falha('O pedido mínimo vai de 0 a 1.000 reais.');
  const periodo = PERIODOS.includes(Number(d.periodo ?? 60)) ? Number(d.periodo ?? 60) : falha('Escolha de quanto em quanto tempo o prêmio muda.');
  const link = texto(d.avaliar?.link, 300);
  if (link && !/^https:\/\/((www|search|maps)\.)?google\.com(\.br)?\/|^https:\/\/(g\.page|maps\.app\.goo\.gl)\//.test(link)) falha('O link de avaliação precisa ser do Google e começar com https://.');
  const empresa = texto(d.empresa, 100), contato = texto(d.contato, 80), cnpj = texto(d.cnpj, 20) ? cnpjBom(d.cnpj) ?? falha('Confira o CNPJ: ele tem 14 posições.') : '';
  return { empresa, cnpj, contato, loja: texto(d.loja, 40) || 'Rio Preto', ativo: !!d.ativo, conferido: d.conferido === true, autorizacao: texto(d.autorizacao, 40), periodo, validade, minimo, premios, avaliar: { ligado: !!d.avaliar?.ligado && !!link, link } };
}

// s é onde os dados ficam: config(), gravarConfig(c), cupom(codigo), gravarCupom(c), doAparelho(id), desde(dia),
// chaveCpf(cpf) (resumo que não mostra o número), temCpf(chave), gravarCadastro(chave, cadastro)
export function regras(s, agora = Date.now) {
  const hoje = () => diaDe(agora());
  const config = async () => (await s.config()) || structuredClone(EXEMPLO);
  function situacao(c) {
    if (c.usadoEm) return 'usado';
    if (hoje() > c.valeAte) return 'vencido';
    if (!c.registradoEm) return 'girado';
    return hoje() < c.valeDe ? 'cedo' : 'valendo';
  }
  // O cliente nunca recebe dados de cadastro; a equipe vê só o nome, para conferir.
  const mostra = c => { if (!c) return null; const { aparelho, nome, ...r } = c; return { ...r, situacao: situacao(c) }; };
  const mostraEquipe = c => ({ ...mostra(c), nome: c.nome || '' });
  const pendente = c => c && ['girado', 'cedo', 'valendo'].includes(situacao(c));

  async function cliente(aparelho) {
    const c = await config(), ultimo = aparelho ? await s.doAparelho(aparelho) : null;
    return { empresa: c.empresa || '', cnpj: c.cnpj || '', contato: c.contato || '', loja: c.loja, ativo: c.ativo, validade: c.validade, minimo: c.minimo || 0, premios: c.premios, autorizacao: c.autorizacao || '', avaliar: c.avaliar.ligado ? c.avaliar.link : '',
      cupom: mostra(ultimo), podeGirar: c.ativo && !ultimo?.registradoEm && !pendente(ultimo), hoje: hoje(), periodo: c.periodo || 60, vez: vezDe(agora(), c.periodo || 60) };
  }
  async function girar(aparelho) {
    if (!aparelho) falha('Abra a página de novo para girar.');
    const c = await config(), ultimo = await s.doAparelho(aparelho);
    if (!c.ativo) falha('A roleta está parada agora.', 409);
    if (pendente(ultimo)) return { cupom: mostra(ultimo), repetido: true };
    if (ultimo?.registradoEm) falha('Este celular já registrou um prêmio. É um prêmio por CPF.', 409);
    const dia = hoje(), { id, nome, curto, icone, condicao } = premioDe(c.premios, dia, vezDe(agora(), c.periodo || 60));
    let codigo; do codigo = novoCodigo(); while (await s.cupom(codigo));
    const cupom = { codigo, aparelho, premio: { id, nome, curto, icone, condicao }, minimo: c.minimo || 0, dia, giradoEm: agora(), registradoEm: 0, usadoEm: 0, valeDe: soma(dia, 1), valeAte: soma(dia, c.validade) };
    await s.gravarCupom(cupom);
    return { cupom: mostra(cupom) };
  }
  async function registrar(aparelho, codigo, dados) {
    const cad = limparCadastro(dados), chave = await s.chaveCpf(cad.cpf);
    const c = await s.cupom(limparCodigo(codigo));
    if (!c || !aparelho || c.aparelho !== aparelho) falha('Não achei esse prêmio neste celular.', 404);
    if (c.registradoEm) return { cupom: mostra(c) };
    if (situacao(c) !== 'girado') falha('Esse prêmio venceu. Abra a página de novo para girar.', 409);
    if (await s.temCpf(chave)) falha('Esse CPF já registrou um prêmio. É um prêmio por CPF.', 409);
    c.registradoEm = agora(); c.nome = cad.nome;
    await s.gravarCadastro(chave, { ...cad, codigo: c.codigo, premio: c.premio.nome, em: c.registradoEm, valeAte: c.valeAte, loja: (await config()).loja });
    await s.gravarCupom(c);
    return { cupom: mostra(c) };
  }
  async function ver(codigo) {
    const c = await achar(codigo);
    if (!c.registradoEm) falha('Código não encontrado.', 404);
    return { cupom: mostra(c) };
  }
  async function achar(codigo) {
    const cod = limparCodigo(codigo);
    if (cod.length !== 6) falha('O código tem 6 letras e números.');
    return (await s.cupom(cod)) || falha('Código não encontrado. Confira as letras com o cliente.', 404);
  }
  const consultar = async codigo => ({ cupom: mostraEquipe(await achar(codigo)) });
  async function baixar(codigo) {
    const { cupom } = await consultar(codigo), c = await s.cupom(cupom.codigo);
    const nao = { usado: 'Esse prêmio já foi entregue.', vencido: `Esse prêmio venceu em ${br(c.valeAte)}.`, cedo: `Esse prêmio vale a partir de ${br(c.valeDe)}.`, girado: 'O cliente ainda não registrou esse prêmio no celular.' }[cupom.situacao];
    if (nao) falha(nao, 409);
    c.usadoEm = agora(); await s.gravarCupom(c);
    return { cupom: mostraEquipe(c) };
  }
  async function desfazer(codigo) {
    const c = await s.cupom(limparCodigo(codigo));
    if (!c?.usadoEm) falha('Esse prêmio não está marcado como entregue.', 409);
    if (diaDe(c.usadoEm) !== hoje()) falha('Só dá para desfazer no mesmo dia.', 409);
    c.usadoEm = 0; await s.gravarCupom(c);
    return { cupom: mostraEquipe(c) };
  }
  async function numeros() {
    const l = await s.desde(soma(hoje(), -29)), por = {};
    for (const c of l) {
      const x = por[c.premio.nome] ||= { nome: c.premio.nome, girados: 0, registrados: 0, usados: 0 };
      x.girados++; if (c.registradoEm) x.registrados++; if (c.usadoEm) x.usados++;
    }
    const t = k => Object.values(por).reduce((a, x) => a + x[k], 0);
    return { girados: t('girados'), registrados: t('registrados'), usados: t('usados'), por: Object.values(por).sort((a, b) => b.girados - a.girados),
      ultimos: l.filter(c => c.usadoEm).sort((a, b) => b.usadoEm - a.usadoEm).slice(0, 8).map(mostra) };
  }
  return { config, cliente, girar, registrar, ver, consultar, baixar, desfazer, numeros, async salvar(d) { const c = limparConfig(d); await s.gravarConfig(c); return c; } };
}
