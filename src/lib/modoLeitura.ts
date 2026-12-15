// Predicado único para registros em modo leitura / acesso restrito (Regra 7).
// Compartilhado entre frontend TypeScript e geradores estáticos em scripts/.

export interface AtrativoMinimoLeitura {
  modoLeitura?: boolean;
  acesso?: string;
}

export function ehModoLeitura(atrativo: AtrativoMinimoLeitura | null | undefined): boolean {
  if (!atrativo) return false;
  return Boolean(atrativo.modoLeitura) || /restrito/i.test(String(atrativo.acesso || ''));
}
