import { adiar } from '../adiar';
import { Api } from '../Api';
import { Avisos } from '../Avisos';
import { emReais, paraCampoDeData, seguro } from '../formato';
import { Categoria, Cliente, Cotacao, PedidoDeReserva, Veiculo } from '../tipos';
import { Tela } from './Tela';

const CATEGORIAS: Categoria[] = ['Econômico', 'SUV', 'Executivo', 'Moto'];

export class TelaNovaLocacao implements Tela {
  readonly titulo = 'Nova locação';
  readonly endereco = 'nova';
  private readonly api: Api;
  private readonly avisos: Avisos;
  private readonly aoReservar: () => void;
  private area!: HTMLElement;
  private pedidoDeCotacao = 0;
  private podeReservar = false;
  private readonly cotarDepois = adiar(() => this.cotar(), 200);

  constructor(api: Api, avisos: Avisos, aoReservar: () => void) {
    this.api = api;
    this.avisos = avisos;
    this.aoReservar = aoReservar;
  }

  async mostrar(area: HTMLElement): Promise<void> {
    this.area = area;
    area.onclick = null;
    area.oninput = null;
    area.onsubmit = null;
    area.innerHTML = `<div class="cabecalho"><h1>Nova locação</h1></div><div class="cartao esqueleto alto"></div>`;

    try {
      const [clientes, veiculos] = await Promise.all([this.api.clientes(), this.api.veiculos()]);
      this.desenhar(clientes, veiculos);
    } catch (erro) {
      area.innerHTML = `<div class="cabecalho"><h1>Nova locação</h1></div><p class="vazio">Não deu para carregar clientes e veículos.</p>`;
      this.avisos.falha(erro);
      return;
    }
    area.oninput = () => this.cotarDepois();
    area.onsubmit = (evento) => this.reservar(evento);
    await this.cotar();
  }

  private desenhar(clientes: Cliente[], veiculos: Veiculo[]): void {
    const amanha = new Date();
    amanha.setDate(amanha.getDate() + 1);
    amanha.setHours(10, 0, 0, 0);
    const depois = new Date(amanha);
    depois.setDate(depois.getDate() + 3);

    this.area.innerHTML = `
      <div class="cabecalho">
        <h1>Nova locação</h1>
      </div>
      <form class="nova-locacao" id="reserva">
        <div class="cartao formulario">
          <label>Cliente
            <select name="cpf" required>
              ${clientes.map((c) => `<option value="${c.cpf}">${seguro(c.nome)} (CNH ${c.categoriaCnh}, ${c.idade} anos)${c.bloqueado ? ' bloqueado' : ''}</option>`).join('')}
            </select>
          </label>
          <label>Veículo
            <select name="placa" required>${this.opcoesDeVeiculo(veiculos)}</select>
          </label>
          <div class="campos">
            <label>Retirada<input type="datetime-local" name="inicio" value="${paraCampoDeData(amanha)}" required></label>
            <label>Devolução<input type="datetime-local" name="fim" value="${paraCampoDeData(depois)}" required></label>
          </div>
          <p class="ajuda">Uma diária a cada 24 horas, com 1 hora de tolerância. A partir de 7 diárias, 10% de desconto.</p>
        </div>
        <aside class="cartao cotacao" id="cotacao" aria-live="polite"></aside>
      </form>
    `;
  }

  private opcoesDeVeiculo(veiculos: Veiculo[]): string {
    return CATEGORIAS.map((categoria) => {
      const daCategoria = veiculos.filter((v) => v.categoria === categoria);
      if (daCategoria.length === 0) return '';
      const opcoes = daCategoria
        .map((v) => `<option value="${v.placa}">${seguro(v.modelo)} ${v.ano} (${v.placa})${v.emManutencao ? ' em manutenção' : ''}</option>`)
        .join('');
      return `<optgroup label="${categoria}: ${emReais(daCategoria[0].tarifaDiaria)} por dia">${opcoes}</optgroup>`;
    }).join('');
  }

  private pedido(): PedidoDeReserva {
    const campos = new FormData(this.area.querySelector<HTMLFormElement>('#reserva')!);
    return {
      cpf: String(campos.get('cpf')),
      placa: String(campos.get('placa')),
      inicio: String(campos.get('inicio')),
      fim: String(campos.get('fim')),
    };
  }

  private async cotar(): Promise<void> {
    const caixa = this.area.querySelector<HTMLElement>('#cotacao');
    if (!caixa) return;
    const numeroDoPedido = ++this.pedidoDeCotacao;
    caixa.classList.add('atualizando');

    try {
      const cotacao = await this.api.cotar(this.pedido());
      if (numeroDoPedido !== this.pedidoDeCotacao) return;
      this.podeReservar = cotacao.problemas.length === 0;
      caixa.innerHTML = this.desenharCotacao(cotacao);
    } catch (erro) {
      if (numeroDoPedido !== this.pedidoDeCotacao) return;
      this.podeReservar = false;
      caixa.innerHTML = `
        <h2>Cotação</h2>
        <ul class="problemas"><li>${seguro(erro instanceof Error ? erro.message : 'Não deu para cotar')}</li></ul>
        <button type="submit" class="botao botao-principal largo" disabled>Reservar</button>
      `;
    }
    caixa.classList.remove('atualizando');
  }

  private desenharCotacao(c: Cotacao): string {
    const desconto = c.desconto > 0 ? `<li>Desconto de 10%<span>-${emReais(c.desconto)}</span></li>` : '';
    const regras = c.problemas.length
      ? `<p class="rotulo-regras">Por que não dá para reservar</p><ul class="problemas">${c.problemas.map((p) => `<li>${seguro(p)}</li>`).join('')}</ul>`
      : `<p class="aprovado">Todas as regras de reserva foram atendidas.</p>`;

    return `
      <h2>Cotação</h2>
      <ul class="contas">
        <li>${c.diarias} ${c.diarias === 1 ? 'diária' : 'diárias'}<span>${emReais(c.valorDasDiarias)}</span></li>
        ${desconto}
        <li class="total">Valor previsto<span>${emReais(c.valorPrevisto)}</span></li>
      </ul>
      ${regras}
      <button type="submit" class="botao botao-principal largo" ${c.problemas.length ? 'disabled' : ''}>Reservar</button>
    `;
  }

  private async reservar(evento: SubmitEvent): Promise<void> {
    evento.preventDefault();
    if (!this.podeReservar) return;
    const botao = this.area.querySelector<HTMLButtonElement>('#cotacao button')!;
    botao.disabled = true;
    try {
      const locacao = await this.api.reservar(this.pedido());
      this.avisos.sucesso(`Reserva #${locacao.id} criada para ${locacao.cliente.nome}`);
      this.aoReservar();
    } catch (erro) {
      this.avisos.falha(erro);
      botao.disabled = false;
    }
  }
}
