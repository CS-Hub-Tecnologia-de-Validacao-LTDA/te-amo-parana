import {
  ATRATIVOS,
  ATRATIVOS_POR_ID,
  FOTOS,
  FOTOS_POR_ID,
  REGIOES_POR_ID,
  todasFotosDoAtrativo,
} from '../data/catalogo';
import catalogoBruto from '../data/pontos-xr.json';
import type { Atrativo, FotoRegistro, RegiaoId } from '../types';
import { normalizarAngulo180 } from './math3d';
import type {
  CatalogoXRArquivo,
  FormatoXR,
  HotspotXR,
  PainelGaleria3D,
  PaisagemSonoraXR,
  PontoXR,
  VistaXR,
} from './types';

const CATALOGO = catalogoBruto as unknown as CatalogoXRArquivo;
const PONTOS_POR_ATRATIVO = new Map<string, PontoXR>(CATALOGO.pontos.map((p) => [p.atrativoId, p]));

export interface ItemMenuXR {
  atrativoId: string;
  rotulo: string;
  cidade: string;
  formato: FormatoXR;
}

export interface GruposMenuEstadualXR {
  esferas360: ItemMenuXR[];
  panoramasCurvos: ItemMenuXR[];
  cidadesMirante3D: ItemMenuXR[];
}

function inferirPaisagemSonora(a: Atrativo): PaisagemSonoraXR {
  const txt = `${a.nome} ${a.resumo} ${a.subtipo || ''}`.toLowerCase();
  if (/cataratas|salto|cachoeira|queda|cascat|furna|rio\s+igua/i.test(txt)) return 'cachoeira';
  if (/ilha|ba[íi]a|praia|porto|cais|itiber[êe]|litoral|superagui|paranagu[áa]|antonina|guaraque/i.test(txt)) {
    return 'litoral';
  }
  if (/vila\s+velha|arenito|c[âa]nion|guartel[áa]|campos\s+gerais|escarpa/i.test(txt)) return 'campos';
  if (a.categoria === 'natureza' || a.categoria === 'rural' || /parque|bosque|mata|bot[âa]nico|floresta/i.test(txt)) {
    return 'mata';
  }
  if (a.categoria === 'patrimonio' || a.categoria === 'cultura' || /museu|igreja|catedral|teatro|esta[çc][ãa]o/i.test(txt)) {
    return 'patrimonio';
  }
  return 'urbano';
}

function inferirPaletaCeu(regiao: RegiaoId, paisagem: PaisagemSonoraXR): [string, string, string] {
  if (paisagem === 'litoral' || regiao === 'eixo-1-porto-serra') return ['#164770', '#7BB0D4', '#1F3744'];
  if (paisagem === 'campos' || regiao === 'eixo-2-tropas-campos') return ['#344B5E', '#C4956A', '#382C22'];
  if (paisagem === 'cachoeira' || regiao === 'eixo-6-oeste-fronteira') return ['#1A4458', '#74A1B5', '#24362C'];
  if (regiao === 'eixo-5-norte-cafe') return ['#263B33', '#B5875E', '#33231D'];
  return ['#173B2E', '#5A8B73', '#232B24'];
}

function fotoParaPainel(foto: FotoRegistro): PainelGaleria3D {
  const atr = ATRATIVOS_POR_ID.get(foto.espaco);
  return {
    fotoId: foto.id,
    arquivo: foto.arquivo,
    titulo: atr ? `${atr.nomeCurto} (${atr.cidade})` : foto.legenda.slice(0, 48),
    legenda: foto.legenda,
    autor: foto.autor,
    licenca: foto.licenca,
    licencaUrl: foto.licencaUrl,
    origemUrl: foto.origem,
    largura: foto.largura,
    altura: foto.altura,
    objectPosition: foto.objectPosition,
    atrativoId: atr?.id,
  };
}

