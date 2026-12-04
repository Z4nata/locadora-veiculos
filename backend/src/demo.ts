import { Cliente } from './clientes/Cliente';
import { ErroDeDominio } from './erros/ErroDeDominio';
import { Locadora } from './Locadora';
import { Periodo } from './locacoes/Periodo';
import { ArquivoDaLocadora } from './persistencia/ArquivoDaLocadora';
import { formatarReais } from './util/dinheiro';
import { CarroEconomico } from './veiculos/CarroEconomico';
import { CarroExecutivo } from './veiculos/CarroExecutivo';
import { Motocicleta } from './veiculos/Motocicleta';
import { Suv } from './veiculos/Suv';
import { Veiculo } from './veiculos/Veiculo';

function data(texto: string): Date {
  return new Date(texto.includes('T') ? texto : `${texto}T00:00`);
}

function titulo(texto: string): void {
  console.log(`\n=== ${texto} ===`);
}

function tentar(acao: () => void): void {
  try {
    acao();
  } catch (erro) {
    if (erro instanceof ErroDeDominio) {
      console.log(`${erro.name}: ${erro.message}`);
    } else {
      throw erro;
    }
  }
}

async function main(): Promise<void> {
  const locadora = new Locadora();

  titulo('1. Frota');
  const frota: Veiculo[] = [
    new CarroEconomico('ABC1D23', 'Fiat Mobi', 2024, 9800, 0),
    new Suv('SUV2E45', 'Jeep Compass', 2023, 30000),
    new CarroExecutivo('EXE3F67', 'Toyota Corolla', 2025, 5000),
    new Motocicleta('MOT4G89', 'Honda CG 160', 2024, 1200),
  ];
  for (const veiculo of frota) {
    locadora.cadastrarVeiculo(veiculo);
    console.log(
      `${veiculo.descricao()}: ${formatarReais(veiculo.tarifaDiaria())} por dia, ` +
        `CNH ${veiculo.cnhExigida()}, a partir de ${veiculo.idadeMinima()} anos`,
    );
  }
  tentar(() => frota[0].registrarQuilometragem(100));

  titulo('2. Clientes');
  const ana = new Cliente('Ana Souza', '529.982.247-25', data('1990-05-20'), 'AB', data('2030-01-01'));
  const bruno = new Cliente('Bruno Lima', '111.444.777-35', data('2004-12-11'), 'B', data('2028-06-30'));
  const carla = new Cliente('Carla Dias', '987.654.321-00', data('1985-03-02'), 'A', data('2026-12-12'));
  for (const cliente of [ana, bruno, carla]) {
    locadora.cadastrarCliente(cliente);
  }
  console.log(`Bruno em 10/12: ${bruno.idadeEm(data('2026-12-10'))} anos; em 11/12: ${bruno.idadeEm(data('2026-12-11'))} anos`);
  console.log(`Carla (CNH ${carla.categoriaCnh}) pode dirigir carro? ${carla.habilitadoPara('B')}`);
  tentar(() => carla.bloquear(''));

  titulo('3. Diárias');
  const inicio = data('2026-12-10T10:00');
  const duracoes: [string, number][] = [
    ['3 h', 3 * 60],
    ['24 h', 24 * 60],
    ['25 h', 25 * 60],
    ['25 h 01 min', 25 * 60 + 1],
    ['48 h', 48 * 60],
    ['49 h 01 min', 49 * 60 + 1],
  ];
  for (const [rotulo, minutos] of duracoes) {
    const periodo = new Periodo(inicio, new Date(inicio.getTime() + minutos * 60 * 1000));
    console.log(`${rotulo} → ${periodo.diarias()} diária(s)`);
  }

  titulo('4. Reservas');
  const tresDias = new Periodo(data('2026-12-10T10:00'), data('2026-12-13T10:00'));
  const locacaoAna = locadora.reservar(ana.cpf, 'ABC1D23', tresDias);
  console.log(`Reserva #${locacaoAna.id}: ${locacaoAna.veiculo.descricao()}, previsto ${formatarReais(locacaoAna.valorPrevisto())}`);

  console.log('\nBruno tenta o mesmo carro num período que cruza:');
  tentar(() => locadora.reservar(bruno.cpf, 'ABC1D23', new Periodo(data('2026-12-12T10:00'), data('2026-12-14T10:00'))));

  console.log('\nBruno tenta o SUV:');
  tentar(() => locadora.reservar(bruno.cpf, 'SUV2E45', tresDias));

  console.log('\nCarla tenta o SUV (duas regras falham ao mesmo tempo):');
  tentar(() => locadora.reservar(carla.cpf, 'SUV2E45', tresDias));

  const suvAna = locadora.reservar(ana.cpf, 'SUV2E45', tresDias);
  const encostando = new Periodo(data('2026-12-13T10:00'), data('2026-12-14T10:00'));
  const suvAnaDepois = locadora.reservar(ana.cpf, 'SUV2E45', encostando);
  console.log(`\nSUV reservado de ${tresDias.descricao()} (#${suvAna.id}) e de ${encostando.descricao()} (#${suvAnaDepois.id}): encostar não conta como conflito`);

  const oitoDias = new Periodo(data('2026-12-15T10:00'), data('2026-12-23T10:00'));
  const executivo = locadora.reservar(ana.cpf, 'EXE3F67', oitoDias);
  console.log(
    `Executivo por ${oitoDias.diarias()} diárias: ${formatarReais(executivo.valorDasDiarias())} - ` +
      `${formatarReais(executivo.desconto())} de desconto = ${formatarReais(executivo.valorPrevisto())}`,
  );

  titulo('5. Retirada e devolução');
  locadora.retirar(locacaoAna.id, data('2026-12-10T10:00'), 8);
  console.log(`Locação #${locacaoAna.id}: ${locacaoAna.status}`);
  tentar(() => locadora.retirar(locacaoAna.id, data('2026-12-10T11:00'), 8));
  tentar(() => locadora.devolver(locacaoAna.id, data('2026-12-13T13:00'), 9000, 5));

  const total = locadora.devolver(locacaoAna.id, data('2026-12-13T13:00'), 10800, 5);
  console.log(`Devolvido 3 h atrasado, com 1.000 km rodados e 3/8 a menos de tanque. Total: ${formatarReais(total)}`);
  console.log(locacaoAna.resumo());

  titulo('6. Revisão');
  const mobi = locadora.buscarVeiculo('ABC1D23');
  console.log(`${mobi.descricao()} rodou ${mobi.kmDesdeARevisao()} km desde a revisão. Em manutenção? ${mobi.emManutencao}`);
  const semana = new Periodo(data('2026-12-15T10:00'), data('2026-12-16T10:00'));
  console.log(`Disponíveis em ${semana.descricao()}: ${locadora.veiculosDisponiveis(semana).map((v) => v.modelo).join(', ')}`);
  tentar(() => locadora.reservar(bruno.cpf, 'ABC1D23', semana));
  locadora.concluirManutencao('ABC1D23');
  console.log(`Manutenção concluída. Disponíveis: ${locadora.veiculosDisponiveis(semana).map((v) => v.modelo).join(', ')}`);

  titulo('7. Cancelamento');
  const multaSuv = locadora.cancelar(suvAnaDepois.id, data('2026-12-12T20:00'));
  console.log(`#${suvAnaDepois.id} cancelada 14 h antes do início: multa de ${formatarReais(multaSuv)}`);
  const multaExecutivo = locadora.cancelar(executivo.id, data('2026-12-11T10:00'));
  console.log(`#${executivo.id} cancelada 4 dias antes: multa de ${formatarReais(multaExecutivo)}`);
  tentar(() => locadora.devolver(executivo.id, data('2026-12-23T10:00'), 6000, 8));

  titulo('8. Todas as locações');
  for (const locacao of locadora.locacoes) {
    console.log(locacao.resumo());
    console.log();
  }

  titulo('9. Salvar e carregar em JSON');
  const arquivo = new ArquivoDaLocadora('dados/locadora.json');
  await arquivo.salvar(locadora);
  console.log(`Salvo em ${arquivo.caminho}`);

  const carregada = await arquivo.carregar();
  console.log(
    `Carregada: ${carregada.veiculos.length} veículos, ${carregada.clientes.length} clientes, ` +
      `${carregada.locacoes.length} locações`,
  );
  const recuperada = carregada.buscarLocacao(locacaoAna.id);
  console.log(`Locação #${recuperada.id} voltou como ${recuperada.status}, total ${formatarReais(recuperada.valorTotal())}`);
  console.log(`O veículo voltou com os métodos: precisa de revisão? ${recuperada.veiculo.precisaDeRevisao()}`);
}

main().catch((erro) => {
  console.error(erro);
  process.exitCode = 1;
});
