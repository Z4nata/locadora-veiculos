import { describe, expect, it } from 'vitest';
import { TransicaoInvalidaError, ValorInvalidoError } from '../../src/erros/ErroDeDominio';
import { CarroEconomico } from '../../src/veiculos/CarroEconomico';
import { criarVeiculo } from '../../src/veiculos/criarVeiculo';
import { Motocicleta } from '../../src/veiculos/Motocicleta';
import { Suv } from '../../src/veiculos/Suv';
import { Veiculo } from '../../src/veiculos/Veiculo';
import { economico, executivo, moto, suv } from '../ajudantes';

describe('Categorias de veículo (polimorfismo)', () => {
  it('cada categoria responde as próprias regras', () => {
    const tabela = [economico(), suv(), executivo(), moto()].map((v) => [
      v.categoria(),
      v.tarifaDiaria(),
      v.franquiaKmPorDia(),
      v.tarifaKmExcedente(),
      v.cnhExigida(),
      v.idadeMinima(),
      v.intervaloDeRevisaoKm(),
    ]);
    expect(tabela).toEqual([
      ['Econômico', 120, 200, 0.8, 'B', 21, 10000],
      ['SUV', 220, 250, 1.2, 'B', 25, 10000],
      ['Executivo', 280, null, 0, 'B', 25, 10000],
      ['Moto', 90, 150, 0.5, 'A', 21, 5000],
    ]);
  });

  it('uma lista de Veiculo calcula a diária de cada um pelo mesmo método', () => {
    const frota: Veiculo[] = [economico(), suv(), executivo(), moto()];
    const totalDeUmDiaDeCada = frota.reduce((soma, v) => soma + v.tarifaDiaria(), 0);
    expect(totalDeUmDiaDeCada).toBe(710);
  });
});

describe('Veiculo', () => {
  it('normaliza a placa', () => {
    expect(new CarroEconomico(' abc1d23 ', 'Mobi', 2024, 0).placa).toBe('ABC1D23');
  });

  it('recusa dados inválidos no construtor', () => {
    expect(() => new CarroEconomico('', 'Mobi', 2024, 0)).toThrow(ValorInvalidoError);
    expect(() => new CarroEconomico('ABC1D23', '  ', 2024, 0)).toThrow(ValorInvalidoError);
    expect(() => new CarroEconomico('ABC1D23', 'Mobi', 2024.5, 0)).toThrow(ValorInvalidoError);
    expect(() => new CarroEconomico('ABC1D23', 'Mobi', 2024, -1)).toThrow(ValorInvalidoError);
    expect(() => new CarroEconomico('ABC1D23', 'Mobi', 2024, 100, 200)).toThrow(ValorInvalidoError);
  });

  it('a quilometragem só aumenta', () => {
    const carro = economico(5000);
    carro.registrarQuilometragem(5200);
    expect(carro.quilometragem).toBe(5200);
    expect(() => carro.registrarQuilometragem(5100)).toThrow(ValorInvalidoError);
    expect(carro.quilometragem).toBe(5200);
  });

  it('precisa de revisão exatamente no limite, e não 1 km antes', () => {
    const carro = new CarroEconomico('ABC1D23', 'Mobi', 2024, 9999, 0);
    expect(carro.precisaDeRevisao()).toBe(false);
    carro.registrarQuilometragem(10000);
    expect(carro.precisaDeRevisao()).toBe(true);
  });

  it('a moto revisa com 5.000 km e o carro não', () => {
    const m = new Motocicleta('MOT4D44', 'CG', 2024, 5000, 0);
    const s = new Suv('SUV2B22', 'Compass', 2023, 5000, 0);
    expect(m.precisaDeRevisao()).toBe(true);
    expect(s.precisaDeRevisao()).toBe(false);
  });

  it('manutenção tira o veículo da frota e a conclusão marca a revisão', () => {
    const carro = new CarroEconomico('ABC1D23', 'Mobi', 2024, 12000, 0);
    carro.enviarParaManutencao();
    expect(carro.estaDisponivel()).toBe(false);
    expect(() => carro.enviarParaManutencao()).toThrow(TransicaoInvalidaError);

    carro.concluirManutencao();
    expect(carro.estaDisponivel()).toBe(true);
    expect(carro.kmUltimaRevisao).toBe(12000);
    expect(carro.precisaDeRevisao()).toBe(false);
    expect(() => carro.concluirManutencao()).toThrow(TransicaoInvalidaError);
  });

  it('volta do JSON como a subclasse certa e com o mesmo estado', () => {
    const original = new Motocicleta('MOT4D44', 'CG', 2024, 7000, 1000, true);
    const copia = criarVeiculo(original.paraJSON());
    expect(copia).toBeInstanceOf(Motocicleta);
    expect(copia.paraJSON()).toEqual(original.paraJSON());
    expect(copia.precisaDeRevisao()).toBe(true);
  });

  it('categoria desconhecida no JSON dá erro', () => {
    const dados = { ...economico().paraJSON(), categoria: 'Caminhão' };
    expect(() => criarVeiculo(dados)).toThrow(ValorInvalidoError);
  });
});
