{
const UNIDADES = window.GZ_UNIDADES || [];
const ENVIO = window.GZ_ENVIO_URL || '';
const CAMPOS = ['troco_inicial','dinheiro_contado','sangria','dinheiro_caixa','cartao','ifood_online','pix_manual','pix_online','voucher'];
const VENDAS = ['cartao','ifood_online','pix_manual','pix_online','voucher'];
const NOMES = {troco_inicial:'Troco inicial',dinheiro_contado:'Dinheiro contado',sangria:'Sangrias',dinheiro_caixa:'Fica no caixa',
  cartao:'Cartão',ifood_online:'iFood on-line',pix_manual:'Pix manual',pix_online:'Pix on-line',voucher:'Voucher'};
const $ = id => document.getElementById(id);

// Formata 1234.5 como "1.234,50" sem depender do idioma do navegador
const fmt2 = v => { const [i,d] = Math.abs(Math.round((v||0)*100)/100).toFixed(2).split('.'); return i.replace(/\B(?=(\d{3})+(?!\d))/g,'.')+','+d; };
const brl = v => { v = Math.round((v||0)*100)/100; return (v<0?'−':'')+'R$ '+fmt2(v); };
// Aceita 12,50 · 12.50 · 1.234,56 · 1234 · R$ 12,5
const parse = s => {
  s = String(s||'').replace(/[R$\s\u00a0]/gi,'').replace(/[−–]/g,'-'); if(!s) return 0;
  if(/[^\d.,-]/.test(s)) return NaN;
  const neg = s.startsWith('-'); s = s.replace(/-/g,'').replace(/[.,]+$/,''); if(!/\d/.test(s)) return NaN;
  const i = Math.max(s.lastIndexOf(','), s.lastIndexOf('.')); let n;
  if(i<0) n = Number(s);
  else { const dec = s.slice(i+1).replace(/[.,]/g,''), intp = s.slice(0,i).replace(/[.,]/g,'');
    const milhar = dec.length===3 && s[i]==='.' && !s.includes(',');
    n = (!dec.length||milhar) ? Number((intp||'0')+dec) : Number((intp||'0')+'.'+dec); }
  return isFinite(n) ? Math.round((neg?-n:n)*100)/100 : NaN;
};
const fmtIn = v => v ? fmt2(Number(v)) : '';
const iso = d => d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const br = k => k.slice(8,10)+'/'+k.slice(5,7)+'/'+k.slice(0,4);
// Antes das 6h ainda é o movimento do dia anterior
const hoje = () => { const d = new Date(); if(d.getHours()<6) d.setDate(d.getDate()-1); return iso(d); };

const store = {
  get(k){ try{ return JSON.parse(localStorage.getItem(k)||'null'); }catch(e){ return null; } },
  set(k,v){ try{ localStorage.setItem(k, JSON.stringify(v)); }catch(e){} },
  del(k){ try{ localStorage.removeItem(k); }catch(e){} }
};

let unidade = null;
const chave = () => 'gz-caixa-rascunho-'+(unidade?unidade.id:'');

function valores(){ const o={}; CAMPOS.forEach(c => o[c]=parse($(c).value)); return o; }
function recalc(){
  const v = valores(), ok = CAMPOS.every(c => !isNaN(v[c]));
  const din = Math.round(((v.dinheiro_contado||0)-(v.troco_inicial||0)+(v.sangria||0))*100)/100;
  const tot = Math.round((din + VENDAS.reduce((a,c)=>a+(v[c]||0),0))*100)/100;
  $('dinheiro_calc').textContent = isNaN(din) ? '—' : brl(din);
  $('total').textContent = ok ? brl(tot) : '—';
  CAMPOS.forEach(c => $(c).setAttribute('aria-invalid', isNaN(v[c]) ? 'true' : 'false'));
  return {v, ok, din, tot};
}
function salvarRascunho(){
  if(!unidade) return;
  const d = {dia:$('dia').value, responsavel:$('responsavel').value, obs:$('obs').value};
  CAMPOS.forEach(c => d[c] = $(c).value);
  store.set(chave(), d);
}
function carregarRascunho(){
  const d = store.get(chave());
  $('dia').value = (d && d.dia) || hoje();
  $('responsavel').value = (d && d.responsavel) || '';
  $('obs').value = (d && d.obs) || '';
  CAMPOS.forEach(c => $(c).value = (d && d[c]) || '');
  recalc();
}

CAMPOS.forEach(c => {
  $(c).addEventListener('input', () => { recalc(); salvarRascunho(); });
  $(c).addEventListener('blur', () => { const n = parse($(c).value); if(!isNaN(n)) $(c).value = fmtIn(n); salvarRascunho(); });
});
['dia','responsavel','obs'].forEach(id => $(id).addEventListener('input', salvarRascunho));

function erro(t){ const m=$('msg'); m.className='msg err'; m.textContent=t; }

$('form').addEventListener('submit', async e => {
  e.preventDefault();
  const r = recalc();
  if(!$('responsavel').value.trim()){ erro('Escreva o seu nome antes de enviar.'); $('responsavel').focus(); return; }
  if(!r.ok){ erro('Valor inválido em: '+CAMPOS.filter(c=>isNaN(r.v[c])).map(c=>NOMES[c]).join(', ')+'. Use só números, com vírgula nos centavos (ex.: 1.234,56).'); return; }
  if(r.din < -0.004){ erro('As vendas em dinheiro ficaram negativas. Confira o troco inicial e a contagem.'); return; }
  if(r.v.dinheiro_caixa - r.v.dinheiro_contado > 0.004){ erro('O dinheiro que fica no caixa não pode ser maior que o dinheiro contado.'); return; }
  const dia = $('dia').value;
  if(!/^\d{4}-\d\d-\d\d$/.test(dia)){ erro('Escolha o dia do movimento.'); return; }
  if(dia > iso(new Date())){ erro('O dia do movimento não pode ser no futuro.'); return; }

  const doc = Object.assign({}, r.v, {
    unidade: unidade.id, unidade_nome: unidade.nome, dia,
    responsavel: $('responsavel').value.trim().slice(0,60),
    dinheiro: r.din, total: r.tot, obs: $('obs').value.trim().slice(0,1000),
    enviado_em: new Date().toISOString()
  });

  const btn = $('enviar'); btn.disabled = true;
  const m = $('msg'); m.className='msg'; m.textContent='Enviando…';
  try{
    if(ENVIO){
      // text/plain evita a checagem extra do navegador; o servidor lê o JSON do corpo
      const res = await fetch(ENVIO, {method:'POST', headers:{'Content-Type':'text/plain;charset=utf-8'}, body:JSON.stringify(doc)});
      const j = await res.json().catch(()=>({}));
      if(!res.ok || j.ok === false) throw new Error(j.erro || 'falha');
    }
    store.del(chave());
    mostrarFeito(doc);
    m.textContent='';
  }catch(err){
    erro(err && err.message && err.message!=='falha' && err.message!=='Failed to fetch'
      ? err.message
      : 'Não foi possível enviar agora. Os valores continuam aqui; confira a internet e tente de novo.');
  }finally{ btn.disabled = false; }
});

function mostrarFeito(doc){
  $('form-box').hidden = true;
  const box = $('done'); box.hidden = false;
  $('done-sub').textContent = ENVIO
    ? 'Fechamento de '+br(doc.dia)+' de '+doc.unidade_nome+', lançado por '+doc.responsavel+'.'
    : 'Prévia: este fechamento de '+br(doc.dia)+' não foi guardado. É assim que ele chegaria.';
  $('done-total').textContent = brl(doc.total);
  const dl = $('done-list'); dl.textContent = '';
  const linhas = [['Vendas em dinheiro', doc.dinheiro]].concat(VENDAS.map(c=>[NOMES[c], doc[c]])).concat([['Sangrias', doc.sangria], ['Fica no caixa', doc.dinheiro_caixa]]);
  linhas.forEach(([k,v]) => { const dt=document.createElement('dt'); dt.textContent=k; const dd=document.createElement('dd'); dd.textContent=brl(v); dl.append(dt,dd); });
  box.scrollIntoView({behavior:'smooth', block:'start'});
}
$('novo').addEventListener('click', () => {
  $('done').hidden = true; $('form-box').hidden = false;
  carregarRascunho(); $('msg').textContent=''; window.scrollTo({top:0, behavior:'smooth'});
});

function rota(){
  const id = location.hash.replace(/^#/,'');
  unidade = UNIDADES.find(u => u.id === id) || UNIDADES[0];
  $('preview-banner').hidden = !!ENVIO;
  $('done').hidden = true;
  $('unit-name').textContent = 'Galo Zé ' + unidade.nome;
  $('hero-sub').textContent = 'Lance os valores do fechamento do dia e toque em Enviar. Não precisa de login.';
  $('form-box').hidden = false;
  document.title = 'Fechamento do caixa · ' + unidade.nome;
  carregarRascunho(); $('msg').textContent='';
}
addEventListener('hashchange', rota);
rota();
}
