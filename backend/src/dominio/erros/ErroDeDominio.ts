/**
 * Base de todos os erros do sistema da locadora.
 * Quem chama o domínio pode tratar qualquer erro de regra com um só
 * `instanceof ErroDeDominio`, sem confundir com erros do JavaScript.
 */
export class ErroDeDominio extends Error {
  constructor(mensagem: string) {
    super(mensagem);
    // new.target é a classe que foi usada no `new`, então cada subclasse
    // ganha o próprio nome ("ValorInvalidoError", "RegraVioladaError"...).
    this.name = new.target.name;
  }
}

/** Um dado não é válido: CPF errado, valor negativo, data impossível. */
export class ValorInvalidoError extends ErroDeDominio {}

/** O pedido quebra uma regra de negócio: cliente bloqueado, veículo ocupado. */
export class RegraVioladaError extends ErroDeDominio {}

/** A locação não pode fazer essa operação no estado atual: devolver uma Reservada. */
export class TransicaoInvalidaError extends ErroDeDominio {}

/** O que foi pedido não existe: um id de veículo, cliente ou locação desconhecido. */
export class NaoEncontradoError extends ErroDeDominio {}
