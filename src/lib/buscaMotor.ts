// Motor puro de busca global tolerante a acento e maiúsculas + sugestões em busca vazia (Frente 08).

export type TipoItemBusca = 'cidade' | 'lugar' | 'rota' | 'trabalho' | 'festa';

export interface ItemBusca {
  tipo: TipoItemBusca;
  titulo: string;
  cidade: string;
  url: string;
  mapaUrl?: string;
  regional?: boolean;
  termos: string;
}

export interface IndiceBuscaPayload {
  versao: number;
  particionado?: boolean;
  trabalhosUrl?: string;
  itens: ItemBusca[];
  municipios: Array<[number, string, string]>;
}

export interface GrupoResultadoBusca {
  tipo: TipoItemBusca;
  rotulo: string;
  itens: ItemBusca[];
}

export const ROTULO_TIPO_BUSCA: Record<TipoItemBusca, string> = {
  cidade: 'Cidades',
  lugar: 'Lugares',
  rota: 'Rotas e passeios',
  festa: 'Festas',
  trabalho: 'Referências',
};

const ORDEM_TIPOS: TipoItemBusca[] = ['cidade', 'lugar', 'rota', 'festa', 'trabalho'];
const COLLATOR_PT = new Intl.Collator('pt-BR');
const cacheNormItem = new WeakMap<ItemBusca, { tituloNorm: string; cidadeNorm: string }>();

export function normalizarConsulta(s: string): string {
  return String(s || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

/**
 * Aceita apenas URLs internas sob o prefixo configurado (`base`), bloqueando protocolos externos,
 * esquema relativo `//`, caracteres de controle ou traversal.
 */
export function hrefBuscaSeguro(href: string | undefined | null, base: string): string | null {
  if (typeof href !== 'string') return null;
  const limpo = href.trim();
  if (!limpo || /[\u0000-\u001f\u007f]/.test(limpo)) return null;
  if (limpo.startsWith('//') || /^[a-z][a-z0-9+.-]*:/i.test(limpo)) return null;
  const prefixo = base.endsWith('/') ? base : `${base}/`;
  if (limpo !== base && !limpo.startsWith(prefixo)) return null;
  if (limpo.includes('\\') || /(^|\/)\.\.(\/|$)/.test(limpo)) return null;
  return limpo;
}

function obterNorms(item: ItemBusca): { tituloNorm: string; cidadeNorm: string } {
  let cached = cacheNormItem.get(item);
  if (!cached) {
    cached = {
      tituloNorm: normalizarConsulta(item.titulo),
      cidadeNorm: normalizarConsulta(item.cidade),
    };
    cacheNormItem.set(item, cached);
  }
  return cached;
}

function distanciaEdicao(a: string, b: string): number {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;
  const prev = new Uint16Array(b.length + 1);
  const curr = new Uint16Array(b.length + 1);
  for (let j = 0; j <= b.length; j++) prev[j] = j;
  for (let i = 1; i <= a.length; i++) {
    curr[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const custo = a[i - 1] === b[j - 1] ? 0 : 1;
      curr[j] = Math.min(prev[j] + 1, curr[j - 1] + 1, prev[j - 1] + custo);
    }
    prev.set(curr);
  }
  return prev[b.length];
}

export function buscarNoIndice(
  itens: ItemBusca[],
  consultaBruta: string,
  limitePorTipo = 5,
): { total: number; grupos: GrupoResultadoBusca[] } {
  const q = normalizarConsulta(consultaBruta);
  if (!q) return { total: 0, grupos: [] };
  const palavras = q.split(' ').filter(Boolean);

  const candidatosPorTipo = new Map<TipoItemBusca, Array<{ item: ItemBusca; score: number }>>();
  for (const t of ORDEM_TIPOS) candidatosPorTipo.set(t, []);

  for (const item of itens) {
    const termos = item.termos;
    if (!palavras.every((p) => termos.includes(p))) continue;

    const { tituloNorm, cidadeNorm } = obterNorms(item);
    let score = 50;
    if (tituloNorm === q || cidadeNorm === q) score = 0;
    else if (tituloNorm.startsWith(q) || cidadeNorm.startsWith(q)) score = 10;
    else if (palavras.every((p) => tituloNorm.includes(p))) score = 20;
    else if (termos.startsWith(q)) score = 30;

    candidatosPorTipo.get(item.tipo)?.push({ item, score });
  }

  let total = 0;
  const grupos: GrupoResultadoBusca[] = [];
  for (const tipo of ORDEM_TIPOS) {
    const lista = candidatosPorTipo.get(tipo) || [];
    if (!lista.length) continue;
    lista.sort((a, b) => a.score - b.score || COLLATOR_PT.compare(a.item.titulo, b.item.titulo));
    total += lista.length;
    grupos.push({
      tipo,
      rotulo: ROTULO_TIPO_BUSCA[tipo],
      itens: lista.slice(0, limitePorTipo).map((x) => x.item),
    });
  }
  return { total, grupos };
}

export function sugerirMunicipiosProximos(
  municipios: Array<[number, string, string]>,
  consultaBruta: string,
  limite = 3,
): Array<{ id: number; nome: string }> {
  const q = normalizarConsulta(consultaBruta);
  if (!q || !municipios?.length) return [];
  return municipios
    .map(([id, nome, norm]) => {
      const dist = Math.min(
        distanciaEdicao(q, norm),
        ...norm.split(' ').map((tok) => distanciaEdicao(q, tok)),
      );
      return { id, nome, dist };
    })
    .filter((x) => x.dist <= Math.max(3, Math.floor(q.length * 0.6)))
    .sort((a, b) => a.dist - b.dist || COLLATOR_PT.compare(a.nome, b.nome))
    .slice(0, limite)
    .map(({ id, nome }) => ({ id, nome }));
}
