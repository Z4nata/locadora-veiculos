import { describe, expect, it } from 'vitest';
import { RegraVioladaError, TransicaoInvalidaError, ValorInvalidoError } from '../../src/erros/ErroDeDominio';
import { Locacao } from '../../src/locacoes/Locacao';
import { Periodo } from '../../src/locacoes/Periodo';
import { Veiculo } from '../../src/veiculos/Veiculo';
import { CarroEconomico } from '../../src/veiculos/CarroEconomico';
import { cliente, data, economico, executivo, horasDepois, periodo } from '../ajudantes';

const inicio = data('2026-12-10T10:00');
const fimPrevisto = data('2026-12-13T10:00');

function locacaoRetirada(veiculo: Veiculo = economico(10000), p: Periodo = new Periodo(inicio, fimPrevisto)): Locacao {
  const locacao = new Locacao(1, cliente(), veiculo, p);
  locacao.retirar(inicio, 8);
  return locacao;
}

function valorDe(locacao: Locacao, trecho: string): number | undefined {
  return locacao.cobrancasExtras.find((c) => c.descricao.startsWith(trecho))?.valor;
}

describe('Locacao: ciclo de vida', () => {
  it('Reservada → Em andamento → Finalizada', () => {
    const locacao = new Locacao(1, cliente(), economico(), new Periodo(inicio, fimPrevisto));
    expect(locacao.status).toBe('Reservada');
    locacao.retirar(inicio, 8);
    expect(locacao.status).toBe('Em andamento');
    locacao.devolver(fimPrevisto, 1100, 8);
    expect(locacao.status).toBe('Finalizada');
  });

  it('não deixa pular etapas', () => {
    const reservada = new Locacao(1, cliente(), economico(), new Periodo(inicio, fimPrevisto));
    expect(() => reservada.devolver(fimPrevisto, 1100, 8)).toThrow(TransicaoInvalidaError);

    const andando = locacaoRetirada();
    expect(() => andando.retirar(inicio, 8)).toThrow(TransicaoInvalidaError);
    expect(() => andando.cancelar(inicio)).toThrow(TransicaoInvalidaError);

    andando.devolver(fimPrevisto, 10100, 8);
    expect(() => andando.devolver(fimPrevisto, 10200, 8)).toThrow(TransicaoInvalidaError);
  });

  it('não retira veículo em manutenção', () => {
    const carro = economico();
    const locacao = new Locacao(1, cliente(), carro, new Periodo(inicio, fimPrevisto));
    carro.enviarParaManutencao();
    expect(() => locacao.retirar(inicio, 8)).toThrow(RegraVioladaError);
  });

  it('valida tanque e quilometragem', () => {
    const locacao = locacaoRetirada(economico(10000));
    expect(() => locacao.devolver(fimPrevisto, 9000, 8)).toThrow(ValorInvalidoError);
    expect(() => locacao.devolver(fimPrevisto, 10100, 9)).toThrow(ValorInvalidoError);
    expect(() => locacao.devolver(horasDepois(inicio, -1), 10100, 8)).toThrow(ValorInvalidoError);
  });
});

describe('Locacao: preço previsto', () => {
  it('econômico por 3 diárias custa R$ 360', () => {
    expect(new Locacao(1, cliente(), economico(), new Periodo(inicio, fimPrevisto)).valorPrevisto()).toBe(360);
  });

  it('a partir de 7 diárias tem 10% de desconto', () => {
    const oito = periodo('2026-12-01T10:00', '2026-12-09T10:00');
    const seis = periodo('2026-12-01T10:00', '2026-12-07T10:00');
    const comDesconto = new Locacao(1, cliente(), economico(), oito);
    expect(comDesconto.valorDasDiarias()).toBe(960);
    expect(comDesconto.desconto()).toBe(96);
    expect(comDesconto.valorPrevisto()).toBe(864);
    expect(new Locacao(2, cliente(), economico(), seis).desconto()).toBe(0);
  });
});

