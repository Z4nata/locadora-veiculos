import { Cliente } from '../clientes/Cliente';
import { Periodo } from '../locacoes/Periodo';
import { Veiculo } from '../veiculos/Veiculo';
import { RegraDeReserva } from './RegraDeReserva';

export class DuracaoMaxima implements RegraDeReserva {
  private _maximoDeDiarias: number;

  constructor(maximoDeDiarias: number = 30) {
    this._maximoDeDiarias = maximoDeDiarias;
  }

  verificar(_cliente: Cliente, _veiculo: Veiculo, periodo: Periodo): string | null {
    if (periodo.diarias() > this._maximoDeDiarias) {
      return `A locação pode ter no máximo ${this._maximoDeDiarias} diárias (pedido: ${periodo.diarias()})`;
    }
    return null;
  }
}
