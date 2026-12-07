import { beforeEach, describe, expect, it } from 'vitest';
import { NaoEncontradoError, RegraVioladaError } from '../src/erros/ErroDeDominio';
import { Locadora } from '../src/Locadora';
import { CarroEconomico } from '../src/veiculos/CarroEconomico';
import { cliente, data, economico, horasDepois, periodo, suv } from './ajudantes';

const ANA = '529.982.247-25';
const BRUNO = '111.444.777-35';
const tresDias = periodo('2026-12-10T10:00', '2026-12-13T10:00');

let locadora: Locadora;

beforeEach(() => {
  locadora = new Locadora();
  locadora.cadastrarVeiculo(economico());
  locadora.cadastrarVeiculo(suv());
  locadora.cadastrarCliente(cliente({ cpf: ANA }));
  locadora.cadastrarCliente(cliente({ nome: 'Bruno Lima', cpf: BRUNO, nascimento: '2004-12-11', cnh: 'B' }));
});

describe('Locadora: cadastros', () => {
  it('não aceita placa nem CPF repetidos', () => {
    expect(() => locadora.cadastrarVeiculo(economico())).toThrow(RegraVioladaError);
    expect(() => locadora.cadastrarCliente(cliente({ cpf: ANA }))).toThrow(RegraVioladaError);
  });

  it('busca por placa e CPF em qualquer formato', () => {
    expect(locadora.buscarVeiculo('eco1a11').modelo).toBe('Fiat Mobi');
    expect(locadora.buscarCliente('52998224725').nome).toBe('Ana Souza');
    expect(() => locadora.buscarVeiculo('XXX0000')).toThrow(NaoEncontradoError);
    expect(() => locadora.buscarLocacao(99)).toThrow(NaoEncontradoError);
  });

  it('as listas de fora são cópias', () => {
    locadora.veiculos.pop();
    expect(locadora.veiculos).toHaveLength(2);
  });
});

describe('Locadora: reservas', () => {
  it('reserva e numera as locações', () => {
    expect(locadora.reservar(ANA, 'ECO1A11', tresDias).id).toBe(1);
    expect(locadora.reservar(ANA, 'SUV2B22', tresDias).id).toBe(2);
  });

  it('cota o preço e lista os problemas sem reservar', () => {
    const oitoDias = periodo('2026-12-01T10:00', '2026-12-09T10:00');
    expect(locadora.cotar(ANA, 'ECO1A11', oitoDias)).toEqual({
      diarias: 8,
      valorDasDiarias: 960,
      desconto: 96,
      valorPrevisto: 864,
      problemas: [],
    });
    expect(locadora.cotar(BRUNO, 'SUV2B22', tresDias).problemas).toHaveLength(1);
    expect(locadora.locacoes).toHaveLength(0);
  });

  it('não reserva o mesmo veículo em períodos que se cruzam', () => {
    locadora.reservar(ANA, 'ECO1A11', tresDias);
    expect(() => locadora.reservar(BRUNO, 'ECO1A11', periodo('2026-12-12T10:00', '2026-12-14T10:00'))).toThrow(
      'já está reservado',
    );
  });

  it('junta todas as violações numa só mensagem', () => {
    const carla = cliente({ nome: 'Carla', cpf: '987.654.321-00', cnh: 'A', validadeCnh: '2026-12-12' });
    locadora.cadastrarCliente(carla);
    const problemas = locadora.verificarReserva(carla.cpf, 'SUV2B22', tresDias);
    expect(problemas).toHaveLength(2);
    expect(() => locadora.reservar(carla.cpf, 'SUV2B22', tresDias)).toThrow(RegraVioladaError);
  });

  it('uma locação cancelada libera o período', () => {
    const primeira = locadora.reservar(ANA, 'ECO1A11', tresDias);
    locadora.cancelar(primeira.id, data('2026-12-01T10:00'));
    expect(locadora.reservar(BRUNO, 'ECO1A11', tresDias).id).toBe(2);
  });

  it('uma locação finalizada também libera o período', () => {
    const l = locadora.reservar(ANA, 'ECO1A11', tresDias);
    locadora.retirar(l.id, tresDias.inicio, 8);
    locadora.devolver(l.id, tresDias.fim, 1100, 8);
    expect(locadora.periodosOcupados('ECO1A11')).toEqual([]);
  });
});

describe('Locadora: frota disponível', () => {
  it('tira da lista o veículo ocupado no período', () => {
    locadora.reservar(ANA, 'ECO1A11', tresDias);
    expect(locadora.veiculosDisponiveis(tresDias).map((v) => v.placa)).toEqual(['SUV2B22']);
  });

  it('a devolução que passa da revisão tira o veículo da frota até a manutenção acabar', () => {
    locadora.cadastrarVeiculo(new CarroEconomico('REV9Z99', 'Mobi', 2024, 9800, 0));
    const l = locadora.reservar(ANA, 'REV9Z99', tresDias);
    locadora.retirar(l.id, tresDias.inicio, 8);
    locadora.devolver(l.id, horasDepois(tresDias.fim, 0), 10100, 8);

    const depois = periodo('2026-12-20T10:00', '2026-12-21T10:00');
    expect(locadora.veiculosDisponiveis(depois).map((v) => v.placa)).not.toContain('REV9Z99');
    expect(() => locadora.reservar(ANA, 'REV9Z99', depois)).toThrow('manutenção');

    locadora.concluirManutencao('REV9Z99');
    expect(locadora.veiculosDisponiveis(depois).map((v) => v.placa)).toContain('REV9Z99');
  });
});

describe('Locadora: JSON', () => {
  it('volta igual depois de ir para JSON e voltar', () => {
    const l = locadora.reservar(ANA, 'ECO1A11', tresDias);
    locadora.retirar(l.id, tresDias.inicio, 8);
    locadora.devolver(l.id, horasDepois(tresDias.fim, 3), 1800, 6);
    locadora.buscarCliente(BRUNO).bloquear('Pendência');

    const texto = JSON.stringify(locadora.paraJSON());
    const copia = Locadora.deJSON(JSON.parse(texto));

    expect(copia.paraJSON()).toEqual(locadora.paraJSON());
    expect(copia.buscarLocacao(l.id).valorTotal()).toBe(locadora.buscarLocacao(l.id).valorTotal());
    expect(copia.reservar(ANA, 'SUV2B22', tresDias).id).toBe(2);
  });
});
