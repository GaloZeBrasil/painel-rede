// Onde os dados ficam. A tela usa sempre as mesmas funções:
//   servidor() -> site próprio, com tudo conferido no servidor
//   demonstracao(est) -> site próprio com a roleta desligada: gira só no aparelho, nada vai para o servidor e nenhum dado pessoal é guardado
//   teste(db)  -> página de teste no Claude (banco da página) ou, sem banco, só neste aparelho
import { regras, EXEMPLO } from './nucleo.js';
const claro = t => Object.assign(new Error(t), { claro: true });

export function servidor() {
  async function pedir(rota, corpo) {
    let r;
    try { r = await fetch('/api/' + rota, corpo === undefined ? { cache: 'no-store' } : { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(corpo) }); }
    catch { throw claro('Sem conexão agora. Tente de novo.'); }
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw Object.assign(claro(j.erro || 'O servidor não respondeu. Tente de novo.'), { status: r.status });
    return j;
  }
  return {
    modo: 'site',
    cliente: () => pedir('cliente'), girar: () => pedir('girar', {}), registrar: (codigo, dados) => pedir('registrar', { ...dados, codigo }), ver: codigo => pedir('ver', { codigo }),
    quem: () => pedir('quem'), entrar: codigo => pedir('entrar', { codigo }), sair: () => pedir('sair', {}),
    consultar: codigo => pedir('consultar', { codigo }), baixar: codigo => pedir('baixar', { codigo }), desfazer: codigo => pedir('desfazer', { codigo }),
    numeros: () => pedir('numeros'), config: () => pedir('config'), proximo: async () => (await pedir('proximo')).id, salvar: c => pedir('salvar', c)
  };
}

const gaveta = {
  mem: {},
  ler(k) { try { return JSON.parse(localStorage.getItem('gz-' + k)) ?? this.mem[k] ?? null; } catch { return this.mem[k] ?? null; } },
  por(k, v) { this.mem[k] = v; try { localStorage.setItem('gz-' + k, JSON.stringify(v)); } catch {} }
};
const resumo = async t => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)))].map(b => b.toString(16).padStart(2, '0')).join('');
export function teste(db, fixa = null) {
  let adianta = 0, aparelho = gaveta.ler('aparelho');
  const novo = () => { aparelho = crypto.randomUUID(); gaveta.por('aparelho', aparelho); };
  if (!aparelho) novo();
  const dados = s => s.exists ? structuredClone(s.data()) : null, lista = s => s.docs.map(d => structuredClone(d.data()));
  const cupons = () => gaveta.ler('cupons') || {}, exemplo = { ...structuredClone(EXEMPLO), ativo: true };
  const s = db ? {
    async config() { return dados(await db.doc('config/atual').get()) || structuredClone(exemplo); },
    gravarConfig: c => db.doc('config/atual').set({ ...c, ativo: true }),
    async fila() { return dados(await db.doc('config/fila').get()); }, gravarFila: f => db.doc('config/fila').set(f),
    async cupom(c) { return dados(await db.doc('cupons/' + c).get()); },
    gravarCupom: c => db.doc('cupons/' + c.codigo).set(c),
    async doAparelho(id) { return lista(await db.collection('cupons').where('aparelho', '==', id).limit(200).get()).sort((a, b) => b.giradoEm - a.giradoEm)[0] || null; },
    async desde(dia) { return lista(await db.collection('cupons').where('dia', '>=', dia).limit(1000).get()); },
    chaveCpf: resumo, async temCpf(k) { return (await db.doc('cadastros/' + k).get()).exists; }, gravarCadastro: (k, c) => db.doc('cadastros/' + k).set(c),
    async cadastros() { return lista(await db.collection('cadastros').limit(1000).get()); }
  } : {
    chaveCpf: resumo, temCpf: k => !!(gaveta.ler('cadastros') || {})[k], gravarCadastro: (k, c) => gaveta.por('cadastros', { ...gaveta.ler('cadastros'), [k]: c }),
    cadastros: () => Object.values(gaveta.ler('cadastros') || {}),
    config: () => gaveta.ler('config') || structuredClone(exemplo), gravarConfig: c => gaveta.por('config', { ...c, ativo: true }),
    fila: () => gaveta.ler('fila'), gravarFila: f => gaveta.por('fila', f),
    cupom: c => cupons()[c] || null, gravarCupom: c => gaveta.por('cupons', { ...cupons(), [c.codigo]: c }),
    doAparelho: id => Object.values(cupons()).filter(c => c.aparelho === id).sort((a, b) => b.giradoEm - a.giradoEm)[0] || null,
    desde: dia => Object.values(cupons()).filter(c => c.dia >= dia)
  };
  if (fixa) Object.assign(s, { config: () => structuredClone(fixa), gravarCadastro: (k, c) => gaveta.por('cadastros', { ...gaveta.ler('cadastros'), [k]: { em: c.em } }), gravarCupom: ({ nome, ...c }) => gaveta.por('cupons', { ...cupons(), [c.codigo]: c }) });
  const r = regras(s, () => Date.now() + adianta * 864e5), seguro = f => async (...a) => {
    try { return await f(...a); } catch (e) { if (e.claro) throw e; console.error(e); throw claro('Não foi possível salvar agora. Tente de novo.'); }
  };
  const api = { modo: 'teste', juntos: !!db, cliente: () => r.cliente(aparelho), girar: () => r.girar(aparelho), registrar: (c, d) => r.registrar(aparelho, c, d), ver: r.ver, cadastros: () => s.cadastros(),
    quem: async () => ({ papel: 'gerente' }), consultar: r.consultar, baixar: r.baixar, desfazer: r.desfazer, numeros: r.numeros, config: r.config, proximo: r.proximo, salvar: r.salvar };
  for (const k in api) if (typeof api[k] === 'function') api[k] = seguro(api[k]);
  return { ...api, outroCliente: novo, amanha(n) { adianta = n; }, get adiantado() { return adianta; } };
}
export function demonstracao(est) {
  const a = teste(null, { ...est, ativo: true, avaliar: { ligado: !!est.avaliar, link: est.avaliar } });
  return { modo: 'demo', cliente: a.cliente, girar: a.girar, registrar: a.registrar, ver: a.ver, outroCliente: a.outroCliente, amanha: a.amanha };
}