function coletarPaineisDaVista(vista: VistaXR, atrativo: Atrativo): PainelGaleria3D[] {
  const vistos = new Set<string>();
  const saida: PainelGaleria3D[] = [];

  const adicionar = (foto: FotoRegistro | undefined) => {
    if (!foto || vistos.has(foto.id) || saida.length >= 6) return;
    vistos.add(foto.id);
    saida.push(fotoParaPainel(foto));
  };

  for (const id of vista.fotosGaleriaIds || []) adicionar(FOTOS_POR_ID.get(id));
  for (const f of todasFotosDoAtrativo(atrativo)) adicionar(f);

  const idsCidade = new Set(
    ATRATIVOS.filter((x) => !x.modoLeitura && x.cidade === atrativo.cidade).map((x) => x.id),
  );
  for (const f of FOTOS) {
    if (idsCidade.has(f.espaco)) adicionar(f);
  }

  if (saida.length < 4) {
    const idsEixo = new Set(
      ATRATIVOS.filter((x) => !x.modoLeitura && x.regiao === atrativo.regiao).map((x) => x.id),
    );
    for (const f of FOTOS) {
      if (idsEixo.has(f.espaco)) adicionar(f);
    }
  }

  return saida;
}

export function obterPilotosXR(): Array<{ atrativoId: string; rotulo: string; formato: FormatoXR }> {
  return CATALOGO.pontos
    .filter((p) => p.destaquePiloto)
    .map((p) => {
      const atr = ATRATIVOS_POR_ID.get(p.atrativoId);
      const formato = p.vistas[0]?.formato || 'galeria-3d';
      return {
        atrativoId: p.atrativoId,
        rotulo: p.tituloCurto || atr?.nomeCurto || p.atrativoId,
        formato,
      };
    });
}

let menuEstadualCache: GruposMenuEstadualXR | null = null;

/**
 * Monta o índice estadual completo dentro do visualizador XR (sem valores duplicados):
 * - Esferas 360° Reais
 * - Panoramas Curvos 3D (180°–260°)
 * - Mirantes 3D das demais cidades visitáveis do Paraná (31 cidades visitáveis; Peabiru permanece em modo leitura ético)
 */
export function obterMenuEstadualXR(): GruposMenuEstadualXR {
  if (menuEstadualCache) return menuEstadualCache;

  const esferas360: ItemMenuXR[] = [];
  const panoramasCurvos: ItemMenuXR[] = [];
  const idsJaListados = new Set<string>();
  const cidadesJaListadas = new Set<string>();

  for (const p of CATALOGO.pontos) {
    const atr = ATRATIVOS_POR_ID.get(p.atrativoId);
    if (!atr || atr.modoLeitura) continue;
    const fmt = p.vistas[0]?.formato || 'galeria-3d';
    const item: ItemMenuXR = {
      atrativoId: atr.id,
      rotulo: `${atr.cidade} — ${atr.nomeCurto}`,
      cidade: atr.cidade,
      formato: fmt,
    };
    if (fmt === 'equirectangular') {
      esferas360.push(item);
      idsJaListados.add(atr.id);
      cidadesJaListadas.add(atr.cidade);
    } else if (fmt === 'cilindrico') {
      panoramasCurvos.push(item);
      idsJaListados.add(atr.id);
      cidadesJaListadas.add(atr.cidade);
    }
  }

  // Inclui âncoras curadas em galeria-3d (ex.: Jardim Botânico, Vila Velha, Museu Londrina, Campo Mourão)
  // + 1 atrativo-âncora de cada cidade visitável ainda não listada nos grupos 360°/Curvo (0 valores duplicados!)
  const mirantesPorId = new Map<string, Atrativo>();
  const cidadesCobertasMirante = new Set<string>();

  for (const p of CATALOGO.pontos) {
    const atr = ATRATIVOS_POR_ID.get(p.atrativoId);
    if (!atr || atr.modoLeitura || idsJaListados.has(atr.id)) continue;
    mirantesPorId.set(atr.id, atr);
    cidadesCobertasMirante.add(atr.cidade);
  }

  const porCidadeRestante = new Map<string, Atrativo>();
  for (const a of ATRATIVOS) {
    if (a.modoLeitura || idsJaListados.has(a.id)) continue;
    if (cidadesJaListadas.has(a.cidade) || cidadesCobertasMirante.has(a.cidade)) continue;
    const atual = porCidadeRestante.get(a.cidade);
    const score = (x: Atrativo) => (x.destaque ? 20 : 0) + (x.fotoPrincipal ? 10 : 0);
    if (!atual || score(a) > score(atual)) {
      porCidadeRestante.set(a.cidade, a);
    }
  }
  for (const a of porCidadeRestante.values()) {
    mirantesPorId.set(a.id, a);
  }

  const cidadesMirante3D: ItemMenuXR[] = [...mirantesPorId.values()]
    .sort((a, b) => a.cidade.localeCompare(b.cidade, 'pt-BR') || a.nomeCurto.localeCompare(b.nomeCurto, 'pt-BR'))
    .map((a) => ({
      atrativoId: a.id,
      rotulo: `${a.cidade} — ${a.nomeCurto}`,
      cidade: a.cidade,
      formato: 'galeria-3d',
    }));

  panoramasCurvos.sort((a, b) => a.cidade.localeCompare(b.cidade, 'pt-BR'));

  menuEstadualCache = { esferas360, panoramasCurvos, cidadesMirante3D };
  return menuEstadualCache;
}

