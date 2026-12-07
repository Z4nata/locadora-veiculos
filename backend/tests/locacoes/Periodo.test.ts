import { describe, expect, it } from 'vitest';
import { ValorInvalidoError } from '../../src/erros/ErroDeDominio';
import { Periodo } from '../../src/locacoes/Periodo';
import { data, periodo } from '../ajudantes';

describe('Periodo', () => {
  const inicio = data('2026-12-10T10:00');
  const depoisDe = (minutos: number) => new Periodo(inicio, new Date(inicio.getTime() + minutos * 60 * 1000));

  it.each([
    ['3 h', 3 * 60, 1],
    ['24 h', 24 * 60, 1],
    ['25 h (tolerância)', 25 * 60, 1],
    ['25 h 01 min', 25 * 60 + 1, 2],
    ['48 h', 48 * 60, 2],
    ['49 h 01 min', 49 * 60 + 1, 3],
  ])('%s dá %i diária(s)', (_rotulo, minutos, diarias) => {
    expect(depoisDe(minutos).diarias()).toBe(diarias);
  });

  it('o fim precisa ser depois do início', () => {
    expect(() => periodo('2026-12-10T10:00', '2026-12-10T10:00')).toThrow(ValorInvalidoError);
    expect(() => periodo('2026-12-10T10:00', '2026-12-09T10:00')).toThrow(ValorInvalidoError);
  });

  it('alterar a data original depois não muda o período', () => {
    const fim = data('2026-12-12T10:00');
    const p = new Periodo(inicio, fim);
    fim.setFullYear(2030);
    p.inicio.setFullYear(2030);
    expect(p.fim.getFullYear()).toBe(2026);
    expect(p.inicio.getFullYear()).toBe(2026);
  });

  it('detecta sobreposição parcial e um período dentro do outro', () => {
    const base = periodo('2026-12-10T10:00', '2026-12-13T10:00');
    expect(base.sobrepoe(periodo('2026-12-12T10:00', '2026-12-14T10:00'))).toBe(true);
    expect(base.sobrepoe(periodo('2026-12-11T10:00', '2026-12-12T10:00'))).toBe(true);
    expect(periodo('2026-12-11T10:00', '2026-12-12T10:00').sobrepoe(base)).toBe(true);
  });

  it('períodos que só encostam ou estão separados não se sobrepõem', () => {
    const base = periodo('2026-12-10T10:00', '2026-12-13T10:00');
    expect(base.sobrepoe(periodo('2026-12-13T10:00', '2026-12-14T10:00'))).toBe(false);
    expect(base.sobrepoe(periodo('2026-12-01T10:00', '2026-12-10T10:00'))).toBe(false);
    expect(base.sobrepoe(periodo('2026-12-20T10:00', '2026-12-21T10:00'))).toBe(false);
  });
});
