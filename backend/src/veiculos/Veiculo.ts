import { TransicaoInvalidaError, ValorInvalidoError } from '../erros/ErroDeDominio';

export type CnhExigida = 'A' | 'B';

export interface VeiculoDados {
  categoria: string;
  placa: string;
  modelo: string;
  ano: number;
  quilometragem: number;
  kmUltimaRevisao: number;
  emManutencao: boolean;
}

export abstract class Veiculo {
  private _placa: string;
  private _modelo: string;
  private _ano: number;
  private _quilometragem: number;
  private _kmUltimaRevisao: number;
  private _emManutencao: boolean;

  constructor(
    placa: string,
    modelo: string,
    ano: number,
    quilometragem: number,
    kmUltimaRevisao: number = quilometragem,
    emManutencao: boolean = false,
  ) {
    if (placa.trim() === '') {
      throw new ValorInvalidoError('A placa não pode ser vazia');
    }
    if (modelo.trim() === '') {
      throw new ValorInvalidoError('O modelo não pode ser vazio');
    }
    if (!Number.isInteger(ano) || ano < 1900) {
      throw new ValorInvalidoError(`Ano inválido: ${ano}`);
    }
    if (quilometragem < 0) {
      throw new ValorInvalidoError('A quilometragem não pode ser negativa');
    }
    if (kmUltimaRevisao < 0 || kmUltimaRevisao > quilometragem) {
      throw new ValorInvalidoError('O km da última revisão precisa estar entre 0 e a quilometragem atual');
    }

    this._placa = placa.trim().toUpperCase();
    this._modelo = modelo.trim();
    this._ano = ano;
    this._quilometragem = quilometragem;
    this._kmUltimaRevisao = kmUltimaRevisao;
    this._emManutencao = emManutencao;
  }

  get placa(): string {
    return this._placa;
  }
  get modelo(): string {
    return this._modelo;
  }
  get ano(): number {
    return this._ano;
  }
  get quilometragem(): number {
    return this._quilometragem;
  }
  get kmUltimaRevisao(): number {
    return this._kmUltimaRevisao;
  }
  get emManutencao(): boolean {
    return this._emManutencao;
  }

  abstract categoria(): string;
  abstract tarifaDiaria(): number;
  abstract franquiaKmPorDia(): number | null;
  abstract tarifaKmExcedente(): number;
  abstract cnhExigida(): CnhExigida;
  abstract idadeMinima(): number;
  abstract intervaloDeRevisaoKm(): number;

  registrarQuilometragem(km: number): void {
    if (km < this._quilometragem) {
      throw new ValorInvalidoError(
        `A quilometragem não pode diminuir (atual: ${this._quilometragem} km, informado: ${km} km)`,
      );
    }
    this._quilometragem = km;
  }

  kmDesdeARevisao(): number {
    return this._quilometragem - this._kmUltimaRevisao;
  }

  precisaDeRevisao(): boolean {
    return this.kmDesdeARevisao() >= this.intervaloDeRevisaoKm();
  }

  enviarParaManutencao(): void {
    if (this._emManutencao) {
      throw new TransicaoInvalidaError(`O veículo ${this._placa} já está em manutenção`);
    }
    this._emManutencao = true;
  }

  concluirManutencao(): void {
    if (!this._emManutencao) {
      throw new TransicaoInvalidaError(`O veículo ${this._placa} não está em manutenção`);
    }
    this._kmUltimaRevisao = this._quilometragem;
    this._emManutencao = false;
  }

  estaDisponivel(): boolean {
    return !this._emManutencao;
  }

  descricao(): string {
    return `${this.categoria()} ${this._modelo} ${this._ano} (${this._placa})`;
  }

  paraJSON(): VeiculoDados {
    return {
      categoria: this.categoria(),
      placa: this._placa,
      modelo: this._modelo,
      ano: this._ano,
      quilometragem: this._quilometragem,
      kmUltimaRevisao: this._kmUltimaRevisao,
      emManutencao: this._emManutencao,
    };
  }
}
