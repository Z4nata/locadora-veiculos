import { describe, expect, it } from 'vitest';
import { Cliente } from '../../src/clientes/Cliente';
import { TransicaoInvalidaError, ValorInvalidoError } from '../../src/erros/ErroDeDominio';
import { cliente, data } from '../ajudantes';

describe('Cliente', () => {
  it('guarda o CPF só com os dígitos', () => {
    expect(cliente({ cpf: '529.982.247-25' }).cpf).toBe('52998224725');
  });

  it('recusa nome vazio, CPF sem 11 dígitos e data inválida', () => {
    expect(() => cliente({ nome: ' ' })).toThrow(ValorInvalidoError);
    expect(() => cliente({ cpf: '123' })).toThrow(ValorInvalidoError);
    expect(() => cliente({ nascimento: 'banana' })).toThrow(ValorInvalidoError);
    expect(() => cliente({ cnh: 'C' as 'A' })).toThrow(ValorInvalidoError);
  });

  it('a idade só muda no dia do aniversário', () => {
    const bruno = cliente({ nascimento: '2004-12-11' });
    expect(bruno.idadeEm(data('2026-12-10'))).toBe(21);
    expect(bruno.idadeEm(data('2026-12-11'))).toBe(22);
  });

  it('a categoria da CNH define o que ele pode dirigir', () => {
    expect(cliente({ cnh: 'AB' }).habilitadoPara('A')).toBe(true);
    expect(cliente({ cnh: 'AB' }).habilitadoPara('B')).toBe(true);
    expect(cliente({ cnh: 'A' }).habilitadoPara('B')).toBe(false);
    expect(cliente({ cnh: 'B' }).habilitadoPara('A')).toBe(false);
  });

  it('a CNH vale até o dia da validade, inclusive', () => {
    const c = cliente({ validadeCnh: '2027-03-10' });
    expect(c.cnhValidaEm(data('2027-03-10'))).toBe(true);
    expect(c.cnhValidaEm(data('2027-03-10T00:01'))).toBe(false);
  });

  it('bloquear exige motivo e desbloquear exige estar bloqueado', () => {
    const c = cliente();
    expect(() => c.bloquear('')).toThrow(ValorInvalidoError);
    expect(() => c.desbloquear()).toThrow(TransicaoInvalidaError);

    c.bloquear('Devolveu com avaria');
    expect(c.estaBloqueado()).toBe(true);
    expect(c.motivoBloqueio).toBe('Devolveu com avaria');

    c.desbloquear();
    expect(c.estaBloqueado()).toBe(false);
  });

  it('volta do JSON igual', () => {
    const original = cliente();
    original.bloquear('Pendência');
    const copia = Cliente.deJSON(original.paraJSON());
    expect(copia.paraJSON()).toEqual(original.paraJSON());
    expect(copia.estaBloqueado()).toBe(true);
  });
});
