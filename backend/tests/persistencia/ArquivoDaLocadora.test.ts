import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { Locadora } from '../../src/Locadora';
import { ArquivoDaLocadora } from '../../src/persistencia/ArquivoDaLocadora';
import { Motocicleta } from '../../src/veiculos/Motocicleta';
import { cliente, economico, moto, periodo } from '../ajudantes';

let pasta: string;

beforeEach(async () => {
  pasta = await mkdtemp(join(tmpdir(), 'locadora-'));
});

afterEach(async () => {
  await rm(pasta, { recursive: true, force: true });
});

describe('ArquivoDaLocadora', () => {
  it('salva e carrega a locadora inteira, criando a pasta se faltar', async () => {
    const locadora = new Locadora();
    locadora.cadastrarVeiculo(economico());
    locadora.cadastrarVeiculo(moto());
    locadora.cadastrarCliente(cliente());
    const l = locadora.reservar('52998224725', 'MOT4D44', periodo('2026-12-10T10:00', '2026-12-11T10:00'));

    const arquivo = new ArquivoDaLocadora(join(pasta, 'sub', 'locadora.json'));
    await arquivo.salvar(locadora);
    const carregada = await arquivo.carregar();

    expect(carregada.paraJSON()).toEqual(locadora.paraJSON());
    expect(carregada.buscarVeiculo('MOT4D44')).toBeInstanceOf(Motocicleta);
    expect(carregada.buscarLocacao(l.id).status).toBe('Reservada');
  });

  it('carregar um arquivo que não existe dá erro', async () => {
    await expect(new ArquivoDaLocadora(join(pasta, 'nada.json')).carregar()).rejects.toThrow();
  });
});
