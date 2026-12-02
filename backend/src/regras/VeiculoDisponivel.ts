import { Cliente } from '../clientes/Cliente';
import { Periodo } from '../locacoes/Periodo';
import { Veiculo } from '../veiculos/Veiculo';
import { RegraDeReserva } from './RegraDeReserva';

export class VeiculoDisponivel implements RegraDeReserva {
  static livre(periodo: Periodo, ocupados: Periodo[]): boolean {
    return ocupados.every((ocupado) => !ocupado.sobrepoe(periodo));
  }

  verificar(_cliente: Cliente, veiculo: Veiculo, periodo: Periodo, ocupados: Periodo[]): string | null {
    if (!VeiculoDisponivel.livre(periodo, ocupados)) {
      return `${veiculo.descricao()} já está reservado nesse período`;
    }
    return null;
  }
}
