import { Cliente } from '../clientes/Cliente';
import { Periodo } from '../locacoes/Periodo';
import { Veiculo } from '../veiculos/Veiculo';

export interface RegraDeReserva {
  verificar(cliente: Cliente, veiculo: Veiculo, periodo: Periodo, ocupados: Periodo[]): string | null;
}
