import { adiar } from '../adiar';
import { Api } from '../Api';
import { Avisos } from '../Avisos';
import { dataEHora, emReais, km, paraCampoDeData, seguro } from '../formato';
import { DadosDaDevolucao, Locacao, StatusLocacao } from '../tipos';
import { Tela } from './Tela';

type Filtro = StatusLocacao | 'Todas';
type Painel = { id: number; acao: 'retirada' | 'devolucao' | 'cancelamento' } | null;

const FILTROS: Filtro[] = ['Todas', 'Reservada', 'Em andamento', 'Finalizada', 'Cancelada'];

export class TelaLocacoes implements Tela {
  readonly titulo = 'Locações';
  readonly endereco = 'locacoes';
  private readonly api: Api;
  private readonly avisos: Avisos;
  private area!: HTMLElement;
  private locacoes: Locacao[] = [];
  private filtro: Filtro = 'Todas';
  private painel: Painel = null;
  private pedidoDePrevia = 0;
  private readonly atualizarPreviaDepois = adiar(() => this.atualizarPrevia());

  constructor(api: Api, avisos: Avisos) {
    this.api = api;
    this.avisos = avisos;
  }

  async mostrar(area: HTMLElement): Promise<void> {
    this.area = area;
    this.painel = null;
    this.filtro = 'Todas';
    area.innerHTML = this.esqueleto();
    area.onclick = (evento) => this.aoClicar(evento);
    area.onsubmit = (evento) => this.aoEnviar(evento);
    area.oninput = (evento) => this.aoDigitar(evento);
    await this.recarregar();
  }

  private async recarregar(): Promise<void> {
    try {
      this.locacoes = await this.api.locacoes();
      this.desenhar();
    } catch (erro) {
      this.area.innerHTML = this.cabecalho() + `<p class="vazio">Não deu para carregar as locações.</p>`;
      this.avisos.falha(erro);
    }
  }

  private desenhar(): void {
    const visiveis = this.locacoes.filter((l) => this.filtro === 'Todas' || l.status === this.filtro);
    const lista = visiveis.length
      ? visiveis.map((l) => this.cartao(l)).join('')
      : `<p class="vazio">Nenhuma locação ${this.filtro === 'Todas' ? 'ainda' : `com status ${this.filtro.toLowerCase()}`}.</p>`;

    this.area.innerHTML = `
      ${this.cabecalho()}
      <div class="filtros" role="group" aria-label="Filtrar por status">
        ${FILTROS.map((f) => this.botaoDeFiltro(f)).join('')}
      </div>
      <div class="lista-locacoes">${lista}</div>
    `;

    if (this.painel?.acao === 'devolucao') this.atualizarPrevia();
  }

  private cabecalho(): string {
    return `
      <div class="cabecalho">
        <h1>Locações</h1>
        <a class="botao botao-principal" href="#nova">Nova locação</a>
      </div>
    `;
  }

  private botaoDeFiltro(filtro: Filtro): string {
    const quantidade =
      filtro === 'Todas' ? this.locacoes.length : this.locacoes.filter((l) => l.status === filtro).length;
    return `
      <button type="button" class="filtro" data-filtro="${filtro}" aria-pressed="${filtro === this.filtro}">
        ${filtro} <span class="contagem">${quantidade}</span>
      </button>
    `;
  }

  private cartao(l: Locacao): string {
    const aberto = this.painel?.id === l.id;
    return `
      <article class="cartao locacao ${aberto ? 'aberto' : ''}">
        <div class="locacao-topo">
          <span class="status status-${this.classeDoStatus(l.status)}">${l.status}</span>
          <span class="numero">#${l.id}</span>
        </div>
        <div class="locacao-corpo">
          <div>
            <h3>${seguro(l.veiculo.descricao)}</h3>
            <p class="suave">${seguro(l.cliente.nome)}</p>
            <p class="periodo">${dataEHora(l.inicio)} até ${dataEHora(l.fim)} <span class="suave">(${l.diarias} ${l.diarias === 1 ? 'diária' : 'diárias'})</span></p>
          </div>
          ${this.valores(l)}
        </div>
        ${this.historico(l)}
        ${aberto ? this.formulario(l) : this.acoes(l)}
      </article>
    `;
  }

