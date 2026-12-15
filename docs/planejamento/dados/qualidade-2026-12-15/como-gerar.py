import json,csv,re,collections,os,unicodedata,sys
import pathlib
R=str(pathlib.Path(__file__).resolve().parents[4])+'/'
OUT=R+'docs/planejamento/dados/qualidade-2026-12-15/'
os.makedirs(OUT,exist_ok=True)
e=json.load(open(R+'src/data/eixos-escola.json'))['porCidade']
rede=json.load(open(R+'src/data/rede-parana.json'))['cidades']
lei=json.load(open(R+'src/data/leituras-cidades.json'))
mt=set(json.load(open(R+'src/data/mapa-turismo-2026.json'))['municipios'])
nre=json.load(open(R+'src/data/nre-municipios.json'))['municipios']
sedes=set(re.sub(r'^NRE ','',v['nre']) for v in nre.values())
def norm(s): return unicodedata.normalize('NFKD',s or '').encode('ascii','ignore').decode().lower()
ibge=lambda w:'ibge.gov.br' in (w.get('u') or '')
def W(name,head,rows):
    with open(OUT+name,'w',newline='',encoding='utf-8') as f:
        c=csv.writer(f); c.writerow(head); c.writerows(rows)
    print(name,len(rows))
nivel={c['nome']:c.get('nivel','principal') for c in rede}
# 1 cidades finas
rows=[]
for c in rede:
    n=c['nome']; ws=e.get(n,[])
    pm=[w for w in ws if w['s']=='pronto' and not ibge(w) and w.get('escopo') in ('municipio',None)]
    pr=[w for w in ws if w['s']=='pronto' and not ibge(w) and w.get('escopo')=='regiao']
    if nivel[n]=='principal' and len(pm)<=1:
        rows.append([n,c['eixo'],c['territorio'],len(pm),len(pr),'sim' if c['noMapa'] else 'não','sim' if n in mt else 'não','sim' if n in sedes else 'não', pm[0]['cr'][:160] if pm else ''])
rows.sort(key=lambda r:(r[3],r[6]!='sim',r[0]))
W('01-cidades-principais-finas.csv',['municipio','eixo','territorio','prontos_municipais_sem_ibge','prontos_regionais_sem_ibge','no_mapa','mapa_turismo_2026','sede_nre','unico_trabalho_municipal'],rows)
# 2 escopo
rows=[];sus=[]
cnt2=collections.Counter()
for n,ws in e.items():
    for u in {w.get('u') for w in ws if w.get('u')}: cnt2[u]+=1
for n,ws in e.items():
    for i,w in enumerate(ws):
        if w['s']!='pronto' or ibge(w): continue
        if w.get('escopo') is None: rows.append([n,i,w['cr'][:200],w['u']])
        if w.get('escopo')=='municipio':
            t=norm(w['cr']+' '+w.get('pt',''))
            if norm(n) not in t:
                sus.append([n,i,w['cr'][:200],(w.get('tx') or '')[:160],w['u']])
W('02a-prontos-sem-escopo.csv',['municipio','indice','credito','url'],rows)
multi=[]
for n,ws in e.items():
    for i,w in enumerate(ws):
        u=w.get('u') or ''
        if u and not ibge(w) and cnt2[u]>=3: multi.append([n,i,w['s'],w.get('escopo') or '',cnt2[u],w['cr'][:180],u])
multi.sort(key=lambda r:(r[6],r[0]))
W('02c-mesmo-trabalho-em-varias-cidades.csv',['municipio','indice','status','escopo','cidades_com_o_mesmo_link','credito','url'],multi)
W('02b-escopo-municipal-suspeito.csv',['municipio','indice','credito','resumo','url'],sus)
# 3 links
rows=[]
cnt=collections.Counter(w['u'] for ws in e.values() for w in ws if w.get('u'))
for n,ws in e.items():
    for i,w in enumerate(ws):
        u=w.get('u') or ''; m=None
        if not u: m='sem link'
        elif 'unicentro.br/ppgh/dissertacoes' in u: m='lista de dissertações, não o trabalho'
        elif 'books.google' in u: m='Google Livros'
        elif re.search(r'/(search|busca|Search)\b|[?&](q|query|lookfor)=',u): m='página de busca'
        elif re.match(r'^https?://[^/]+/?$',u): m='raiz do site, não o trabalho'
        if m: rows.append([n,i,w['s'],m,w['cr'][:180],u])
W('03-links-a-trocar.csv',['municipio','indice','status','problema','credito','url'],rows)
# 4 genero
rows=[]
pat=re.compile(r'[^.]*\b(a autora|o autor|a pesquisadora|o pesquisador|da autora|do autor|pela autora|pelo autor|ela |ele )[^.]*\.',re.I)
for n,v in lei.items():
    for m in re.finditer(r'[^.]*\b(a autora|o autor|a pesquisadora|o pesquisador|da autora|do autor|pela autora|pelo autor)\b[^.]*\.',v['texto'],re.I):
        rows.append([n,m.group(1),m.group(0).strip()[:300]])
W('04-leituras-genero.csv',['municipio','termo','frase'],rows)
# 5 abertura ibge
rows=[[n,v['texto'][:120]] for n,v in lei.items() if re.match(r'\s*(Conforme|Segundo|De acordo com)[^,]{0,40}IBGE',v['texto'])]
W('05-leituras-abertura-ibge.csv',['municipio','inicio'],rows)
# 6 resumos repetidos
by=collections.defaultdict(list)
for n,ws in e.items():
    for i,w in enumerate(ws):
        if w.get('tx'): by[w['tx']].append((n,i))
rows=[]
for tx,l in by.items():
    if len({x[0] for x in l})>1:
        for n,i in l: rows.append([n,i,len({x[0] for x in l}),tx[:200]])
W('06-resumos-repetidos.csv',['municipio','indice','cidades_com_o_mesmo_resumo','resumo'],rows)
# 7 sem mapa
rows=[[c['nome'],nivel[c['nome']],c['eixo'],c['territorio'],c['trabalhos'],'sim' if c['nome'] in mt else 'não','sim' if c['nome'] in sedes else 'não'] for c in rede if not c['noMapa']]
rows.sort(key=lambda r:(r[5]!='sim',r[6]!='sim',-r[4]))
W('07-cidades-sem-mapa.csv',['municipio','nivel','eixo','territorio','trabalhos','mapa_turismo_2026','sede_nre'],rows)
# 8 regionais
rows=[]
for c in rede:
    if nivel[c['nome']]=='regional':
        ws=e.get(c['nome'],[]); pm=[w for w in ws if w['s']=='pronto' and not ibge(w) and w.get('escopo')=='municipio']
        rows.append([c['nome'],c['eixo'],c['territorio'],len(pm),'sim' if c['nome'] in mt else 'não'])
W('08-cidades-regionais.csv',['municipio','eixo','territorio','prontos_municipais_sem_ibge','mapa_turismo_2026'],rows)
