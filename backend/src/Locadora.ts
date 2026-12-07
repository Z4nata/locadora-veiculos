import { Cliente, ClienteDados } from './clientes/Cliente';
import { NaoEncontradoError, RegraVioladaError } from './erros/ErroDeDominio';
import { Locacao, LocacaoDados } from './locacoes/Locacao';
import { Periodo } from './locacoes/Periodo';
import { RegraDeReserva } from './regras/RegraDeReserva';
import { todasAsRegras } from './regras/todasAsRegras';
import { VeiculoDisponivel } from './regras/VeiculoDisponivel';
import { criarVeiculo } from './veiculos/criarVeiculo';
import { Veiculo, VeiculoDados } from './veiculos/Veiculo';

export interface Cotacao {
  diarias: number;
  valorDasDiarias: number;
  desconto: number;
  valorPrevisto: number;
  problemas: string[];
}

export interface LocadoraDados {
  proximoId: number;
  veiculos: VeiculoDados[];
  clientes: ClienteDados[];
  locacoes: LocacaoDados[];
}

export class Locadora {
  private _veiculos: Veiculo[];
  private _clientes: Cliente[];
  private _locacoes: Locacao[];
  private _regras: RegraDeReserva[];
  private _proximoId: number;

  constructor(regras: RegraDeReserva[] = todasAsRegras()) {
    this._veiculos = [];
    this._clientes = [];
    this._locacoes = [];
    this._regras = regras;
    this._proximoId = 1;
  }

  get veiculos(): Veiculo[] {
    return [...this._veiculos];
  }
  get clientes(): Cliente[] {
    return [...this._clientes];
  }
  get locacoes(): Locacao[] {
    return [...this._locacoes];
  }

  cadastrarVeiculo(veiculo: Veiculo): void {
    if (this._veiculos.some((v) => v.placa === veiculo.placa)) {
      throw new RegraVioladaError(`Já existe um veículo com a placa ${veiculo.placa}`);
    }
    this._veiculos.push(veiculo);
  }

  cadastrarCliente(cliente: Cliente): void {
    if (this._clientes.some((c) => c.cpf === cliente.cpf)) {
      throw new RegraVioladaError(`Já existe um cliente com o CPF ${cliente.cpf}`);
    }
    this._clientes.push(cliente);
  }

  buscarVeiculo(placa: string): Veiculo {
    const veiculo = this._veiculos.find((v) => v.placa === placa.trim().toUpperCase());
    if (veiculo === undefined) {
      throw new NaoEncontradoError(`Veículo ${placa} não encontrado`);
    }
    return veiculo;
  }

  buscarCliente(cpf: string): Cliente {
    const cliente = this._clientes.find((c) => c.cpf === cpf.replace(/\D/g, ''));
    if (cliente === undefined) {
      throw new NaoEncontradoError(`Cliente com CPF ${cpf} não encontrado`);
    }
    return cliente;
  }

  buscarLocacao(id: number): Locacao {
    const locacao = this._locacoes.find((l) => l.id === id);
    if (locacao === undefined) {
      throw new NaoEncontradoError(`Locação #${id} não encontrada`);
    }
    return locacao;
  }

  periodosOcupados(placa: string): Periodo[] {
    return this._locacoes
      .filter((l) => l.veiculo.placa === placa && l.estaAtiva())
      .map((l) => l.periodo);
  }

  verificarReserva(cpf: string, placa: string, periodo: Periodo): string[] {
    const cliente = this.buscarCliente(cpf);
    const veiculo = this.buscarVeiculo(placa);
    const ocupados = this.periodosOcupados(veiculo.placa);

    const problemas: string[] = [];
    for (const regra of this._regras) {
      const problema = regra.verificar(cliente, veiculo, periodo, ocupados);
      if (problema !== null) {
        problemas.push(problema);
      }
    }
    return problemas;
  }

  cotar(cpf: string, placa: string, periodo: Periodo): Cotacao {
    const simulada = new Locacao(0, this.buscarCliente(cpf), this.buscarVeiculo(placa), periodo);
    return {
      diarias: periodo.diarias(),
      valorDasDiarias: simulada.valorDasDiarias(),
      desconto: simulada.desconto(),
      valorPrevisto: simulada.valorPrevisto(),
      problemas: this.verificarReserva(cpf, placa, periodo),
    };
  }

  reservar(cpf: string, placa: string, periodo: Periodo): Locacao {
    const problemas = this.verificarReserva(cpf, placa, periodo);
    if (problemas.length > 0) {
      throw new RegraVioladaError(`Reserva recusada:\n  - ${problemas.join('\n  - ')}`);
    }

    const locacao = new Locacao(
      this._proximoId,
      this.buscarCliente(cpf),
      this.buscarVeiculo(placa),
      periodo,
    );
    this._proximoId++;
    this._locacoes.push(locacao);
    return locacao;
  }

  retirar(id: number, dataHora: Date, nivelTanque: number): void {
    this.buscarLocacao(id).retirar(dataHora, nivelTanque);
  }

  devolver(id: number, dataHora: Date, kmFinal: number, nivelTanque: number): number {
    return this.buscarLocacao(id).devolver(dataHora, kmFinal, nivelTanque);
  }

  cancelar(id: number, dataHora: Date): number {
    return this.buscarLocacao(id).cancelar(dataHora);
  }

  enviarParaManutencao(placa: string): void {
    this.buscarVeiculo(placa).enviarParaManutencao();
  }

  concluirManutencao(placa: string): void {
    this.buscarVeiculo(placa).concluirManutencao();
  }

  veiculosDisponiveis(periodo: Periodo): Veiculo[] {
    return this._veiculos.filter(
      (v) => v.estaDisponivel() && VeiculoDisponivel.livre(periodo, this.periodosOcupados(v.placa)),
    );
  }

  locacoesDoCliente(cpf: string): Locacao[] {
    const cliente = this.buscarCliente(cpf);
    return this._locacoes.filter((l) => l.cliente === cliente);
  }

  paraJSON(): LocadoraDados {
    return {
      proximoId: this._proximoId,
      veiculos: this._veiculos.map((v) => v.paraJSON()),
      clientes: this._clientes.map((c) => c.paraJSON()),
      locacoes: this._locacoes.map((l) => l.paraJSON()),
    };
  }

  static deJSON(dados: LocadoraDados): Locadora {
    const locadora = new Locadora();
    for (const v of dados.veiculos) {
      locadora.cadastrarVeiculo(criarVeiculo(v));
    }
    for (const c of dados.clientes) {
      locadora.cadastrarCliente(Cliente.deJSON(c));
    }
    for (const l of dados.locacoes) {
      const cliente = locadora.buscarCliente(l.cpfCliente);
      const veiculo = locadora.buscarVeiculo(l.placaVeiculo);
      locadora._locacoes.push(Locacao.deJSON(l, cliente, veiculo));
    }
    locadora._proximoId = dados.proximoId;
    return locadora;
  }
}
