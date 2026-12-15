// Helpers de leitura e exibição da acessibilidade dos lugares (Frente 04, passo 8).
import type { AcessibilidadeLocal, AtrativoDetalhe } from '../types';

export function temInfoAcessibilidadeComFonte(d: Pick<AtrativoDetalhe, 'acessibilidade' | 'acessibilidadeFonte'> | undefined): boolean {
  if (!d) return false;
  if (d.acessibilidade && typeof d.acessibilidade === 'object') {
    return Boolean(d.acessibilidade.fonte && d.acessibilidade.fonte.trim().length > 0);
  }
  return Boolean(d.acessibilidadeFonte && d.acessibilidade);
}

export function formatarAcessibilidadeTexto(d: Pick<AtrativoDetalhe, 'acessibilidade' | 'acessibilidadeFonte'> | undefined): {
  temFonte: boolean;
  partes: string[];
  fonte: string;
  data: string;
} {
  if (!d || !d.acessibilidade) {
    return {
      temFonte: false,
      partes: ['Confirmar condições de acesso antes de ir.'],
      fonte: '',
      data: '',
    };
  }
  if (typeof d.acessibilidade === 'object') {
    const a: AcessibilidadeLocal = d.acessibilidade;
    const partes: string[] = [];
    if (a.rampa) partes.push(`Rampa/elevador: ${a.rampa}`);
    if (a.banheiro) partes.push(`Banheiro adaptado: ${a.banheiro}`);
    if (a.piso) partes.push(`Piso/circulação: ${a.piso}`);
    if (a.estacionamento) partes.push(`Estacionamento: ${a.estacionamento}`);
    if (a.observacao) partes.push(a.observacao);
    if (partes.length === 0) partes.push('Confirmar condições de acesso antes de ir.');
    return {
      temFonte: Boolean(a.fonte && a.fonte.trim().length > 0),
      partes,
      fonte: a.fonte || d.acessibilidadeFonte || '',
      data: a.data || '',
    };
  }
  const limpo = d.acessibilidade.trim();
  return {
    temFonte: Boolean(d.acessibilidadeFonte),
    partes: [limpo || 'Confirmar condições de acesso antes de ir.'],
    fonte: d.acessibilidadeFonte || '',
    data: '',
  };
}
