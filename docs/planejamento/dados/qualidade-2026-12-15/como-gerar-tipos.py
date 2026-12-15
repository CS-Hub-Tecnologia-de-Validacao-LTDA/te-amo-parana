# Uso, da raiz do repositório: python3 -I docs/planejamento/dados/qualidade-2026-12-15/como-gerar-tipos.py . docs/planejamento/dados/qualidade-2026-12-15/fontes-que-nao-sao-pesquisa.csv
# Classificação por regra simples (crédito e endereço). É estimativa para orientar a revisão, não dado do site.
import json,re,csv,sys,collections
base=sys.argv[1]; out=sys.argv[2]
e=json.load(open(base+'/src/data/eixos-escola.json'))['porCidade']
def norm(u): return re.sub(r'[?#].*$','',u.strip().lower().replace('http://','https://').rstrip('/')) if u else ''
def kind(cr,u):
    c=cr.lower(); u=(u or '').lower()
    if c.startswith('ibge') or 'ibge.gov' in u: return 'ibge'
    if 'inpi' in c or 'inpi.gov' in u: return 'inpi'
    if 'aen.pr' in u or 'agência estadual de notícias' in c: return 'noticia_governo'
    if 'prefeitura' in c or 'câmara municipal' in c or 'plano diretor' in c or re.search(r'\.pr\.gov\.br|\.pr\.leg\.br',u): return 'poder_publico'
    if 'decreto' in c or 'lei ' in c or 'leisestaduais' in u or 'legislacao' in u: return 'norma_legal'
    return 'pesquisa'
obras={}
for cid,ws in e.items():
    for w in ws:
        k=norm(w.get('u')) or ('cr:'+w['cr'].strip().lower())
        o=obras.setdefault(k,{'tipo':kind(w['cr'],w.get('u')),'cr':w['cr'],'u':w.get('u',''),'cid':set()})
        o['cid'].add(cid)
with open(out,'w',newline='',encoding='utf-8') as f:
    wr=csv.writer(f,lineterminator='\n'); wr.writerow(['tipo_estimado','credito','url','cidades','n_cidades'])
    for k,o in sorted(obras.items(),key=lambda t:(t[1]['tipo'],t[1]['cr'])):
        if o['tipo']!='pesquisa': wr.writerow([o['tipo'],o['cr'],o['u'],'; '.join(sorted(o['cid'])),len(o['cid'])])
print(len(obras), collections.Counter(o['tipo'] for o in obras.values()))
