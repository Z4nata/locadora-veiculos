import { TransicaoInvalidaError, ValorInvalidoError } from '../erros/ErroDeDominio';
import { CnhExigida } from '../veiculos/Veiculo';

export type CategoriaCnh = 'A' | 'B' | 'AB';

export interface ClienteDados {
  nome: string;
  cpf: string;
  dataNascimento: string;
  categoriaCnh: CategoriaCnh;
  validadeCnh: string;
  motivoBloqueio: string | null;
}

export class Cliente {
  private _nome: string;
  private _cpf: string;
  private _dataNascimento: Date;
  private _categoriaCnh: CategoriaCnh;
  private _validadeCnh: Date;
  private _motivoBloqueio: string | null;

  constructor(
    nome: string,
    cpf: string,
    dataNascimento: Date,
    categoriaCnh: CategoriaCnh,
    validadeCnh: Date,
    motivoBloqueio: string | null = null,
  ) {
    if (nome.trim() === '') {
      throw new ValorInvalidoError('O nome não pode ser vazio');
    }
    const soDigitos = cpf.replace(/\D/g, '');
    if (soDigitos.length !== 11) {
      throw new ValorInvalidoError(`CPF precisa ter 11 dígitos: ${cpf}`);
    }
    if (!['A', 'B', 'AB'].includes(categoriaCnh)) {
      throw new ValorInvalidoError(`A categoria da CNH precisa ser A, B ou AB: ${categoriaCnh}`);
    }
    if (isNaN(dataNascimento.getTime()) || isNaN(validadeCnh.getTime())) {
      throw new ValorInvalidoError('Data inválida');
    }

    this._nome = nome.trim();
    this._cpf = soDigitos;
    this._dataNascimento = dataNascimento;
    this._categoriaCnh = categoriaCnh;
    this._validadeCnh = validadeCnh;
    this._motivoBloqueio = motivoBloqueio;
  }

  get nome(): string {
    return this._nome;
  }
  get cpf(): string {
    return this._cpf;
  }
  get categoriaCnh(): CategoriaCnh {
    return this._categoriaCnh;
  }
  get validadeCnh(): Date {
    return this._validadeCnh;
  }
  get motivoBloqueio(): string | null {
    return this._motivoBloqueio;
  }

  idadeEm(data: Date): number {
    let idade = data.getFullYear() - this._dataNascimento.getFullYear();
    const mesAtual = data.getMonth();
    const mesNascimento = this._dataNascimento.getMonth();
    const aindaNaoFezAniversario =
      mesAtual < mesNascimento ||
      (mesAtual === mesNascimento && data.getDate() < this._dataNascimento.getDate());
    if (aindaNaoFezAniversario) {
      idade--;
    }
    return idade;
  }

  habilitadoPara(exigida: CnhExigida): boolean {
    return this._categoriaCnh === 'AB' || this._categoriaCnh === exigida;
  }

  cnhValidaEm(data: Date): boolean {
    return data.getTime() <= this._validadeCnh.getTime();
  }

  bloquear(motivo: string): void {
    if (motivo.trim() === '') {
      throw new ValorInvalidoError('Informe o motivo do bloqueio');
    }
    this._motivoBloqueio = motivo.trim();
  }

  desbloquear(): void {
    if (this._motivoBloqueio === null) {
      throw new TransicaoInvalidaError(`${this._nome} não está bloqueado`);
    }
    this._motivoBloqueio = null;
  }

  estaBloqueado(): boolean {
    return this._motivoBloqueio !== null;
  }

  paraJSON(): ClienteDados {
    return {
      nome: this._nome,
      cpf: this._cpf,
      dataNascimento: this._dataNascimento.toISOString(),
      categoriaCnh: this._categoriaCnh,
      validadeCnh: this._validadeCnh.toISOString(),
      motivoBloqueio: this._motivoBloqueio,
    };
  }

  static deJSON(dados: ClienteDados): Cliente {
    return new Cliente(
      dados.nome,
      dados.cpf,
      new Date(dados.dataNascimento),
      dados.categoriaCnh,
      new Date(dados.validadeCnh),
      dados.motivoBloqueio,
    );
  }
}
