import { Cliente } from '../clientes/Cliente';
import { Locadora } from '../Locadora';
import { Periodo } from '../locacoes/Periodo';
import { CarroEconomico } from '../veiculos/CarroEconomico';
import { CarroExecutivo } from '../veiculos/CarroExecutivo';
import { Motocicleta } from '../veiculos/Motocicleta';
import { Suv } from '../veiculos/Suv';

export function criarDadosIniciais(agora: Date): Locadora {
  const em = (dias: number, hora: number): Date => {
    const data = new Date(agora);
    data.setDate(data.getDate() + dias);
    data.setHours(hora, 0, 0, 0);
    return data;
  };
  const de = (texto: string): Date => new Date(`${texto}T00:00`);

  const locadora = new Locadora();

  locadora.cadastrarVeiculo(new CarroEconomico('RIO2A26', 'Fiat Mobi', 2024, 17600, 10000));
  locadora.cadastrarVeiculo(new CarroEconomico('QPK7H31', 'Renault Kwid', 2023, 42100, 40000));
  locadora.cadastrarVeiculo(new CarroEconomico('LMB4C19', 'Hyundai HB20', 2025, 9200, 0));
  locadora.cadastrarVeiculo(new Suv('SUV9E77', 'Jeep Compass', 2024, 27300, 20000));
  locadora.cadastrarVeiculo(new Suv('TCR3F58', 'Volkswagen T-Cross', 2023, 51000, 50000));
  locadora.cadastrarVeiculo(new CarroExecutivo('EXC1D04', 'Toyota Corolla', 2025, 6400, 0));
  locadora.cadastrarVeiculo(new CarroExecutivo('CVC5G62', 'Honda Civic', 2024, 33800, 30000));
  locadora.cadastrarVeiculo(new Motocicleta('MTO6B85', 'Honda CG 160', 2024, 4700, 0));
  locadora.cadastrarVeiculo(new Motocicleta('YMH8J40', 'Yamaha Fazer 250', 2023, 12300, 10000));

  locadora.cadastrarCliente(new Cliente('Ana Souza', '529.982.247-25', de('1990-05-20'), 'AB', de('2030-01-01')));
  locadora.cadastrarCliente(new Cliente('Bruno Lima', '111.444.777-35', de('2004-03-11'), 'B', de('2028-06-30')));
  locadora.cadastrarCliente(new Cliente('Carla Dias', '987.654.321-00', de('1985-03-02'), 'A', de('2029-08-15')));
  locadora.cadastrarCliente(new Cliente('Diego Martins', '321.654.987-11', de('1978-11-23'), 'AB', de('2031-02-01')));
  locadora.cadastrarCliente(new Cliente('Elisa Rocha', '456.123.789-09', de('1999-07-14'), 'B', em(10, 0)));

  const devolvida = locadora.reservar('52998224725', 'RIO2A26', new Periodo(em(-6, 9), em(-3, 9)));
  locadora.retirar(devolvida.id, em(-6, 9), 8);
  locadora.devolver(devolvida.id, em(-3, 12), 18450, 6);

  const emAndamento = locadora.reservar('52998224725', 'SUV9E77', new Periodo(em(-2, 10), em(2, 10)));
  locadora.retirar(emAndamento.id, em(-2, 10), 8);

  locadora.reservar('11144477735', 'QPK7H31', new Periodo(em(6, 9), em(8, 9)));
  locadora.reservar('98765432100', 'YMH8J40', new Periodo(em(3, 8), em(5, 8)));
  locadora.reservar('45612378909', 'LMB4C19', new Periodo(em(1, 9), em(4, 9)));

  const cancelada = locadora.reservar('52998224725', 'EXC1D04', new Periodo(em(5, 10), em(8, 10)));
  locadora.cancelar(cancelada.id, em(0, 8));

  locadora.enviarParaManutencao('CVC5G62');
  locadora.buscarCliente('32165498711').bloquear('Multa de atraso em aberto');

  return locadora;
}
