import { Cliente } from '../clientes/Cliente';
import { Veiculo } from '../veiculos/Veiculo';
import { RegraDeReserva } from './RegraDeReserva';

export class CnhCompativel implements RegraDeReserva {
  verificar(cliente: Cliente, veiculo: Veiculo): string | null {
    if (!cliente.habilitadoPara(veiculo.cnhExigida())) {
      return `${veiculo.categoria()} exige CNH ${veiculo.cnhExigida()}, e a de ${cliente.nome} é ${cliente.categoriaCnh}`;
    }
    return null;
  }
}
