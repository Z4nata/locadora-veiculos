import { describe, expect, it } from 'vitest';
import {
  ErroDeDominio,
  NaoEncontradoError,
  RegraVioladaError,
  TransicaoInvalidaError,
  ValorInvalidoError,
} from '../../src/erros/ErroDeDominio';

describe('Erros do domínio', () => {
  it('cada erro é um ErroDeDominio e um Error', () => {
    const erros = [
      new ValorInvalidoError('a'),
      new RegraVioladaError('b'),
      new TransicaoInvalidaError('c'),
      new NaoEncontradoError('d'),
    ];
    for (const erro of erros) {
      expect(erro).toBeInstanceOf(ErroDeDominio);
      expect(erro).toBeInstanceOf(Error);
    }
  });

  it('o name é o nome da classe e a mensagem é guardada', () => {
    const erro = new RegraVioladaError('Cliente bloqueado');
    expect(erro.name).toBe('RegraVioladaError');
    expect(erro.message).toBe('Cliente bloqueado');
  });

  it('um erro comum do JavaScript não é erro do domínio', () => {
    expect(new TypeError('x')).not.toBeInstanceOf(ErroDeDominio);
  });
});
