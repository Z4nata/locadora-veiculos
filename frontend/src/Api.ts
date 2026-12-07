import type {
  Cliente,
  Cotacao,
  DadosDaDevolucao,
  Locacao,
  NovoCliente,
  NovoVeiculo,
  PedidoDeReserva,
  PreviaDaDevolucao,
  Veiculo,
} from './tipos';

export class ErroDaApi extends Error {
  readonly tipo: string;
  readonly status: number;

  constructor(tipo: string, mensagem: string, status: number) {
    super(mensagem);
    this.tipo = tipo;
    this.status = status;
  }
}

export class Api {
  private readonly base: string;

  constructor(base = '/api') {
    this.base = base;
  }

  veiculos(): Promise<Veiculo[]> {
    return this.pedir('/veiculos');
  }

  cadastrarVeiculo(dados: NovoVeiculo): Promise<Veiculo> {
    return this.pedir('/veiculos', 'POST', dados);
  }

  enviarParaManutencao(placa: string): Promise<Veiculo> {
    return this.pedir(`/veiculos/${placa}/manutencao`, 'POST');
  }

  concluirManutencao(placa: string): Promise<Veiculo> {
    return this.pedir(`/veiculos/${placa}/manutencao/conclusao`, 'POST');
  }

  clientes(): Promise<Cliente[]> {
    return this.pedir('/clientes');
  }

  cadastrarCliente(dados: NovoCliente): Promise<Cliente> {
    return this.pedir('/clientes', 'POST', dados);
  }

  bloquear(cpf: string, motivo: string): Promise<Cliente> {
    return this.pedir(`/clientes/${cpf}/bloqueio`, 'POST', { motivo });
  }

  desbloquear(cpf: string): Promise<Cliente> {
    return this.pedir(`/clientes/${cpf}/bloqueio`, 'DELETE');
  }

  locacoes(): Promise<Locacao[]> {
    return this.pedir('/locacoes');
  }

  cotar(pedido: PedidoDeReserva): Promise<Cotacao> {
    return this.pedir('/locacoes/cotacao', 'POST', pedido);
  }

  reservar(pedido: PedidoDeReserva): Promise<Locacao> {
    return this.pedir('/locacoes', 'POST', pedido);
  }

  retirar(id: number, dataHora: string, tanque: number): Promise<Locacao> {
    return this.pedir(`/locacoes/${id}/retirada`, 'POST', { dataHora, tanque });
  }

  previaDaDevolucao(id: number, dados: DadosDaDevolucao): Promise<PreviaDaDevolucao> {
    return this.pedir(`/locacoes/${id}/devolucao/previa`, 'POST', dados);
  }

  devolver(id: number, dados: DadosDaDevolucao): Promise<Locacao> {
    return this.pedir(`/locacoes/${id}/devolucao`, 'POST', dados);
  }

  cancelar(id: number, dataHora: string): Promise<Locacao> {
    return this.pedir(`/locacoes/${id}/cancelamento`, 'POST', { dataHora });
  }

  private async pedir<T>(caminho: string, metodo = 'GET', corpo?: object): Promise<T> {
    let resposta: Response;
    try {
      resposta = await fetch(this.base + caminho, {
        method: metodo,
        headers: corpo ? { 'Content-Type': 'application/json' } : undefined,
        body: corpo ? JSON.stringify(corpo) : undefined,
      });
    } catch {
      throw new ErroDaApi('SemConexao', 'Não foi possível falar com a API', 0);
    }

    const dados = await resposta.json().catch(() => null);
    if (!resposta.ok) {
      if (dados === null) {
        throw new ErroDaApi('SemConexao', 'A API não respondeu. Ela está rodando na porta 3333?', resposta.status);
      }
      throw new ErroDaApi(dados.erro, dados.mensagem, resposta.status);
    }
    return dados as T;
  }
}
