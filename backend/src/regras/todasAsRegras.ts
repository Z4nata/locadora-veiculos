import { ClienteSemBloqueio } from './ClienteSemBloqueio';
import { CnhCompativel } from './CnhCompativel';
import { CnhValidaAteDevolucao } from './CnhValidaAteDevolucao';
import { DuracaoMaxima } from './DuracaoMaxima';
import { IdadeMinima } from './IdadeMinima';
import { RegraDeReserva } from './RegraDeReserva';
import { VeiculoDisponivel } from './VeiculoDisponivel';
import { VeiculoForaDeManutencao } from './VeiculoForaDeManutencao';

export function todasAsRegras(): RegraDeReserva[] {
  return [
    new ClienteSemBloqueio(),
    new IdadeMinima(),
    new CnhCompativel(),
    new CnhValidaAteDevolucao(),
    new VeiculoForaDeManutencao(),
    new DuracaoMaxima(30),
    new VeiculoDisponivel(),
  ];
}
