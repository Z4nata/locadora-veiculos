import { Cliente } from '../clientes/Cliente';
import { Periodo } from '../locacoes/Periodo';
import { Veiculo } from '../veiculos/Veiculo';
import { RegraDeReserva } from './RegraDeReserva';

export class CnhValidaAteDevolucao implements RegraDeReserva {
  verificar(cliente: Cliente, _veiculo: Veiculo, periodo: Periodo): string | null {
    if (!cliente.cnhValidaEm(periodo.fim)) {
      return `A CNH de ${cliente.nome} vence antes da devolução`;
    }
    return null;
  }
}
