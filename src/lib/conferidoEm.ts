// Helper de data real de conferência e crédito institucional das fichas (Frente 10 passo 10 e Frente 03 passos 5-6).
// Nunca inventa data nem afirma parceria formal (Regras 1 e 12).

export const EMAIL_CONTATO_NCS = 'contato@ncs.org.br';

export interface ConfirmacaoInstitucional {
  quem: string;
  data: string;
  como?: string;
}

export interface RegistroConferido {
  conferidoEm?: string;
  conferidoRef?: string;
  confirmadoPor?: ConfirmacaoInstitucional;
}

export function formatarDataBr(iso?: string): string {
  if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return '';
  const [ano, mes, dia] = iso.split('-');
  return `${dia}/${mes}/${ano}`;
}

export function textoConferidoEm(d?: RegistroConferido | null): string {
  const dataBr = formatarDataBr(d?.conferidoEm);
  if (!dataBr) return 'Revisado por agente, sem data registrada';
  return d?.conferidoRef ? `Revisado por agente em ${dataBr} (${d.conferidoRef})` : `Revisado por agente em ${dataBr}`;
}

export function textoConfirmadoPor(d?: RegistroConferido | null): string {
  const conf = d?.confirmadoPor;
  if (!conf?.quem) return '';
  const dataBr = formatarDataBr(conf.data);
  return dataBr
    ? `Informação confirmada por ${conf.quem}, em ${dataBr}.`
    : `Informação confirmada por ${conf.quem}.`;
}

export function urlSugerirCorrecaoLugar(nome: string, id: string): string {
  const assunto = encodeURIComponent(`Sugerir correção: ${nome} (${id}) — Te Amo Paraná`);
  return `mailto:${EMAIL_CONTATO_NCS}?subject=${assunto}`;
}

export function urlSugerirCorrecaoCidade(nome: string): string {
  const assunto = encodeURIComponent(`Sugerir correção: ${nome} (PR) — Te Amo Paraná`);
  return `mailto:${EMAIL_CONTATO_NCS}?subject=${assunto}`;
}
