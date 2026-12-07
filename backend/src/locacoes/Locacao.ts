import { Cliente } from '../clientes/Cliente';
import { RegraVioladaError, TransicaoInvalidaError, ValorInvalidoError } from '../erros/ErroDeDominio';
import { arredondar, formatarReais } from '../util/dinheiro';
import { Veiculo } from '../veiculos/Veiculo';
import { formatarData, Periodo } from './Periodo';

export type StatusLocacao = 'Reservada' | 'Em andamento' | 'Finalizada' | 'Cancelada';

export interface Cobranca {
  descricao: string;
  valor: number;
}

export interface Fechamento {
  cobrancas: Cobranca[];
  total: number;
}

interface Registro {
  dataHora: Date;
  km: number;
  tanque: number;
}

interface RegistroDados {
  dataHora: string;
  km: number;
  tanque: number;
}

export interface LocacaoDados {
  id: number;
  cpfCliente: string;
  placaVeiculo: string;
  inicio: string;
  fim: string;
  status: StatusLocacao;
  retirada: RegistroDados | null;
  devolucao: RegistroDados | null;
  cobrancasExtras: Cobranca[];
  multaCancelamento: number;
}

const DIARIAS_PARA_DESCONTO = 7;
const PERCENTUAL_DESCONTO = 10;
const ACRESCIMO_DIARIA_ATRASO = 0.2;
const TOLERANCIA_ATRASO_HORAS = 1;
const TAXA_POR_OITAVO_DE_TANQUE = 30;
const HORAS_PARA_CANCELAR_SEM_MULTA = 24;
const MS_POR_HORA = 60 * 60 * 1000;

export class Locacao {
  private _id: number;
  private _cliente: Cliente;
  private _veiculo: Veiculo;
  private _periodo: Periodo;
  private _status: StatusLocacao;
  private _retirada: Registro | null;
  private _devolucao: Registro | null;
  private _cobrancasExtras: Cobranca[];
  private _multaCancelamento: number;

  constructor(id: number, cliente: Cliente, veiculo: Veiculo, periodo: Periodo) {
    this._id = id;
    this._cliente = cliente;
    this._veiculo = veiculo;
    this._periodo = periodo;
    this._status = 'Reservada';
    this._retirada = null;
    this._devolucao = null;
    this._cobrancasExtras = [];
    this._multaCancelamento = 0;
  }

  get id(): number {
    return this._id;
  }
  get cliente(): Cliente {
    return this._cliente;
  }
  get veiculo(): Veiculo {
    return this._veiculo;
  }
  get periodo(): Periodo {
    return this._periodo;
  }
  get status(): StatusLocacao {
    return this._status;
  }
  get cobrancasExtras(): Cobranca[] {
    return [...this._cobrancasExtras];
  }

  estaAtiva(): boolean {
    return this._status === 'Reservada' || this._status === 'Em andamento';
  }

  valorDasDiarias(): number {
    return arredondar(this._periodo.diarias() * this._veiculo.tarifaDiaria());
  }

  desconto(): number {
    if (this._periodo.diarias() >= DIARIAS_PARA_DESCONTO) {
      return arredondar((this.valorDasDiarias() * PERCENTUAL_DESCONTO) / 100);
    }
    return 0;
  }

  valorPrevisto(): number {
    return arredondar(this.valorDasDiarias() - this.desconto());
  }

  retirar(dataHora: Date, nivelTanque: number): void {
    this.exigirStatus('Reservada', 'retirar');
    validarTanque(nivelTanque);
    if (!this._veiculo.estaDisponivel()) {
      throw new RegraVioladaError(`${this._veiculo.descricao()} está em manutenção`);
    }

    this._retirada = { dataHora, km: this._veiculo.quilometragem, tanque: nivelTanque };
    this._status = 'Em andamento';
  }

