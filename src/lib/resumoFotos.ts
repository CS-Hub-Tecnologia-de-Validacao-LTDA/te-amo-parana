// Resumo dinâmico do acervo fotográfico por origem e licença (P17.10).
// Garante um único total de fotografias em /sobre/, modais e metadados, sempre contado do cadastro.

export interface FotoResumoEntrada {
  origem?: string;
  acervo?: string;
  licenca?: string;
  cessao?: { quem: string; data: string; como: string };
}

/** Rótulo de licença das fotos cedidas por escrito ao atlas (fora do Wikimedia Commons). */
export const LICENCA_CEDIDA = 'Cedida ao Te Amo Paraná';

export function ehFotoCedida(f: FotoResumoEntrada): boolean {
  return String(f?.licenca || '').trim() === LICENCA_CEDIDA;
}

/** Conta separadamente as fotos de licença aberta e as cedidas por escrito. */
export function contarFotosPorTipo(fotos: Iterable<FotoResumoEntrada>): { total: number; abertas: number; cedidas: number } {
  const lista = Array.from(fotos);
  const cedidas = lista.filter(ehFotoCedida).length;
  return { total: lista.length, abertas: lista.length - cedidas, cedidas };
}

/** Frase curta para textos do site: "171 fotografias sob licença aberta e 3 cedidas por quem as produziu". */
export function textoFotosPorTipo(fotos: Iterable<FotoResumoEntrada>): string {
  const { abertas, cedidas } = contarFotosPorTipo(fotos);
  const base = `${abertas.toLocaleString('pt-BR')} fotografias sob licença aberta`;
  return cedidas > 0 ? `${base} e ${cedidas.toLocaleString('pt-BR')} cedidas por quem as produziu` : base;
}

export interface GrupoLicencaFoto {
  licenca: string;
  qtd: number;
}

export interface GrupoOrigemFoto {
  origem: string;
  total: number;
  licencas: GrupoLicencaFoto[];
}

export interface ResumoFotos {
  total: number;
  commons: number;
  outras: number;
  grupos: GrupoOrigemFoto[];
}

function classificarOrigemFoto(f: FotoResumoEntrada): string {
  if (ehFotoCedida(f)) return String(f?.acervo || '').trim() || 'Foto cedida';
  const url = String(f?.origem || '').trim();
  if (/wikimedia\.org/i.test(url)) return 'Wikimedia Commons';
  if (url) {
    try {
      const host = new URL(url).hostname.replace(/^www\./i, '');
      if (host) return host;
    } catch {
      // ignora URL malformada e cai no fallback de acervo
    }
  }
  const acervo = String(f?.acervo || '').trim();
  return acervo || 'Outra origem';
}

export function resumirFotosPorOrigem(fotos: Iterable<FotoResumoEntrada>): ResumoFotos {
  const lista = Array.from(fotos);
  const porOrigem = new Map<string, Map<string, number>>();
  let commons = 0;

  for (const f of lista) {
    const origem = classificarOrigemFoto(f);
    if (origem === 'Wikimedia Commons') commons++;
    const licenca = String(f?.licenca || 'Licença não informada').trim();
    if (!porOrigem.has(origem)) porOrigem.set(origem, new Map());
    const mapaLic = porOrigem.get(origem)!;
    mapaLic.set(licenca, (mapaLic.get(licenca) || 0) + 1);
  }

  const grupos: GrupoOrigemFoto[] = [...porOrigem.entries()]
    .map(([origem, mapaLic]) => {
      const licencas = [...mapaLic.entries()]
        .map(([licenca, qtd]) => ({ licenca, qtd }))
        .sort((a, b) => b.qtd - a.qtd || a.licenca.localeCompare(b.licenca, 'pt-BR'));
      const total = licencas.reduce((s, x) => s + x.qtd, 0);
      return { origem, total, licencas };
    })
    .sort((a, b) => {
      if (a.origem === 'Wikimedia Commons') return -1;
      if (b.origem === 'Wikimedia Commons') return 1;
      return b.total - a.total || a.origem.localeCompare(b.origem, 'pt-BR');
    });

  return {
    total: lista.length,
    commons,
    outras: lista.length - commons,
    grupos,
  };
}

function formatarListaLicencas(licencas: GrupoLicencaFoto[]): string {
  return licencas.map((l) => `${l.licenca}: ${l.qtd}`).join('; ');
}

export function formatarFonteFotos(fotos: Iterable<FotoResumoEntrada>): {
  titulo: string;
  descricao: string;
  resumo: ResumoFotos;
} {
  const resumo = resumirFotosPorOrigem(fotos);
  const grupoCommons = resumo.grupos.find((g) => g.origem === 'Wikimedia Commons');
  const outrosGrupos = resumo.grupos.filter((g) => g.origem !== 'Wikimedia Commons');

  const parteCommons = grupoCommons
    ? `${grupoCommons.total} do Wikimedia Commons (${formatarListaLicencas(grupoCommons.licencas)})`
    : '0 do Wikimedia Commons';

  const parteOutras =
    outrosGrupos.length > 0
      ? `${resumo.outras} de outra origem (${outrosGrupos
          .map((g) => `${g.origem}: ${g.total} — ${formatarListaLicencas(g.licencas)}`)
          .join(' | ')})`
      : '0 de outra origem';

  return {
    titulo: `Acervo Fotográfico (${resumo.total} fotografias WebP)`,
    descricao: `Total no cadastro: ${resumo.total} fotografias — ${parteCommons} e ${parteOutras}. Cada imagem do Commons traz autor, licença, data padronizada e link direto à página original (padrão TASL); cada foto cedida traz o autor e o registro da cessão nesta página. A conferência das legendas e das licenças é contínua: em 12/12/2026 uma foto saiu do acervo por trazer aviso de direitos reservados na imagem e uma legenda foi corrigida. Viu algo errado? Use o link 'Sugerir correção' por e-mail em qualquer ficha ou página de cidade.`,
    resumo,
  };
}
