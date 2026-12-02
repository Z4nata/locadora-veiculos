import { Cliente } from '../clientes/Cliente';
import { Periodo } from '../locacoes/Periodo';
import { Veiculo } from '../veiculos/Veiculo';
import { RegraDeReserva } from './RegraDeReserva';

export class IdadeMinima implements RegraDeReserva {
  verificar(cliente: Cliente, veiculo: Veiculo, periodo: Periodo): string | null {
    const idade = cliente.idadeEm(periodo.inicio);
    if (idade < veiculo.idadeMinima()) {
      return `${veiculo.categoria()} exige ${veiculo.idadeMinima()} anos, e ${cliente.nome} terá ${idade}`;
    }
    return null;
  }
}