  simularDevolucao(dataHora: Date, kmFinal: number, nivelTanque: number): Fechamento {
    const retirada = this.validarDevolucao(dataHora, kmFinal, nivelTanque);
    const cobrancas = this.calcularFechamento(retirada, { dataHora, km: kmFinal, tanque: nivelTanque });
    return { cobrancas, total: arredondar(this.valorPrevisto() + somar(cobrancas)) };
  }

  devolver(dataHora: Date, kmFinal: number, nivelTanque: number): number {
    const retirada = this.validarDevolucao(dataHora, kmFinal, nivelTanque);

    this._veiculo.registrarQuilometragem(kmFinal);
    this._devolucao = { dataHora, km: kmFinal, tanque: nivelTanque };
    this._cobrancasExtras = this.calcularFechamento(retirada, this._devolucao);
    this._status = 'Finalizada';

    if (this._veiculo.precisaDeRevisao()) {
      this._veiculo.enviarParaManutencao();
    }
    return this.valorTotal();
  }

  cancelar(dataHora: Date): number {
    this.exigirStatus('Reservada', 'cancelar');

    const horasAteOInicio = (this._periodo.inicio.getTime() - dataHora.getTime()) / MS_POR_HORA;
    this._multaCancelamento =
      horasAteOInicio < HORAS_PARA_CANCELAR_SEM_MULTA ? this._veiculo.tarifaDiaria() : 0;
    this._status = 'Cancelada';
    return this._multaCancelamento;
  }

  valorTotal(): number {
    if (this._status === 'Cancelada') {
      return this._multaCancelamento;
    }
    return arredondar(this.valorPrevisto() + somar(this._cobrancasExtras));
  }

  resumo(): string {
    const linhas = [
      `Locação #${this._id} — ${this._status}`,
      `  Cliente: ${this._cliente.nome}`,
      `  Veículo: ${this._veiculo.descricao()}`,
      `  Período: ${this._periodo.descricao()} (${this._periodo.diarias()} diária(s))`,
    ];

    if (this._status === 'Cancelada') {
      linhas.push(`  Multa de cancelamento: ${formatarReais(this._multaCancelamento)}`);
      return linhas.join('\n');
    }

    linhas.push(`  Diárias: ${formatarReais(this.valorDasDiarias())}`);
    if (this.desconto() > 0) {
      linhas.push(`  Desconto (${PERCENTUAL_DESCONTO}%): -${formatarReais(this.desconto())}`);
    }
    if (this._retirada !== null) {
      linhas.push(
        `  Retirada: ${formatarData(this._retirada.dataHora)}, ${this._retirada.km} km, tanque ${this._retirada.tanque}/8`,
      );
    }
    if (this._devolucao !== null) {
      linhas.push(
        `  Devolução: ${formatarData(this._devolucao.dataHora)}, ${this._devolucao.km} km, tanque ${this._devolucao.tanque}/8`,
      );
    }
    for (const cobranca of this._cobrancasExtras) {
      linhas.push(`  ${cobranca.descricao}: ${formatarReais(cobranca.valor)}`);
    }
    linhas.push(`  Total: ${formatarReais(this.valorTotal())}`);
    return linhas.join('\n');
  }

  private validarDevolucao(dataHora: Date, kmFinal: number, nivelTanque: number): Registro {
    this.exigirStatus('Em andamento', 'devolver');
    validarTanque(nivelTanque);
    const retirada = this._retirada!;
    if (dataHora.getTime() < retirada.dataHora.getTime()) {
      throw new ValorInvalidoError('A devolução não pode ser antes da retirada');
    }
    if (kmFinal < retirada.km) {
      throw new ValorInvalidoError(
        `O km final (${kmFinal}) não pode ser menor que o da retirada (${retirada.km})`,
      );
    }
    return retirada;
  }

  private exigirStatus(esperado: StatusLocacao, operacao: string): void {
    if (this._status !== esperado) {
      throw new TransicaoInvalidaError(
        `Não é possível ${operacao} a locação #${this._id}: ela está ${this._status}`,
      );
    }
  }

