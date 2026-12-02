import { Cliente } from '../clientes/Cliente';
import { RegraDeReserva } from './RegraDeReserva';

export class ClienteSemBloqueio implements RegraDeReserva {
  verificar(cliente: Cliente): string | null {
    if (cliente.estaBloqueado()) {
      return `${cliente.nome} está bloqueado: ${cliente.motivoBloqueio}`;
    }
    return null;
  }
}
