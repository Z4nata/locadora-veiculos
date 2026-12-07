import { describe, expect, it } from 'vitest';
import { ClienteSemBloqueio } from '../../src/regras/ClienteSemBloqueio';
import { CnhCompativel } from '../../src/regras/CnhCompativel';
import { CnhValidaAteDevolucao } from '../../src/regras/CnhValidaAteDevolucao';
import { DuracaoMaxima } from '../../src/regras/DuracaoMaxima';
import { IdadeMinima } from '../../src/regras/IdadeMinima';
import { RegraDeReserva } from '../../src/regras/RegraDeReserva';
import { todasAsRegras } from '../../src/regras/todasAsRegras';
import { VeiculoDisponivel } from '../../src/regras/VeiculoDisponivel';
import { VeiculoForaDeManutencao } from '../../src/regras/VeiculoForaDeManutencao';
import { cliente, economico, moto, periodo, suv } from '../ajudantes';

const tresDias = periodo('2026-12-10T10:00', '2026-12-13T10:00');

describe('Regras da reserva', () => {
  it('ClienteSemBloqueio', () => {
    const regra = new ClienteSemBloqueio();
    const c = cliente();
    expect(regra.verificar(c)).toBeNull();
    c.bloquear('Multa em aberto');
    expect(regra.verificar(c)).toContain('Multa em aberto');
  });

  it('IdadeMinima conta a idade na data de início', () => {
    const regra = new IdadeMinima();
    const fazAniversarioNoMeio = cliente({ nascimento: '2001-12-11' });
    expect(regra.verificar(fazAniversarioNoMeio, suv(), tresDias)).toContain('25 anos');
    expect(regra.verificar(fazAniversarioNoMeio, economico(), tresDias)).toBeNull();
    expect(regra.verificar(fazAniversarioNoMeio, suv(), periodo('2026-12-11T10:00', '2026-12-12T10:00'))).toBeNull();
  });

  it('CnhCompativel', () => {
    const regra = new CnhCompativel();
    expect(regra.verificar(cliente({ cnh: 'A' }), economico())).toContain('CNH B');
    expect(regra.verificar(cliente({ cnh: 'B' }), moto())).toContain('CNH A');
    expect(regra.verificar(cliente({ cnh: 'AB' }), moto())).toBeNull();
  });

  it('CnhValidaAteDevolucao olha o fim do período', () => {
    const regra = new CnhValidaAteDevolucao();
    const venceNoMeio = cliente({ validadeCnh: '2026-12-12' });
    expect(regra.verificar(venceNoMeio, economico(), tresDias)).toContain('vence');
    expect(regra.verificar(cliente(), economico(), tresDias)).toBeNull();
  });

  it('VeiculoForaDeManutencao', () => {
    const regra = new VeiculoForaDeManutencao();
    const carro = economico();
    expect(regra.verificar(cliente(), carro)).toBeNull();
    carro.enviarParaManutencao();
    expect(regra.verificar(cliente(), carro)).toContain('manutenção');
  });

  it('DuracaoMaxima usa o limite do construtor', () => {
    const trintaDias = periodo('2026-12-01T10:00', '2026-12-31T10:00');
    const trintaEUm = periodo('2026-12-01T10:00', '2027-01-01T10:00');
    expect(new DuracaoMaxima().verificar(cliente(), economico(), trintaDias)).toBeNull();
    expect(new DuracaoMaxima().verificar(cliente(), economico(), trintaEUm)).toContain('30 diárias');
    expect(new DuracaoMaxima(7).verificar(cliente(), economico(), tresDias)).toBeNull();
    expect(new DuracaoMaxima(2).verificar(cliente(), economico(), tresDias)).toContain('2 diárias');
  });

  it('VeiculoDisponivel recusa sobreposição e aceita período que só encosta', () => {
    const regra = new VeiculoDisponivel();
    const ocupados = [tresDias];
    const cruza = periodo('2026-12-12T10:00', '2026-12-14T10:00');
    const encosta = periodo('2026-12-13T10:00', '2026-12-14T10:00');
    expect(regra.verificar(cliente(), economico(), cruza, ocupados)).toContain('já está reservado');
    expect(regra.verificar(cliente(), economico(), encosta, ocupados)).toBeNull();
    expect(VeiculoDisponivel.livre(cruza, [])).toBe(true);
  });

  it('todas as regras são RegraDeReserva e um pedido válido passa em todas', () => {
    const regras: RegraDeReserva[] = todasAsRegras();
    expect(regras).toHaveLength(7);
    const problemas = regras
      .map((r) => r.verificar(cliente(), economico(), tresDias, []))
      .filter((p) => p !== null);
    expect(problemas).toEqual([]);
  });
});
