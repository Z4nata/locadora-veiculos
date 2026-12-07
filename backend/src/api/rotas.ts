import express, { NextFunction, Request, Response } from 'express';
import { Cliente, CategoriaCnh } from '../clientes/Cliente';
import {
  ErroDeDominio,
  NaoEncontradoError,
  RegraVioladaError,
  TransicaoInvalidaError,
  ValorInvalidoError,
} from '../erros/ErroDeDominio';
import { Locadora } from '../Locadora';
import { criarVeiculo } from '../veiculos/criarVeiculo';
import { Campos, dataHora, numero, periodo, texto } from './entrada';
import { clienteParaTela, locacaoParaTela, veiculoParaTela } from './visoes';

export function criarApp(locadora: Locadora, salvar: () => Promise<void>, agora: () => Date = () => new Date()) {
  const app = express();
  app.use(express.json());

  const corpo = (req: Request): Campos => (req.body ?? {}) as Campos;
  const id = (req: Request): number => numero({ id: req.params.id }, 'id');

  app.get('/api/veiculos', (_req, res) => {
    res.json(locadora.veiculos.map(veiculoParaTela));
  });

  app.get('/api/veiculos/disponiveis', (req, res) => {
    res.json(locadora.veiculosDisponiveis(periodo(req.query as Campos)).map(veiculoParaTela));
  });

  app.post('/api/veiculos', async (req, res) => {
    const c = corpo(req);
    const quilometragem = numero(c, 'quilometragem');
    const veiculo = criarVeiculo({
      categoria: texto(c, 'categoria'),
      placa: texto(c, 'placa'),
      modelo: texto(c, 'modelo'),
      ano: numero(c, 'ano'),
      quilometragem,
      kmUltimaRevisao: quilometragem,
      emManutencao: false,
    });
    locadora.cadastrarVeiculo(veiculo);
    await salvar();
    res.status(201).json(veiculoParaTela(veiculo));
  });

  app.post('/api/veiculos/:placa/manutencao', async (req, res) => {
    locadora.enviarParaManutencao(req.params.placa);
    await salvar();
    res.json(veiculoParaTela(locadora.buscarVeiculo(req.params.placa)));
  });

  app.post('/api/veiculos/:placa/manutencao/conclusao', async (req, res) => {
    locadora.concluirManutencao(req.params.placa);
    await salvar();
    res.json(veiculoParaTela(locadora.buscarVeiculo(req.params.placa)));
  });

  app.get('/api/clientes', (_req, res) => {
    res.json(locadora.clientes.map((c) => clienteParaTela(c, agora())));
  });

  app.post('/api/clientes', async (req, res) => {
    const c = corpo(req);
    const cliente = new Cliente(
      texto(c, 'nome'),
      texto(c, 'cpf'),
      dataHora(c, 'dataNascimento'),
      texto(c, 'categoriaCnh') as CategoriaCnh,
      dataHora(c, 'validadeCnh'),
    );
    locadora.cadastrarCliente(cliente);
    await salvar();
    res.status(201).json(clienteParaTela(cliente, agora()));
  });

  app.post('/api/clientes/:cpf/bloqueio', async (req, res) => {
    const cliente = locadora.buscarCliente(req.params.cpf);
    cliente.bloquear(texto(corpo(req), 'motivo'));
    await salvar();
    res.json(clienteParaTela(cliente, agora()));
  });

  app.delete('/api/clientes/:cpf/bloqueio', async (req, res) => {
    const cliente = locadora.buscarCliente(req.params.cpf);
    cliente.desbloquear();
    await salvar();
    res.json(clienteParaTela(cliente, agora()));
  });

  app.get('/api/locacoes', (_req, res) => {
    res.json(locadora.locacoes.reverse().map(locacaoParaTela));
  });

  app.get('/api/locacoes/:id', (req, res) => {
    res.json(locacaoParaTela(locadora.buscarLocacao(id(req))));
  });

  app.post('/api/locacoes/cotacao', (req, res) => {
    const c = corpo(req);
    res.json(locadora.cotar(texto(c, 'cpf'), texto(c, 'placa'), periodo(c)));
  });

  app.post('/api/locacoes', async (req, res) => {
    const c = corpo(req);
    const locacao = locadora.reservar(texto(c, 'cpf'), texto(c, 'placa'), periodo(c));
    await salvar();
    res.status(201).json(locacaoParaTela(locacao));
  });

  app.post('/api/locacoes/:id/retirada', async (req, res) => {
    const c = corpo(req);
    locadora.retirar(id(req), dataHora(c, 'dataHora'), numero(c, 'tanque'));
    await salvar();
    res.json(locacaoParaTela(locadora.buscarLocacao(id(req))));
  });

  app.post('/api/locacoes/:id/devolucao/previa', (req, res) => {
    const c = corpo(req);
    const locacao = locadora.buscarLocacao(id(req));
    const fechamento = locacao.simularDevolucao(dataHora(c, 'dataHora'), numero(c, 'km'), numero(c, 'tanque'));
    res.json({ valorPrevisto: locacao.valorPrevisto(), ...fechamento });
  });

  app.post('/api/locacoes/:id/devolucao', async (req, res) => {
    const c = corpo(req);
    locadora.devolver(id(req), dataHora(c, 'dataHora'), numero(c, 'km'), numero(c, 'tanque'));
    await salvar();
    res.json(locacaoParaTela(locadora.buscarLocacao(id(req))));
  });

  app.post('/api/locacoes/:id/cancelamento', async (req, res) => {
    locadora.cancelar(id(req), dataHora(corpo(req), 'dataHora'));
    await salvar();
    res.json(locacaoParaTela(locadora.buscarLocacao(id(req))));
  });

  app.use('/api', (_req, res) => {
    res.status(404).json({ erro: 'NaoEncontradoError', mensagem: 'Endereço da API não existe' });
  });

  app.use((erro: unknown, _req: Request, res: Response, _next: NextFunction) => {
    if (erro instanceof ErroDeDominio) {
      res.status(statusDoErro(erro)).json({ erro: erro.name, mensagem: erro.message });
      return;
    }
    if (erro instanceof SyntaxError) {
      res.status(400).json({ erro: 'JSON inválido', mensagem: 'O corpo do pedido não é um JSON válido' });
      return;
    }
    console.error(erro);
    res.status(500).json({ erro: 'Erro interno', mensagem: 'Algo deu errado no servidor' });
  });

  return app;
}

function statusDoErro(erro: ErroDeDominio): number {
  if (erro instanceof NaoEncontradoError) return 404;
  if (erro instanceof TransicaoInvalidaError) return 409;
  if (erro instanceof RegraVioladaError || erro instanceof ValorInvalidoError) return 422;
  return 400;
}
