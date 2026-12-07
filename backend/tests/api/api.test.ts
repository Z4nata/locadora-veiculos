import { Server } from 'node:http';
import { AddressInfo } from 'node:net';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { criarDadosIniciais } from '../../src/api/dadosIniciais';
import { criarApp } from '../../src/api/rotas';
import { Locadora } from '../../src/Locadora';

const agora = new Date('2026-12-07T12:00');
let locadora: Locadora;
let servidor: Server;
let base: string;
let salvamentos = 0;

beforeAll(async () => {
  locadora = criarDadosIniciais(agora);
  const app = criarApp(locadora, async () => { salvamentos++; }, () => agora);
  servidor = app.listen(0);
  await new Promise((pronto) => servidor.once('listening', pronto));
  base = `http://localhost:${(servidor.address() as AddressInfo).port}/api`;
});

afterAll(() => {
  servidor.close();
});

async function pedir(caminho: string, metodo = 'GET', corpo?: object) {
  const resposta = await fetch(base + caminho, {
    method: metodo,
    headers: { 'Content-Type': 'application/json' },
    body: corpo ? JSON.stringify(corpo) : undefined,
  });
  const json: any = await resposta.json();
  return { status: resposta.status, json };
}

describe('API', () => {
  it('lista a frota com as regras de cada categoria', async () => {
    const { status, json } = await pedir('/veiculos');
    expect(status).toBe(200);
    expect(json).toHaveLength(9);
    expect(json.find((v: { placa: string }) => v.placa === 'MTO6B85')).toMatchObject({
      categoria: 'Moto',
      tarifaDiaria: 90,
      cnhExigida: 'A',
    });
  });

  it('a cotação traz o preço e as regras que falharam, sem reservar', async () => {
    const antes = locadora.locacoes.length;
    const { status, json } = await pedir('/locacoes/cotacao', 'POST', {
      cpf: '98765432100',
      placa: 'SUV9E77',
      inicio: '2026-12-20T10:00',
      fim: '2026-12-22T10:00',
    });
    expect(status).toBe(200);
    expect(json.valorPrevisto).toBe(440);
    expect(json.problemas).toEqual(['SUV exige CNH B, e a de Carla Dias é A']);
    expect(locadora.locacoes).toHaveLength(antes);
  });

  it('reserva recusada pelas regras responde 422', async () => {
    const { status, json } = await pedir('/locacoes', 'POST', {
      cpf: '32165498711',
      placa: 'QPK7H31',
      inicio: '2026-12-20T10:00',
      fim: '2026-12-22T10:00',
    });
    expect(status).toBe(422);
    expect(json.erro).toBe('RegraVioladaError');
    expect(json.mensagem).toContain('bloqueado');
  });

  it('reserva, retira, mostra a prévia e devolve', async () => {
    const salvos = salvamentos;
    const reserva = await pedir('/locacoes', 'POST', {
      cpf: '52998224725',
      placa: 'QPK7H31',
      inicio: '2026-12-20T10:00',
      fim: '2026-12-23T10:00',
    });
    expect(reserva.status).toBe(201);
    const id = reserva.json.id;

    const retirada = await pedir(`/locacoes/${id}/retirada`, 'POST', { dataHora: '2026-12-20T10:00', tanque: 8 });
    expect(retirada.json.status).toBe('Em andamento');

    const devolucao = { dataHora: '2026-12-23T13:00', km: 43100, tanque: 5 };
    const previa = await pedir(`/locacoes/${id}/devolucao/previa`, 'POST', devolucao);
    expect(previa.json.total).toBe(754);
    expect(locadora.buscarLocacao(id).status).toBe('Em andamento');

    const final = await pedir(`/locacoes/${id}/devolucao`, 'POST', devolucao);
    expect(final.json.status).toBe('Finalizada');
    expect(final.json.valorTotal).toBe(754);
    expect(salvamentos).toBe(salvos + 3);
  });

  it('operação fora de hora responde 409 e o que não existe responde 404', async () => {
    const reservada = locadora.locacoes.find((l) => l.status === 'Reservada')!;
    const fora = await pedir(`/locacoes/${reservada.id}/devolucao`, 'POST', { dataHora: '2026-12-23T13:00', km: 1, tanque: 8 });
    expect(fora.status).toBe(409);
    expect((await pedir('/locacoes/999')).status).toBe(404);
    expect((await pedir('/veiculos/ZZZ0000/manutencao', 'POST')).status).toBe(404);
  });

  it('dado faltando ou inválido responde 422', async () => {
    const semCampo = await pedir('/clientes', 'POST', { nome: 'Fulano' });
    expect(semCampo.status).toBe(422);
    expect(semCampo.json.mensagem).toContain('cpf');
  });
});
