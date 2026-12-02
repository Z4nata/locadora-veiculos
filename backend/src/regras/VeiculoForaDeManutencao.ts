import { Cliente } from '../clientes/Cliente';
import { Veiculo } from '../veiculos/Veiculo';
import { RegraDeReserva } from './RegraDeReserva';

export class VeiculoForaDeManutencao implements RegraDeReserva {
  verificar(_cliente: Cliente, veiculo: Veiculo): string | null {
    if (!veiculo.estaDisponivel()) {
      return `${veiculo.descricao()} está em manutenção`;
    }
    return null;
  }
}
