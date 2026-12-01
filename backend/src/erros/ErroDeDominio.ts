export class ErroDeDominio extends Error {
  constructor(mensagem: string) {
    super(mensagem);
    this.name = new.target.name;
  }
}

export class ValorInvalidoError extends ErroDeDominio {}

export class RegraVioladaError extends ErroDeDominio {}

export class TransicaoInvalidaError extends ErroDeDominio {}

export class NaoEncontradoError extends ErroDeDominio {}
