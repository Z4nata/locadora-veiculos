import { ValorInvalidoError } from '../erros/ErroDeDominio';
import { Periodo } from '../locacoes/Periodo';

export type Campos = Record<string, unknown>;

export function texto(campos: Campos, nome: string): string {
  const valor = campos[nome];
  if (typeof valor !== 'string' || valor.trim() === '') {
    throw new ValorInvalidoError(`Informe o campo "${nome}"`);
  }
  return valor;
}

export function numero(campos: Campos, nome: string): number {
  const valor = typeof campos[nome] === 'string' ? Number(campos[nome]) : campos[nome];
  if (typeof valor !== 'number' || !Number.isFinite(valor)) {
    throw new ValorInvalidoError(`O campo "${nome}" precisa ser um número`);
  }
  return valor;
}

export function dataHora(campos: Campos, nome: string): Date {
  const data = new Date(texto(campos, nome));
  if (isNaN(data.getTime())) {
    throw new ValorInvalidoError(`O campo "${nome}" não é uma data válida`);
  }
  return data;
}

export function periodo(campos: Campos): Periodo {
  return new Periodo(dataHora(campos, 'inicio'), dataHora(campos, 'fim'));
}