  private calcularFechamento(retirada: Registro, devolucao: Registro): Cobranca[] {
    const cobrancas: Cobranca[] = [];
    const fimPrevisto = this._periodo.fim;

    let diariasExtras = 0;
    const horasDeAtraso = (devolucao.dataHora.getTime() - fimPrevisto.getTime()) / MS_POR_HORA;
    if (horasDeAtraso > TOLERANCIA_ATRASO_HORAS) {
      diariasExtras = new Periodo(fimPrevisto, devolucao.dataHora).diarias();
      const valorDaDiariaComAcrescimo = this._veiculo.tarifaDiaria() * (1 + ACRESCIMO_DIARIA_ATRASO);
      cobrancas.push({
        descricao: `Atraso (${diariasExtras} diária(s) extra(s) com 20% a mais)`,
        valor: arredondar(diariasExtras * valorDaDiariaComAcrescimo),
      });
    }

    const franquiaPorDia = this._veiculo.franquiaKmPorDia();
    if (franquiaPorDia !== null) {
      const franquiaTotal = franquiaPorDia * (this._periodo.diarias() + diariasExtras);
      const kmRodados = devolucao.km - retirada.km;
      const kmExcedentes = kmRodados - franquiaTotal;
      if (kmExcedentes > 0) {
        cobrancas.push({
          descricao: `Km excedente (${kmExcedentes} km além da franquia de ${franquiaTotal} km)`,
          valor: arredondar(kmExcedentes * this._veiculo.tarifaKmExcedente()),
        });
      }
    }

    const oitavosFaltando = retirada.tanque - devolucao.tanque;
    if (oitavosFaltando > 0) {
      cobrancas.push({
        descricao: `Combustível (${oitavosFaltando}/8 a menos)`,
        valor: oitavosFaltando * TAXA_POR_OITAVO_DE_TANQUE,
      });
    }

    return cobrancas;
  }

  paraJSON(): LocacaoDados {
    return {
      id: this._id,
      cpfCliente: this._cliente.cpf,
      placaVeiculo: this._veiculo.placa,
      inicio: this._periodo.inicio.toISOString(),
      fim: this._periodo.fim.toISOString(),
      status: this._status,
      retirada: registroParaJSON(this._retirada),
      devolucao: registroParaJSON(this._devolucao),
      cobrancasExtras: this.cobrancasExtras,
      multaCancelamento: this._multaCancelamento,
    };
  }

  static deJSON(dados: LocacaoDados, cliente: Cliente, veiculo: Veiculo): Locacao {
    const periodo = new Periodo(new Date(dados.inicio), new Date(dados.fim));
    const locacao = new Locacao(dados.id, cliente, veiculo, periodo);
    locacao._status = dados.status;
    locacao._retirada = registroDeJSON(dados.retirada);
    locacao._devolucao = registroDeJSON(dados.devolucao);
    locacao._cobrancasExtras = [...dados.cobrancasExtras];
    locacao._multaCancelamento = dados.multaCancelamento;
    return locacao;
  }
}

function somar(cobrancas: Cobranca[]): number {
  return cobrancas.reduce((soma, c) => soma + c.valor, 0);
}

function validarTanque(nivel: number): void {
  if (!Number.isInteger(nivel) || nivel < 0 || nivel > 8) {
    throw new ValorInvalidoError(`O tanque vai de 0 a 8 oitavos (informado: ${nivel})`);
  }
}

function registroParaJSON(registro: Registro | null): RegistroDados | null {
  if (registro === null) return null;
  return { dataHora: registro.dataHora.toISOString(), km: registro.km, tanque: registro.tanque };
}

function registroDeJSON(dados: RegistroDados | null): Registro | null {
  if (dados === null) return null;
  return { dataHora: new Date(dados.dataHora), km: dados.km, tanque: dados.tanque };
}