export function resolverPontoXR(atrativo: Atrativo): PontoXR {
  const cadastrado = PONTOS_POR_ATRATIVO.get(atrativo.id);
  if (cadastrado) {
    return {
      ...cadastrado,
      vistas: cadastrado.vistas.map((v) => ({
        ...v,
        paineisGaleria: coletarPaineisDaVista(v, atrativo),
      })),
    };
  }

  const paisagem = inferirPaisagemSonora(atrativo);
  const paleta = inferirPaletaCeu(atrativo.regiao, paisagem);
  const regiao = REGIOES_POR_ID.get(atrativo.regiao);

  const vistaBase: VistaXR = {
    id: `mirante-3d-${atrativo.id}`,
    titulo: `Câmara Panorâmica 3D · ${atrativo.nomeCurto}`,
    subtitulo: `${atrativo.cidade} · ${regiao?.nomeCurto || 'Paraná'} · Galeria imersiva com acervo livre do portal`,
    provedor: 'galeria-3d',
    formato: 'galeria-3d',
    yawInicial: 0,
    pitchInicial: 2,
    fovInicial: 72,
    paisagemSonora: paisagem,
    paletaCeu: paleta,
    hotspots: [],
  };

  const paineis = coletarPaineisDaVista(vistaBase, atrativo);
  const passo = paineis.length > 0 ? 360 / paineis.length : 60;
  const hotspots: HotspotXR[] = paineis.map((p, idx) => ({
    id: `hs-${atrativo.id}-${idx}`,
    titulo: p.titulo,
    texto: `${p.legenda} (Foto: ${p.autor} · ${p.licenca})`,
    yaw: normalizarAngulo180(idx * passo),
    pitch: -16,
    direcaoCardeal: `Painel ${idx + 1} de ${paineis.length}`,
  }));

  hotspots.push({
    id: `hs-salto-foz-${atrativo.id}`,
    titulo: 'Explorar Cataratas do Iguaçu em 360° real',
    texto: 'Salte direto para a fotografia esférica equiretangular 360° das Cataratas do Iguaçu (Wikimedia Commons, CC BY-SA 4.0).',
    yaw: normalizarAngulo180(180 + passo * 0.5),
    pitch: 14,
    direcaoCardeal: 'Piloto 360° · Foz do Iguaçu',
    destinoAtrativoId: 'foz-cataratas-iguacu',
  });

  vistaBase.paineisGaleria = paineis;
  vistaBase.hotspots = hotspots;

  return {
    atrativoId: atrativo.id,
    tituloCurto: `${atrativo.nomeCurto} · Mirante 3D`,
    vistas: [vistaBase],
  };
}
