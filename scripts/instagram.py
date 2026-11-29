#!/usr/bin/env python3
"""Atualiza data/instagram.csv com a contagem de posts por unidade e mês.

Uso: python3 scripts/instagram.py coleta.json [AAAA-MM-DD]

coleta.json (o que a rotina leu nos perfis públicos):
{
  "galozejatai": {
    "total": 271,            # número de publicações no cabeçalho do perfil
    "seguidores": 2500,
    "posts": [{"data": "2026-11-20", "fixado": false}, ...]   # datas no fuso de São Paulo
  },
  "galozeformosa": {"erro": "perfil não abriu"}
}

O perfil público sem login mostra só as publicações mais recentes (cerca de 12).
Por isso a contagem de um mês só é tratada como completa quando a lista chega
a um post (não fixado) anterior ao dia 1 desse mês, ou quando a lista tem todas
as publicações do perfil. Se não estiver completa, a contagem é um mínimo e
nunca diminui um número que já estava no arquivo.

A data de hoje (2º argumento, padrão = hoje) define o mês atual; o script
atualiza o mês atual e o anterior.
"""
import csv
import json
import os
import sys
from datetime import date, datetime
from zoneinfo import ZoneInfo

SP = ZoneInfo('America/Sao_Paulo')

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
UNIDADES = os.path.join(ROOT, 'data', 'unidades.csv')
SAIDA = os.path.join(ROOT, 'data', 'instagram.csv')
CAMPOS = ['unidade', 'mes', 'posts', 'completo', 'seguidores', 'atualizado']


def mes_de(d):
    return d.strftime('%Y-%m')


def mes_anterior(m):
    a, b = int(m[:4]), int(m[5:])
    return f'{a - 1}-12' if b == 1 else f'{a}-{b - 1:02d}'


def contar(info, mes):
    """Devolve (posts, completo) do mês a partir da coleta de um perfil."""
    datas = [(p['data'][:10], bool(p.get('fixado'))) for p in info.get('posts', [])]
    n = sum(1 for d, _ in datas if d[:7] == mes)
    inicio = mes + '-01'
    chega_antes = any(d < inicio for d, fix in datas if not fix)
    tudo = info.get('total') is not None and len(datas) >= int(info['total'])
    return n, chega_antes or tudo


def main():
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    with open(sys.argv[1], encoding='utf-8') as f:
        coleta = {k.lstrip('@').lower(): v for k, v in json.load(f).items()}
    hoje = date.fromisoformat(sys.argv[2]) if len(sys.argv) > 2 else datetime.now(SP).date()
    atual = mes_de(hoje)
    meses = [mes_anterior(atual), atual]
    agora = datetime.now(SP).strftime('%Y-%m-%d %H:%M')

    with open(UNIDADES, encoding='utf-8') as f:
        handles = {r['unidade']: (r.get('instagram') or '').lower() for r in csv.DictReader(f)}

    linhas = {}
    if os.path.exists(SAIDA):
        with open(SAIDA, encoding='utf-8') as f:
            for r in csv.DictReader(f):
                linhas[(r['unidade'], r['mes'])] = r

    resumo = []
    for unidade, h in handles.items():
        info = coleta.get(h)
        if not h or info is None or info.get('erro'):
            resumo.append(f'{unidade}: sem coleta' + (f" ({info['erro']})" if info and info.get('erro') else ''))
            continue
        partes = []
        for mes in meses:
            n, completo = contar(info, mes)
            velho = linhas.get((unidade, mes))
            if not completo and velho and velho.get('posts') not in (None, ''):
                n = max(n, int(velho['posts']))
            linhas[(unidade, mes)] = {
                'unidade': unidade, 'mes': mes, 'posts': n,
                'completo': 1 if completo else 0,
                'seguidores': info.get('seguidores', '') if mes == atual else (velho or {}).get('seguidores', ''),
                'atualizado': agora,
            }
            partes.append(f"{mes}: {n}{'' if completo else '+'}")
        resumo.append(f'{unidade}: ' + ', '.join(partes))

    with open(SAIDA, 'w', encoding='utf-8', newline='') as f:
        w = csv.DictWriter(f, fieldnames=CAMPOS, lineterminator='\n')
        w.writeheader()
        for k in sorted(linhas, key=lambda k: (k[0], k[1])):
            w.writerow({c: linhas[k].get(c, '') for c in CAMPOS})
    print('\n'.join(resumo))


if __name__ == '__main__':
    main()
