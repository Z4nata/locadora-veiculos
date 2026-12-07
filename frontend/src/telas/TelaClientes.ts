import { Api } from '../Api';
import { Avisos } from '../Avisos';
import { cpfFormatado, dataCurta, seguro } from '../formato';
import { CategoriaCnh, Cliente, NovoCliente } from '../tipos';
import { Tela } from './Tela';

const UM_DIA = 24 * 60 * 60 * 1000;

export class TelaClientes implements Tela {
  readonly titulo = 'Clientes';
  readonly endereco = 'clientes';
  private readonly api: Api;
  private readonly avisos: Avisos;
  private area!: HTMLElement;
  private bloqueando: string | null = null;

  constructor(api: Api, avisos: Avisos) {
    this.api = api;
    this.avisos = avisos;
  }

  async mostrar(area: HTMLElement): Promise<void> {
    this.area = area;
    this.bloqueando = null;
    area.oninput = null;
    area.onclick = (evento) => this.aoClicar(evento);
    area.onsubmit = (evento) => this.aoEnviar(evento);
    area.innerHTML = `<div class="cabecalho"><h1>Clientes</h1></div><div class="cartao esqueleto alto"></div>`;
    await this.recarregar();
  }

  private async recarregar(): Promise<void> {
    try {
      this.desenhar(await this.api.clientes());
    } catch (erro) {
      this.area.innerHTML = `<div class="cabecalho"><h1>Clientes</h1></div><p class="vazio">Não deu para carregar os clientes.</p>`;
      this.avisos.falha(erro);
    }
  }

  private desenhar(clientes: Cliente[]): void {
    const lista = clientes.length
      ? clientes.map((c) => this.linha(c)).join('')
      : `<li class="vazio">Nenhum cliente cadastrado. Use o formulário ao lado.</li>`;

    this.area.innerHTML = `
      <div class="cabecalho">
        <h1>Clientes</h1>
        <p class="suave">${clientes.length} cadastrados</p>
      </div>
      <div class="duas-colunas">
        <section class="cartao"><ul class="clientes">${lista}</ul></section>
        ${this.formulario()}
      </div>
    `;
  }

  private linha(c: Cliente): string {
    return `
      <li class="cliente">
        <div class="cliente-dados">
          <strong>${seguro(c.nome)}</strong>
          <span class="suave">CPF ${cpfFormatado(c.cpf)}, ${c.idade} anos</span>
        </div>
        <div class="cliente-cnh">
          <span>CNH ${c.categoriaCnh}</span>
          ${this.validade(c)}
        </div>
        ${this.situacao(c)}
      </li>
    `;
  }

  private validade(c: Cliente): string {
    if (!c.cnhValidaHoje) return `<span class="alerta">Vencida em ${dataCurta(c.validadeCnh)}</span>`;
    const dias = Math.ceil((new Date(c.validadeCnh).getTime() - Date.now()) / UM_DIA);
    if (dias <= 30) return `<span class="aviso-cnh">Vence em ${dias} ${dias === 1 ? 'dia' : 'dias'}</span>`;
    return `<span class="suave">Válida até ${dataCurta(c.validadeCnh)}</span>`;
  }

  private situacao(c: Cliente): string {
    if (this.bloqueando === c.cpf) {
      return `
        <form class="bloqueio" data-form="bloqueio" data-cpf="${c.cpf}">
          <label class="escondido" for="motivo-${c.cpf}">Motivo do bloqueio</label>
          <input id="motivo-${c.cpf}" name="motivo" placeholder="Motivo do bloqueio" required autofocus>
          <button type="submit" class="botao botao-perigo">Bloquear</button>
          <button type="button" class="botao botao-discreto" data-acao="fechar">Voltar</button>
        </form>
      `;
    }
    if (c.bloqueado) {
      return `
        <div class="cliente-situacao">
          <span class="status status-bloqueado" title="${seguro(c.motivoBloqueio ?? '')}">Bloqueado</span>
          <span class="motivo">${seguro(c.motivoBloqueio ?? '')}</span>
        </div>
        <button type="button" class="botao botao-discreto" data-acao="desbloquear" data-cpf="${c.cpf}">Desbloquear</button>
      `;
    }
    return `
      <div class="cliente-situacao"><span class="status status-livre">Liberado</span></div>
      <button type="button" class="botao botao-discreto" data-acao="bloquear" data-cpf="${c.cpf}">Bloquear</button>
    `;
  }

  private formulario(): string {
    return `
      <form class="cartao formulario lateral" data-form="cadastro">
        <h2>Cadastrar cliente</h2>
        <label>Nome<input name="nome" required autocomplete="off"></label>
        <label>CPF<input name="cpf" required inputmode="numeric" placeholder="000.000.000-00" autocomplete="off"></label>
        <label>Nascimento<input type="date" name="dataNascimento" required></label>
        <div class="campos">
          <label>CNH
            <select name="categoriaCnh">
              <option value="B">B (carro)</option>
              <option value="A">A (moto)</option>
              <option value="AB">AB (os dois)</option>
            </select>
          </label>
          <label>Validade<input type="date" name="validadeCnh" required></label>
        </div>
        <button type="submit" class="botao botao-principal largo">Cadastrar</button>
      </form>
    `;
  }

  private async aoClicar(evento: MouseEvent): Promise<void> {
    const alvo = (evento.target as HTMLElement).closest<HTMLButtonElement>('button[data-acao]');
    if (!alvo) return;
    const acao = alvo.dataset.acao;

    if (acao === 'bloquear' || acao === 'fechar') {
      this.bloqueando = acao === 'bloquear' ? alvo.dataset.cpf! : null;
      await this.recarregar();
      this.area.querySelector<HTMLInputElement>('input[name="motivo"]')?.focus();
      return;
    }

    try {
      const cliente = await this.api.desbloquear(alvo.dataset.cpf!);
      this.avisos.sucesso(`${cliente.nome} pode voltar a alugar`);
      await this.recarregar();
    } catch (erro) {
      this.avisos.falha(erro);
    }
  }

  private async aoEnviar(evento: SubmitEvent): Promise<void> {
    evento.preventDefault();
    const formulario = evento.target as HTMLFormElement;
    const campos = new FormData(formulario);

    try {
      if (formulario.dataset.form === 'bloqueio') {
        const cliente = await this.api.bloquear(formulario.dataset.cpf!, String(campos.get('motivo')));
        this.bloqueando = null;
        this.avisos.sucesso(`${cliente.nome} bloqueado`);
      } else {
        const dados: NovoCliente = {
          nome: String(campos.get('nome')),
          cpf: String(campos.get('cpf')),
          dataNascimento: `${campos.get('dataNascimento')}T00:00`,
          categoriaCnh: String(campos.get('categoriaCnh')) as CategoriaCnh,
          validadeCnh: `${campos.get('validadeCnh')}T00:00`,
        };
        const cliente = await this.api.cadastrarCliente(dados);
        this.avisos.sucesso(`${cliente.nome} cadastrado`);
      }
      await this.recarregar();
    } catch (erro) {
      this.avisos.falha(erro);
    }
  }
}