  private valores(l: Locacao): string {
    if (l.status === 'Cancelada') {
      return `<div class="valor"><span class="rotulo">Multa</span><strong>${emReais(l.multaCancelamento)}</strong></div>`;
    }
    if (l.status === 'Finalizada') {
      return `<div class="valor"><span class="rotulo">Total cobrado</span><strong>${emReais(l.valorTotal)}</strong></div>`;
    }
    const desconto = l.desconto > 0 ? `<span class="desconto">10% de desconto: -${emReais(l.desconto)}</span>` : '';
    return `<div class="valor"><span class="rotulo">Previsto</span><strong>${emReais(l.valorPrevisto)}</strong>${desconto}</div>`;
  }

  private historico(l: Locacao): string {
    const linhas: string[] = [];
    if (l.retirada) {
      linhas.push(`<li>Retirado em ${dataEHora(l.retirada.dataHora)} com ${km(l.retirada.km)} e tanque ${l.retirada.tanque}/8</li>`);
    }
    if (l.devolucao) {
      linhas.push(`<li>Devolvido em ${dataEHora(l.devolucao.dataHora)} com ${km(l.devolucao.km)} e tanque ${l.devolucao.tanque}/8</li>`);
    }
    for (const cobranca of l.cobrancasExtras) {
      linhas.push(`<li class="cobranca">${seguro(cobranca.descricao)}<span>${emReais(cobranca.valor)}</span></li>`);
    }
    return linhas.length ? `<ul class="historico">${linhas.join('')}</ul>` : '';
  }

  private acoes(l: Locacao): string {
    if (l.status === 'Reservada') {
      return `
        <div class="acoes">
          <button type="button" class="botao" data-acao="abrir-retirada" data-id="${l.id}">Registrar retirada</button>
          <button type="button" class="botao botao-discreto" data-acao="abrir-cancelamento" data-id="${l.id}">Cancelar reserva</button>
        </div>
      `;
    }
    if (l.status === 'Em andamento') {
      return `
        <div class="acoes">
          <button type="button" class="botao" data-acao="abrir-devolucao" data-id="${l.id}">Registrar devolução</button>
        </div>
      `;
    }
    return '';
  }

  private formulario(l: Locacao): string {
    if (this.painel?.acao === 'cancelamento') {
      return `
        <form class="painel painel-perigo" data-form="cancelamento" data-id="${l.id}">
          <p>Se faltar menos de 24 horas para a retirada, a reserva é cancelada com multa de uma diária. Antes disso, sai sem custo.</p>
          <div class="acoes">
            <button type="submit" class="botao botao-perigo">Cancelar reserva</button>
            <button type="button" class="botao botao-discreto" data-acao="fechar">Manter reserva</button>
          </div>
        </form>
      `;
    }
    if (this.painel?.acao === 'retirada') {
      return `
        <form class="painel" data-form="retirada" data-id="${l.id}">
          <div class="campos">
            <label>Data e hora da retirada<input type="datetime-local" name="dataHora" value="${paraCampoDeData(new Date(l.inicio))}" required></label>
            <label>Tanque na saída${this.seletorDeTanque(8)}</label>
          </div>
          <div class="acoes">
            <button type="submit" class="botao botao-principal">Confirmar retirada</button>
            <button type="button" class="botao botao-discreto" data-acao="fechar">Voltar</button>
          </div>
        </form>
      `;
    }
    const retirada = l.retirada!;
    return `
      <form class="painel" data-form="devolucao" data-id="${l.id}">
        <div class="campos">
          <label>Data e hora da devolução<input type="datetime-local" name="dataHora" value="${paraCampoDeData(new Date(l.fim))}" required></label>
          <label>Quilometragem no painel<input type="number" name="km" min="${retirada.km}" value="${retirada.km}" required></label>
          <label>Tanque na volta${this.seletorDeTanque(retirada.tanque)}</label>
        </div>
        <div class="previa" id="previa" aria-live="polite"><p class="suave">Calculando o fechamento...</p></div>
        <div class="acoes">
          <button type="submit" class="botao botao-principal">Confirmar devolução</button>
          <button type="button" class="botao botao-discreto" data-acao="fechar">Voltar</button>
        </div>
      </form>
    `;
  }

  private seletorDeTanque(selecionado: number): string {
    const opcoes = Array.from({ length: 9 }, (_, i) => 8 - i)
      .map((n) => `<option value="${n}" ${n === selecionado ? 'selected' : ''}>${n === 8 ? 'Cheio (8/8)' : n === 0 ? 'Vazio (0/8)' : `${n}/8`}</option>`)
      .join('');
    return `<select name="tanque">${opcoes}</select>`;
  }

