// Helper de data real de conferência das fichas (Frente 10, passo 10 — Regra 1).
// Nunca inventa data: se não houver conferidoEm válido (AAAA-MM-DD), informa claramente.

export interface RegistroConferido {
  conferidoEm?: string;
  conferidoRef?: string;
}

export function formatarDataBr(iso?: string): string {
  if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return '';
  const [ano, mes, dia] = iso.split('-');
  return `${dia}/${mes}/${ano}`;
}

export function textoConferidoEm(d?: RegistroConferido | null): string {
  const dataBr = formatarDataBr(d?.conferidoEm);
  if (!dataBr) return 'Data de conferência não registrada';
  return d?.conferidoRef ? `Conferido em ${dataBr} (${d.conferidoRef})` : `Conferido em ${dataBr}`;
}
