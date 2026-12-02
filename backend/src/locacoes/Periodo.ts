import { ValorInvalidoError } from '../erros/ErroDeDominio';

const MS_POR_HORA = 60 * 60 * 1000;
const TOLERANCIA_HORAS = 1;

export class Periodo {
  private _inicio: Date;
  private _fim: Date;

  constructor(inicio: Date, fim: Date) {
    if (isNaN(inicio.getTime()) || isNaN(fim.getTime())) {
      throw new ValorInvalidoError('Data inválida no período');
    }
    if (fim.getTime() <= inicio.getTime()) {
      throw new ValorInvalidoError('O fim do período precisa ser depois do início');
    }
    this._inicio = new Date(inicio);
    this._fim = new Date(fim);
  }

  get inicio(): Date {
    return new Date(this._inicio);
  }
  get fim(): Date {
    return new Date(this._fim);
  }

  horas(): number {
    return (this._fim.getTime() - this._inicio.getTime()) / MS_POR_HORA;
  }

  diarias(): number {
    return Math.max(1, Math.ceil((this.horas() - TOLERANCIA_HORAS) / 24));
  }

  sobrepoe(outro: Periodo): boolean {
    return this._inicio < outro._fim && outro._inicio < this._fim;
  }

  descricao(): string {
    return `${formatarData(this._inicio)} até ${formatarData(this._fim)}`;
  }
}

export function formatarData(data: Date): string {
  return data.toLocaleString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}
