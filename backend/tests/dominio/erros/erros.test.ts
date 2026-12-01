import { describe, it, expect } from 'vitest';
import {
  ErroDeDominio,
  ValorInvalidoError,
  RegraVioladaError,
  TransicaoInvalidaError,
  NaoEncontradoError,
} from '../../../src/dominio/erros/ErroDeDominio';

describe('Erros do domínio', () => {
  it('ValorInvalidoError é um ErroDeDominio e um Error', () => {
    const erro = new ValorInvalidoError('CPF inválido');

    expect(erro).toBeInstanceOf(ValorInvalidoError);
    expect(erro).toBeInstanceOf(ErroDeDominio);
    expect(erro).toBeInstanceOf(Error);
    expect(erro.message).toBe('CPF inválido');
    expect(erro.name).toBe('ValorInvalidoError');
  });

  it('cada subclasse leva o próprio nome e herda de ErroDeDominio', () => {
    const erros = [
      new ValorInvalidoError('a'),
      new RegraVioladaError('b'),
      new TransicaoInvalidaError('c'),
      new NaoEncontradoError('d'),
    ];

    expect(erros.map((e) => e.name)).toEqual([
      'ValorInvalidoError',
      'RegraVioladaError',
      'TransicaoInvalidaError',
      'NaoEncontradoError',
    ]);
    for (const erro of erros) {
      expect(erro).toBeInstanceOf(ErroDeDominio);
    }
  });

  it('um erro do JavaScript não é confundido com erro do domínio', () => {
    expect(new TypeError('x')).not.toBeInstanceOf(ErroDeDominio);
  });

  it('dá para capturar qualquer erro do domínio pela classe base', () => {
    const lancar = () => {
      throw new RegraVioladaError('Cliente bloqueado');
    };

    expect(lancar).toThrow(ErroDeDominio);
    expect(lancar).toThrow('Cliente bloqueado');
  });
});