describe('Locacao: fechamento da devolução', () => {
  it('devolvido no horário, dentro da franquia e com o tanque cheio: só as diárias', () => {
    const locacao = locacaoRetirada();
    expect(locacao.devolver(fimPrevisto, 10600, 8)).toBe(360);
    expect(locacao.cobrancasExtras).toEqual([]);
  });

  it('até 1 h de atraso não tem multa', () => {
    const locacao = locacaoRetirada();
    locacao.devolver(horasDepois(fimPrevisto, 50 / 60), 10100, 8);
    expect(valorDe(locacao, 'Atraso')).toBeUndefined();
  });

  it('3 h de atraso cobram 1 diária extra com 20% a mais', () => {
    const locacao = locacaoRetirada();
    locacao.devolver(horasDepois(fimPrevisto, 3), 10100, 8);
    expect(valorDe(locacao, 'Atraso')).toBe(144);
  });

  it('km acima da franquia é cobrado pela tarifa da categoria', () => {
    const locacao = locacaoRetirada();
    locacao.devolver(fimPrevisto, 10700, 8);
    expect(valorDe(locacao, 'Km excedente')).toBe(80);
  });

  it('diárias de atraso também aumentam a franquia', () => {
    const locacao = locacaoRetirada();
    locacao.devolver(horasDepois(fimPrevisto, 3), 10800, 8);
    expect(valorDe(locacao, 'Km excedente')).toBeUndefined();
  });

  it('executivo tem km livre', () => {
    const locacao = locacaoRetirada(executivo(10000));
    locacao.devolver(fimPrevisto, 12000, 8);
    expect(valorDe(locacao, 'Km excedente')).toBeUndefined();
  });

  it('cobra R$ 30 por oitavo de tanque a menos', () => {
    const locacao = locacaoRetirada();
    locacao.devolver(fimPrevisto, 10100, 5);
    expect(valorDe(locacao, 'Combustível')).toBe(90);
  });

  it('tudo junto: 3 h de atraso, 1.000 km e 3/8 a menos dá R$ 754', () => {
    const locacao = locacaoRetirada(economico(9800));
    expect(locacao.devolver(horasDepois(fimPrevisto, 3), 10800, 5)).toBe(754);
  });

  it('devolver antes do previsto não dá reembolso', () => {
    const locacao = locacaoRetirada();
    expect(locacao.devolver(horasDepois(inicio, 5), 10050, 8)).toBe(360);
  });

  it('a devolução atualiza o veículo e manda para revisão quando precisa', () => {
    const carro = new CarroEconomico('ABC1D23', 'Mobi', 2024, 9800, 0);
    const locacao = locacaoRetirada(carro);
    locacao.devolver(fimPrevisto, 10100, 8);
    expect(carro.quilometragem).toBe(10100);
    expect(carro.emManutencao).toBe(true);
  });
});

describe('Locacao: prévia da devolução', () => {
  it('mostra as cobranças sem mudar nada', () => {
    const carro = economico(9800);
    const locacao = locacaoRetirada(carro);
    const previa = locacao.simularDevolucao(horasDepois(fimPrevisto, 3), 10800, 5);

    expect(previa.cobrancas.map((c) => c.valor)).toEqual([144, 160, 90]);
    expect(previa.total).toBe(754);
    expect(locacao.status).toBe('Em andamento');
    expect(locacao.cobrancasExtras).toEqual([]);
    expect(carro.quilometragem).toBe(9800);
  });

  it('valida os dados como a devolução de verdade', () => {
    const locacao = locacaoRetirada(economico(10000));
    expect(() => locacao.simularDevolucao(fimPrevisto, 9000, 8)).toThrow(ValorInvalidoError);
    const reservada = new Locacao(2, cliente(), economico(), new Periodo(inicio, fimPrevisto));
    expect(() => reservada.simularDevolucao(fimPrevisto, 1100, 8)).toThrow(TransicaoInvalidaError);
  });
});

describe('Locacao: cancelamento', () => {
  it('com 24 h ou mais de antecedência não tem multa', () => {
    const locacao = new Locacao(1, cliente(), economico(), new Periodo(inicio, fimPrevisto));
    expect(locacao.cancelar(horasDepois(inicio, -30))).toBe(0);
    expect(locacao.status).toBe('Cancelada');
  });

  it('com menos de 24 h a multa é uma diária', () => {
    const locacao = new Locacao(1, cliente(), economico(), new Periodo(inicio, fimPrevisto));
    expect(locacao.cancelar(horasDepois(inicio, -10))).toBe(120);
    expect(locacao.valorTotal()).toBe(120);
  });
});

describe('Locacao: JSON', () => {
  it('volta com o mesmo status e as mesmas cobranças', () => {
    const c = cliente();
    const carro = economico(9800);
    const locacao = new Locacao(7, c, carro, new Periodo(inicio, fimPrevisto));
    locacao.retirar(inicio, 8);
    locacao.devolver(horasDepois(fimPrevisto, 3), 10800, 5);

    const copia = Locacao.deJSON(locacao.paraJSON(), c, carro);
    expect(copia.paraJSON()).toEqual(locacao.paraJSON());
    expect(copia.valorTotal()).toBe(754);
  });
});
