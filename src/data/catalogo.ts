import atrativosRaw from './atrativos.json';
import categoriasRaw from './categorias.json';
import regioesRaw from './regioes.json';
import roteirosRaw from './roteiros.json';
import odsRaw from './ods.json';
import fotosRaw from './fotos.json';
import type {
  Atrativo,
  CategoriaId,
  CategoriaMeta,
  FotoRegistro,
  OdsCodigo,
  OdsInfo,
  Regiao,
  RegiaoId,
  Roteiro,
} from '../types';

export const DOMINIO_OFICIAL = 'https://ncs.org.br/te-amo-parana';
export const WHATSAPP_EQUIPE = '5543996719999';

export const ATRATIVOS = atrativosRaw as unknown as Atrativo[];
export const CATEGORIAS = categoriasRaw as unknown as CategoriaMeta[];
export const REGIOES = regioesRaw as unknown as Regiao[];
export const ROTEIROS = roteirosRaw as unknown as Roteiro[];
export const ODS_LISTA = odsRaw as unknown as OdsInfo[];
export const FOTOS = (fotosRaw as { politica?: string; nota?: string; fotos: FotoRegistro[] }).fotos;
export const POLITICA_FOTOS =
  (fotosRaw as { politica?: string; nota?: string }).politica ||
  (fotosRaw as { politica?: string; nota?: string }).nota ||
  'Todas as fotografias publicadas possuem licença livre conferida no Wikimedia Commons (CC0 1.0, Domínio público, CC BY ou CC BY-SA), com crédito completo TASL e link direto para o registro original.';

export const ATRATIVOS_IDS = new Set<string>(ATRATIVOS.map((a) => a.id));
export const ATRATIVOS_POR_ID = new Map<string, Atrativo>(ATRATIVOS.map((a) => [a.id, a]));
export const CATEGORIAS_POR_ID = new Map<CategoriaId, CategoriaMeta>(CATEGORIAS.map((c) => [c.id, c]));
export const REGIOES_POR_ID = new Map<RegiaoId, Regiao>(REGIOES.map((r) => [r.id, r]));
export const ROTEIROS_POR_ID = new Map<string, Roteiro>(ROTEIROS.map((r) => [r.id, r]));
export const ODS_POR_CODIGO = new Map<OdsCodigo, OdsInfo>(ODS_LISTA.map((o) => [o.codigo, o]));
export const FOTOS_POR_ID = new Map<string, FotoRegistro>(FOTOS.map((f) => [f.id, f]));

/** Mapa O(N) de fotos por atrativo (elimina scans quadráticos no boot e filtros). */
const FOTOS_POR_ESPACO_RAW = new Map<string, FotoRegistro[]>();
for (const f of FOTOS) {
  const arr = FOTOS_POR_ESPACO_RAW.get(f.espaco);
  if (arr) arr.push(f);
  else FOTOS_POR_ESPACO_RAW.set(f.espaco, [f]);
}

const FOTO_PRINCIPAL_POR_ATRATIVO = new Map<string, FotoRegistro>();
const FOTOS_POR_ATRATIVO = new Map<string, FotoRegistro[]>();
for (const a of ATRATIVOS) {
  const lista: FotoRegistro[] = [];
  const vistas = new Set<string>();
  const incluir = (f: FotoRegistro | undefined) => {
    if (!f || vistas.has(f.id)) return;
    vistas.add(f.id);
    lista.push(f);
  };
  if (a.fotoPrincipal) incluir(FOTOS_POR_ID.get(a.fotoPrincipal));
  if (a.fotosExtras) {
    for (const id of a.fotosExtras) incluir(FOTOS_POR_ID.get(id));
  }
  const doEspaco = FOTOS_POR_ESPACO_RAW.get(a.id);
  if (doEspaco) {
    for (const f of doEspaco) incluir(f);
  }
  FOTOS_POR_ATRATIVO.set(a.id, lista);
  if (lista[0]) FOTO_PRINCIPAL_POR_ATRATIVO.set(a.id, lista[0]);
}

export const ATRATIVOS_COM_FOTO = new Set<string>(FOTO_PRINCIPAL_POR_ATRATIVO.keys());

export const CIDADES_ORDENADAS: { nome: string; total: number; regiao: RegiaoId }[] = (() => {
  const mapa = new Map<string, { total: number; regiao: RegiaoId }>();
  for (const a of ATRATIVOS) {
    const atual = mapa.get(a.cidade);
    if (atual) atual.total += 1;
    else mapa.set(a.cidade, { total: 1, regiao: a.regiao });
  }
  return Array.from(mapa.entries())
    .map(([nome, info]) => ({ nome, ...info }))
    .sort((a, b) => b.total - a.total || a.nome.localeCompare(b.nome, 'pt-BR'));
})();

export function fotoDoAtrativo(atrativo: Atrativo): FotoRegistro | undefined {
  return FOTO_PRINCIPAL_POR_ATRATIVO.get(atrativo.id);
}

export function thumbDaFoto(foto: FotoRegistro): string {
  return foto.arquivoThumb || foto.arquivo;
}

export function todasFotosDoAtrativo(atrativo: Atrativo): FotoRegistro[] {
  return FOTOS_POR_ATRATIVO.get(atrativo.id) ?? [];
}

export function urlComoChegar(atrativo: Atrativo, app: 'google' | 'waze' | 'osm'): string {
  if (atrativo.modoLeitura || !Array.isArray(atrativo.coords)) return '';
  const [lng, lat] = atrativo.coords;
  if (app === 'waze') {
    return `https://waze.com/ul?ll=${lat},${lng}&navigate=yes`;
  }
  if (app === 'osm') {
    return `https://www.openstreetmap.org/?mlat=${lat}&mlon=${lng}#map=16/${lat}/${lng}`;
  }
  return `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`;
}

export function urlRoteiroGoogleMaps(roteiro: Roteiro): string {
  if (roteiro.somenteLeitura || roteiro.paradas.some(id => ATRATIVOS_POR_ID.get(id)?.modoLeitura)) return '';
  const paradas = roteiro.paradas
    .map((id) => ATRATIVOS_POR_ID.get(id))
    .filter((a): a is Atrativo & { coords: [number, number] } => Boolean(a && Array.isArray(a.coords)));
  if (paradas.length === 0) return 'https://www.google.com/maps';
  const orig = paradas[0];
  const dest = paradas[paradas.length - 1];
  const mid = paradas.slice(1, -1).slice(0, 8);
  const params = new URLSearchParams({
    api: '1',
    origin: `${orig.coords[1]},${orig.coords[0]}`,
    destination: `${dest.coords[1]},${dest.coords[0]}`,
    travelmode: 'driving',
  });
  if (mid.length > 0) {
    params.set('waypoints', mid.map((p) => `${p.coords[1]},${p.coords[0]}`).join('|'));
  }
  return `https://www.google.com/maps/dir/?${params.toString()}`;
}

export function urlWhatsAppTexto(texto: string): string {
  return `https://wa.me/?text=${encodeURIComponent(texto)}`;
}

export function urlWhatsAppEquipe(mensagem: string): string {
  return `https://wa.me/${WHATSAPP_EQUIPE}?text=${encodeURIComponent(mensagem)}`;
}
