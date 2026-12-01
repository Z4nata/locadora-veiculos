import { ValorInvalidoError } from '../erros/ErroDeDominio';
import { CarroEconomico } from './CarroEconomico';
import { CarroExecutivo } from './CarroExecutivo';
import { Motocicleta } from './Motocicleta';
import { Suv } from './Suv';
import { Veiculo, VeiculoDados } from './Veiculo';

const classePorCategoria = {
  'Econômico': CarroEconomico,
  'SUV': Suv,
  'Executivo': CarroExecutivo,
  'Moto': Motocicleta,
};

export function criarVeiculo(dados: VeiculoDados): Veiculo {
  const Classe = classePorCategoria[dados.categoria as keyof typeof classePorCategoria];
  if (Classe === undefined) {
    throw new ValorInvalidoError(`Categoria desconhecida: ${dados.categoria}`);
  }
  return new Classe(
    dados.placa,
    dados.modelo,
    dados.ano,
    dados.quilometragem,
    dados.kmUltimaRevisao,
    dados.emManutencao,
  );
}
