# Painel da rede Galo Zé

Site estático do painel da franqueadora (visão geral + modo TV).

- `index.html` — a página. Abra com `#tv` no fim do endereço para ir direto ao modo TV.
- `data/` — os números. As tarefas agendadas substituem estes arquivos:
  - `vendas.csv` — unidade, mês, loja/iFood/99Food (valor e pedidos), total e dias cobertos.
  - `unidades.csv` — notas Google/iFood, promoções e o perfil do Instagram de cada unidade (coluna `instagram`).
  - `instagram.csv` — posts no Instagram por unidade e mês (`completo` = 0 quando o perfil público não mostrava o mês inteiro e o número é um mínimo), e seguidores.
  - `hoje.csv` — vendas do dia por unidade e canal.
  - `hoje_entrega.csv` — tempo dos pedidos delivery do dia.
- `dash.js` — lê os CSV e desenha a página; recarrega os dados a cada 5 minutos.
- `tv.js`, `tv2.js`, `tv.css` — modo TV.
- `scripts/instagram.py` — usado pela rotina do Instagram: recebe as datas dos posts lidas nos perfis públicos e atualiza `data/instagram.csv` (mês atual e anterior). A meta é 4 posts por mês; no mês em andamento o alerta usa o ritmo proporcional aos dias.

A meta do mês fica em `tv2.js` (`GZ_META_CRESC`, em %).