  private async atualizarPrevia(): Promise<void> {
    const formulario = this.area.querySelector<HTMLFormElement>('form[data-form="devolucao"]');
    const caixa = this.area.querySelector<HTMLElement>('#previa');
    if (!formulario || !caixa) return;

    const numeroDoPedido = ++this.pedidoDePrevia;
    try {
      const previa = await this.api.previaDaDevolucao(Number(formulario.dataset.id), this.dadosDaDevolucao(formulario));
      if (numeroDoPedido !== this.pedidoDePrevia) return;
      const cobrancas = previa.cobrancas.length
        ? previa.cobrancas.map((c) => `<li>${seguro(c.descricao)}<span>${emReais(c.valor)}</span></li>`).join('')
        : `<li class="suave">Sem cobranças extras: no prazo, dentro da franquia e com o tanque igual.</li>`;
      caixa.innerHTML = `
        <ul class="contas">
          <li>Diárias previstas<span>${emReais(previa.valorPrevisto)}</span></li>
          ${cobrancas}
          <li class="total">Total a cobrar<span>${emReais(previa.total)}</span></li>
        </ul>
      `;
    } catch (erro) {
      if (numeroDoPedido !== this.pedidoDePrevia) return;
      caixa.innerHTML = `<p class="problema">${seguro(erro instanceof Error ? erro.message : 'Não deu para calcular')}</p>`;
    }
  }

  private dadosDaDevolucao(formulario: HTMLFormElement): DadosDaDevolucao {
    const campos = new FormData(formulario);
    return {
      dataHora: String(campos.get('dataHora')),
      km: Number(campos.get('km')),
      tanque: Number(campos.get('tanque')),
    };
  }

  private aoClicar(evento: MouseEvent): void {
    const alvo = (evento.target as HTMLElement).closest<HTMLElement>('[data-acao], [data-filtro]');
    if (!alvo) return;

    if (alvo.dataset.filtro) {
      this.filtro = alvo.dataset.filtro as Filtro;
      this.painel = null;
      this.desenhar();
      return;
    }

    const id = Number(alvo.dataset.id);
    switch (alvo.dataset.acao) {
      case 'abrir-retirada':
        this.painel = { id, acao: 'retirada' };
        this.desenhar();
        break;
      case 'abrir-devolucao':
        this.painel = { id, acao: 'devolucao' };
        this.desenhar();
        break;
      case 'fechar':
        this.painel = null;
        this.desenhar();
        break;
      case 'abrir-cancelamento':
        this.painel = { id, acao: 'cancelamento' };
        this.desenhar();
        break;
    }
  }

  private aoDigitar(evento: Event): void {
    const formulario = (evento.target as HTMLElement).closest('form');
    if (formulario?.dataset.form === 'devolucao') this.atualizarPreviaDepois();
  }

  private async aoEnviar(evento: SubmitEvent): Promise<void> {
    evento.preventDefault();
    const formulario = evento.target as HTMLFormElement;
    const id = Number(formulario.dataset.id);
    const botao = formulario.querySelector<HTMLButtonElement>('button[type="submit"]')!;
    botao.disabled = true;

    try {
      if (formulario.dataset.form === 'cancelamento') {
        const locacao = await this.api.cancelar(id, paraCampoDeData(new Date()));
        this.avisos.sucesso(
          locacao.multaCancelamento > 0
            ? `Reserva #${id} cancelada com multa de ${emReais(locacao.multaCancelamento)}`
            : `Reserva #${id} cancelada sem multa`,
        );
      } else if (formulario.dataset.form === 'retirada') {
        const campos = new FormData(formulario);
        await this.api.retirar(id, String(campos.get('dataHora')), Number(campos.get('tanque')));
        this.avisos.sucesso(`Locação #${id} em andamento`);
      } else {
        const locacao = await this.api.devolver(id, this.dadosDaDevolucao(formulario));
        this.avisos.sucesso(`Locação #${id} finalizada. Total: ${emReais(locacao.valorTotal)}`);
      }
      this.painel = null;
      await this.recarregar();
    } catch (erro) {
      this.avisos.falha(erro);
      botao.disabled = false;
    }
  }

  private classeDoStatus(status: StatusLocacao): string {
    return status.toLowerCase().replace(' ', '-');
  }

  private esqueleto(): string {
    return `${this.cabecalho()}<div class="lista-locacoes">${'<div class="cartao esqueleto"></div>'.repeat(4)}</div>`;
  }
}
