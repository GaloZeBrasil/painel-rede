{
const UNIDADES = window.GZ_UNIDADES || [];
const TESTE = window.GZ_TESTE === true;
const ENVIO = TESTE ? '' : (window.GZ_ENVIO_URL || '');
const NUMS = ['troco_inicial','contado','fica'];
const ROT = {troco_inicial:'Troco inicial', contado:'Dinheiro contado', fica:'Quanto ficou na gaveta'};
// Cada pergunta de Sim ou Não abre uma lista de valores
const LISTAS = {
  antes:    {campo:'saidas_antes',     texto:'Motivo', ex:'Ex.: entregador', exige:true,  passo:'2'},
  entradas: {campo:'entradas',         texto:'Motivo', ex:'Ex.: troco',      exige:true,  passo:'3'},
  depois:   {campo:'retiradas_depois', texto:'Motivo', ex:'Ex.: cofre',      exige:true,  passo:'5'},
  troco:    {campo:'troco_pix',        texto:'Número do pedido', ex:'Nº do pedido', exige:false, passo:'7'},
  pix:      {campo:'pix_direto',       texto:'Número do pedido', ex:'Nº do pedido', exige:false, passo:'8'}
};
const $ = id => document.getElementById(id);
const r2 = v => Math.round(v*100)/100;

const fmt2 = v => { const [i,d] = Math.abs(r2(v||0)).toFixed(2).split('.'); return i.replace(/\B(?=(\d{3})+(?!\d))/g,'.')+','+d; };
const brl = v => { v = r2(v||0); return (v<0?'−':'')+'R$ '+fmt2(v); };
// Aceita 12,50 · 12.50 · 1.234,56 · 1234 · R$ 12,5. Vazio = null (não lançado), nunca zero.
const parse = s => {
  s = String(s||'').replace(/[R$\s\u00a0]/gi,''); if(!s) return null;
  if(/[^\d.,]/.test(s)) return NaN;
  s = s.replace(/[.,]+$/,''); if(!/\d/.test(s)) return NaN;
  const i = Math.max(s.lastIndexOf(','), s.lastIndexOf('.')); let n;
  if(i<0) n = Number(s);
  else { const dec = s.slice(i+1).replace(/[.,]/g,''), intp = s.slice(0,i).replace(/[.,]/g,'');
    const milhar = dec.length===3 && s[i]==='.' && !s.includes(',');
    n = (!dec.length||milhar) ? Number((intp||'0')+dec) : Number((intp||'0')+'.'+dec); }
  return isFinite(n) ? r2(n) : NaN;
};
const iso = d => d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const br = k => k.slice(8,10)+'/'+k.slice(5,7)+'/'+k.slice(0,4);
// Antes das 6h ainda é o movimento do dia anterior
const hoje = () => { const d = new Date(); if(d.getHours()<6) d.setDate(d.getDate()-1); return iso(d); };
const store = {
  get(k){ try{ return JSON.parse(localStorage.getItem(k)||'null'); }catch(e){ return null; } },
  set(k,v){ try{ localStorage.setItem(k, JSON.stringify(v)); }catch(e){} },
  del(k){ try{ localStorage.removeItem(k); }catch(e){} }
};

const unidade = UNIDADES.find(u => u.id === location.hash.slice(1)) || UNIDADES[0];
const chave = 'gz-caixa-dinheiro-'+(TESTE?'teste-':'')+unidade.id;

/* listas */
const resposta = k => { const r = document.querySelector('input[name="tem-'+k+'"]:checked'); return r ? r.value : ''; };
function linha(k, valor, motivo){
  const c = LISTAS[k], d = document.createElement('div'); d.className = 'lin';
  const v = document.createElement('input'); v.className='money v'; v.inputMode='decimal'; v.placeholder='0,00'; v.value=valor||''; v.setAttribute('aria-label','Valor, passo '+c.passo);
  const m = document.createElement('input'); m.className='m'; m.maxLength=80; m.placeholder=c.ex; m.value=motivo||''; m.setAttribute('aria-label',c.texto+', passo '+c.passo);
  if(k==='pix' || k==='troco') m.inputMode='numeric';
  const x = document.createElement('button'); x.type='button'; x.textContent='×'; x.setAttribute('aria-label','Tirar esta linha');
  x.onclick = () => { d.remove(); if(!$('lins-'+k).children.length) linha(k); mudou(); };
  v.addEventListener('blur', () => { arrumar(v); mudou(); });
  d.append(v,m,x); $('lins-'+k).append(d); return v;
}
function abrir(k){
  const sim = resposta(k)==='sim'; $('box-'+k).hidden = !sim;
  if(sim && !$('lins-'+k).children.length) linha(k);
  if(resposta(k)) $('yn-'+k).classList.remove('falta');
}
const arrumar = el => { const n = parse(el.value); if(n!==null && !isNaN(n)) el.value = fmt2(n); };
const linhasDe = k => [...$('lins-'+k).children].map(d => ({el:d, valor:parse(d.querySelector('.v').value), motivo:d.querySelector('.m').value.trim()}));
const usadas = k => resposta(k)==='sim' ? linhasDe(k).filter(l => l.valor!==null || l.motivo) : [];
const soma = k => r2(usadas(k).reduce((a,l) => a+(l.valor||0), 0));

/* conta interna: contado − retirada depois = ficou. Não mostra vendas nem o valor do Consumer. */
function conferir(){
  const contado = parse($('contado').value), fica = parse($('fica').value), troco = parse($('troco_inicial').value);
  const p = $('chk'), avisos = []; p.hidden = true; p.className='chk';
  const ns = [contado,fica].every(n => n!==null && !isNaN(n));
  // Espera a retirada do passo 5 estar preenchida para não avisar antes da hora
  const us = usadas('depois'), pronto = ns && (resposta('depois')==='nao' || (us.length>0 && us.every(l => l.valor>0)));
  if(pronto){
    const tirou = soma('depois'), deve = r2(contado-tirou);
    if(Math.abs(deve-fica) >= .01){
      avisos.push('Os números não fecham. Você contou '+brl(contado)+(tirou?' e tirou '+brl(tirou):' e não tirou nada depois')+
        (deve<0 ? ', mais do que tinha na gaveta.' : ', então deveriam ficar '+brl(deve)+', e você lançou '+brl(fica)+'.'));
    }
  }
  const antes = usadas('antes').map(l=>l.valor).filter(Boolean), rep = usadas('depois').find(l => l.valor && antes.includes(l.valor));
  if(rep) avisos.push('O valor '+brl(rep.valor)+' está nos passos 2 e 5. Se for o mesmo dinheiro, deixe só em um.');
  if(contado!==null && !isNaN(contado) && troco!==null && !isNaN(troco) && resposta('antes') && resposta('entradas')
     && r2(contado+soma('antes')-soma('entradas')-soma('troco')-troco) < 0)
    avisos.push('Tem menos dinheiro na gaveta do que deveria, só com o que você lançou. Veja se faltou lançar alguma saída no passo 2.');
  if(avisos.length){ p.classList.add('bad'); p.textContent = avisos.join(' ')+' Conte de novo. Se estiver certo, explique em Observação.'; p.hidden=false; }
  else if(pronto){ p.classList.add('ok'); p.textContent='A contagem fecha.'; p.hidden=false; }
  return avisos;
}
function mudou(){
  NUMS.forEach(c => $(c).setAttribute('aria-invalid', Number.isNaN(parse($(c).value))));
  conferir();
  const d = {salvo:hoje(), dia:$('dia').value, responsavel:$('responsavel').value, obs:$('obs').value, l:{}};
  NUMS.forEach(c => d[c]=$(c).value);
  Object.keys(LISTAS).forEach(k => d.l[k]={r:resposta(k), i:[...$('lins-'+k).children].map(e => [e.querySelector('.v').value, e.querySelector('.m').value])});
  store.set(chave, d);
}
function carregar(){
  let d = store.get(chave) || {};
  if(d.salvo !== hoje()) d = {}; // rascunho de outro dia não volta, para não lançar no dia errado
  $('dia').value = d.dia || hoje(); $('responsavel').value = d.responsavel || ''; $('obs').value = d.obs || '';
  NUMS.forEach(c => $(c).value = d[c] || '');
  Object.keys(LISTAS).forEach(k => {
    const s = (d.l && d.l[k]) || {};
    $('lins-'+k).textContent = ''; (s.i||[]).forEach(([v,m]) => linha(k,v,m));
    document.querySelectorAll('input[name="tem-'+k+'"]').forEach(r => r.checked = r.value === s.r);
    abrir(k); $('yn-'+k).classList.remove('falta');
  });
  conferir();
}
NUMS.forEach(c => $(c).addEventListener('blur', () => { arrumar($(c)); mudou(); }));
Object.keys(LISTAS).forEach(k => {
  document.querySelectorAll('input[name="tem-'+k+'"]').forEach(r => r.addEventListener('change', () => { abrir(k); mudou(); }));
  $('mais-'+k).onclick = () => { linha(k).focus(); mudou(); };
});
$('form').addEventListener('input', e => { if(e.target.type!=='radio') mudou(); });

/* envio */
function erro(t, el){ const m=$('msg'); m.className='msg err'; m.textContent=t; if(el){ el.focus({preventScroll:true}); el.scrollIntoView({block:'center',behavior:'smooth'}); } }
function montar(){
  const dia = $('dia').value;
  if(!/^\d{4}-\d\d-\d\d$/.test(dia)) return erro('Escolha o dia do movimento.', $('dia'));
  if(dia > iso(new Date())) return erro('O dia do movimento não pode ser no futuro.', $('dia'));
  if(!$('responsavel').value.trim()) return erro('Escreva o seu nome.', $('responsavel'));
  const ordem = ['troco_inicial','#antes','#entradas','contado','#depois','fica','#troco','#pix'], doc = {};
  for(const c of ordem){
    if(c[0]!=='#'){
      const n = parse($(c).value);
      if(n===null) return erro('Falta preencher: '+ROT[c]+'. Se for zero, escreva 0.', $(c));
      if(isNaN(n)) return erro('Valor inválido em '+ROT[c]+'. Use só números, com vírgula nos centavos.', $(c));
      doc[c] = n; continue;
    }
    const k = c.slice(1), L = LISTAS[k], r = resposta(k);
    if(!r){ $('yn-'+k).classList.add('falta'); return erro('Responda Sim ou Não no passo '+L.passo+'.', document.querySelector('input[name="tem-'+k+'"]')); }
    const us = usadas(k);
    if(r==='sim' && !us.length) return erro('Você respondeu Sim no passo '+L.passo+'. Escreva o valor.', $('lins-'+k).querySelector('.v'));
    for(const l of us){
      if(!l.valor) return erro('Confira o valor no passo '+L.passo+'. Use só números, com vírgula nos centavos.', l.el.querySelector('.v'));
      if(L.exige && !l.motivo) return erro('Escreva o motivo no passo '+L.passo+'.', l.el.querySelector('.m'));
    }
    doc[L.campo] = us.map(l => ({valor:l.valor, motivo:l.motivo.slice(0,80)}));
  }
  const obs = $('obs').value.trim();
  if(conferir().length && obs.length < 5) return erro('Os números não fecham. Conte de novo ou explique em Observação o que aconteceu.', $('obs'));
  return {formato:'dinheiro', unidade:unidade.id, dia, responsavel:$('responsavel').value.trim().slice(0,60),
    troco_inicial:doc.troco_inicial, dinheiro_contado:doc.contado, dinheiro_caixa:doc.fica,
    saidas_antes:doc.saidas_antes, entradas:doc.entradas, retiradas_depois:doc.retiradas_depois, troco_pix:doc.troco_pix, pix_direto:doc.pix_direto,
    obs:obs.slice(0,1000)};
}
$('form').addEventListener('submit', async e => {
  e.preventDefault();
  const doc = montar(); if(!doc) return;
  if(!ENVIO && !TESTE) return erro('O envio ainda não está ligado.');
  const btn = $('enviar'), m = $('msg'); btn.disabled = true; m.className='msg'; m.textContent='Enviando…';
  try{
    if(ENVIO){
      const res = await fetch(ENVIO, {method:'POST', headers:{'Content-Type':'text/plain;charset=utf-8'}, body:JSON.stringify(doc)});
      const j = await res.json().catch(() => ({}));
      // Só vale com o "ok" da planilha: resposta estranha não pode parecer envio feito
      if(!res.ok || j.ok !== true) throw new Error(j.erro || 'falha');
    }
    store.del(chave); feito(doc); m.textContent='';
  }catch(err){
    erro(err && err.message && !['falha','Failed to fetch','Load failed'].includes(err.message) ? err.message
      : 'Não foi possível enviar agora. Os valores continuam aqui; confira a internet e tente de novo.');
  }finally{ btn.disabled = false; }
});

const total = l => r2(l.reduce((a,x) => a+x.valor, 0));
const lista = (id, ls) => { const dl=$(id); dl.textContent=''; ls.forEach(([k,v]) => { const a=document.createElement('dt'), b=document.createElement('dd'); a.textContent=k; b.textContent=v; dl.append(a,b); }); };
function feito(d){
  $('form-box').hidden = true; $('done').hidden = false;
  $('t-done').textContent = TESTE ? 'Teste concluído' : 'Fechamento enviado';
  $('done-sub').textContent = TESTE ? 'Nada foi guardado. No dia a dia, a atendente vê este resumo depois de enviar.'
    : 'Fechamento de '+br(d.dia)+' de '+unidade.nome+', lançado por '+d.responsavel+'.';
  lista('done-list', [['Troco inicial',brl(d.troco_inicial)],['Saiu antes da contagem',brl(total(d.saidas_antes))],['Entrou sem ser venda',brl(total(d.entradas))],
    ['Dinheiro contado',brl(d.dinheiro_contado)],['Retirada depois da contagem',brl(total(d.retiradas_depois))],['Ficou na gaveta',brl(d.dinheiro_caixa)],['Troco enviado por Pix',brl(total(d.troco_pix))],['Pix direto na conta',brl(total(d.pix_direto))]]);
  if(TESTE){
    const S = total(d.saidas_antes), D = total(d.retiradas_depois), E = total(d.entradas), T = total(d.troco_pix);
    const ls = [['Vendas em dinheiro, calculadas',brl(d.dinheiro_contado+S-E-T-d.troco_inicial)],['Total que saiu no dia',brl(S+D)],
      ['Diferença na contagem',brl(d.dinheiro_caixa-(d.dinheiro_contado-D))]];
    [['Saída',d.saidas_antes],['Entrada',d.entradas],['Retirada',d.retiradas_depois],['Troco por Pix, pedido',d.troco_pix],['Pix direto, pedido',d.pix_direto]].forEach(([n,l]) => l.forEach(x => ls.push([n+': '+(x.motivo||'sem número'),brl(x.valor)])));
    ls.push(['Cartão, iFood, Pix e voucher','não lançado']);
    lista('receb-list', ls); $('receb').hidden = false;
  }
  $('done').scrollIntoView({behavior:'smooth', block:'start'});
}
$('novo').addEventListener('click', () => { $('done').hidden = $('receb').hidden = true; $('form-box').hidden = false; carregar(); $('msg').textContent=''; window.scrollTo({top:0,behavior:'smooth'}); });

document.body.classList.toggle('teste', TESTE);
$('aviso-teste').hidden = !TESTE;
$('unit-name').textContent = 'Galo Zé '+unidade.nome;
document.title = (TESTE?'Teste · ':'')+'Fechamento do caixa · '+unidade.nome;
carregar();
}
