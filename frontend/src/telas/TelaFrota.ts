import { Api } from '../Api';
import { Avisos } from '../Avisos';
import { emReais, km, seguro } from '../formato';
import { Categoria, NovoVeiculo, Veiculo } from '../tipos';
import { Tela } from './Tela';

const CATEGORIAS: Categoria[] = ['Econômico', 'SUV', 'Executivo', 'Moto'];

export class TelaFrota implements Tela {
  readonly titulo = 'Frota';
  readonly endereco = 'frota';
  private readonly api: Api;
  private readonly avisos: Avisos;
  private area!: HTMLElement;

  constructor(api: Api, avisos: Avisos) {
    this.api = api;
    this.avisos = avisos;
  }

  async mostrar(area: HTMLElement): Promise<void> {
    this.area = area;
    area.oninput = null;
    area.onclick = (evento) => this.aoClicar(evento);
    area.onsubmit = (evento) => this.cadastrar(evento);
    area.innerHTML = `<div class="cabecalho"><h1>Frota</h1></div><div class="cartao esqueleto alto"></div>`;
    await this.recarregar();
  }

  private async recarregar(): Promise<void> {
    try {
      this.desenhar(await this.api.veiculos());
    } catch (erro) {
      this.area.innerHTML = `<div class="cabecalho"><h1>Frota</h1></div><p class="vazio">Não deu para carregar a frota.</p>`;
      this.avisos.falha(erro);
    }
  }

  private desenhar(veiculos: Veiculo[]): void {
    const disponiveis = veiculos.filter((v) => !v.emManutencao).length;
    const grupos = CATEGORIAS.map((categoria) => this.grupo(veiculos.filter((v) => v.categoria === categoria))).join('');

    this.area.innerHTML = `
      <div class="cabecalho">
        <h1>Frota</h1>
        <p class="suave">${veiculos.length} veículos, ${disponiveis} fora da oficina</p>
      </div>
      <div class="duas-colunas">
        <div class="grupos">${grupos}</div>
        ${this.formulario()}
      </div>
    `;
  }

  private grupo(veiculos: Veiculo[]): string {
    if (veiculos.length === 0) return '';
    const v = veiculos[0];
    const franquia = v.franquiaKmPorDia === null
      ? 'km livre'
      : `${km(v.franquiaKmPorDia)} por dia, depois ${emReais(v.tarifaKmExcedente)} por km`;

    return `
      <section class="cartao grupo">
        <header class="grupo-topo">
          <h2>${v.categoria}</h2>
          <p class="regras-da-categoria">
            <span><strong>${emReais(v.tarifaDiaria)}</strong> por dia</span>
            <span>${franquia}</span>
            <span>CNH ${v.cnhExigida}, a partir de ${v.idadeMinima} anos</span>
          </p>
        </header>
        <ul class="veiculos">${veiculos.map((veiculo) => this.linha(veiculo)).join('')}</ul>
      </section>
    `;
  }

  private linha(v: Veiculo): string {
    const faltam = v.intervaloDeRevisaoKm - v.kmDesdeARevisao;
    const revisao = v.precisaDeRevisao
      ? `<span class="alerta">Revisão vencida</span>`
      : `<span class="suave">Revisão em ${km(faltam)}</span>`;
    const situacao = v.emManutencao
      ? `<span class="status status-manutencao">Na oficina</span>`
      : `<span class="status status-livre">Na frota</span>`;
    const botao = v.emManutencao
      ? `<button type="button" class="botao" data-acao="concluir" data-placa="${v.placa}">Concluir manutenção</button>`
      : `<button type="button" class="botao botao-discreto" data-acao="oficina" data-placa="${v.placa}">Mandar para a oficina</button>`;

    return `
      <li class="veiculo">
        <div>
          <strong>${seguro(v.modelo)} ${v.ano}</strong>
          <span class="placa">${v.placa}</span>
        </div>
        <div class="veiculo-km">
          <span>${km(v.quilometragem)}</span>
          ${revisao}
        </div>
        ${situacao}
        ${botao}
      </li>
    `;
  }

  private formulario(): string {
    return `
      <form class="cartao formulario lateral" id="novo-veiculo">
        <h2>Cadastrar veículo</h2>
        <label>Categoria
          <select name="categoria">${CATEGORIAS.map((c) => `<option>${c}</option>`).join('')}</select>
        </label>
        <label>Placa<input name="placa" required maxlength="7" placeholder="ABC1D23" autocomplete="off"></label>
        <label>Modelo<input name="modelo" required placeholder="Chevrolet Onix"></label>
        <div class="campos">
          <label>Ano<input type="number" name="ano" required min="1990" max="2100" value="${new Date().getFullYear()}"></label>
          <label>Quilometragem<input type="number" name="quilometragem" required min="0" value="0"></label>
        </div>
        <button type="submit" class="botao botao-principal largo">Cadastrar</button>
      </form>
    `;
  }

  private async aoClicar(evento: MouseEvent): Promise<void> {
    const alvo = (evento.target as HTMLElement).closest<HTMLButtonElement>('button[data-acao]');
    if (!alvo) return;
    const placa = alvo.dataset.placa!;
    alvo.disabled = true;
    try {
      if (alvo.dataset.acao === 'oficina') {
        await this.api.enviarParaManutencao(placa);
        this.avisos.sucesso(`${placa} foi para a oficina e sai das reservas`);
      } else {
        await this.api.concluirManutencao(placa);
        this.avisos.sucesso(`${placa} voltou para a frota com a revisão em dia`);
      }
      await this.recarregar();
    } catch (erro) {
      this.avisos.falha(erro);
      alvo.disabled = false;
    }
  }

  private async cadastrar(evento: SubmitEvent): Promise<void> {
    evento.preventDefault();
    const formulario = evento.target as HTMLFormElement;
    const campos = new FormData(formulario);
    const dados: NovoVeiculo = {
      categoria: String(campos.get('categoria')) as Categoria,
      placa: String(campos.get('placa')).toUpperCase(),
      modelo: String(campos.get('modelo')),
      ano: Number(campos.get('ano')),
      quilometragem: Number(campos.get('quilometragem')),
    };
    try {
      const veiculo = await this.api.cadastrarVeiculo(dados);
      this.avisos.sucesso(`${veiculo.descricao} cadastrado`);
      await this.recarregar();
    } catch (erro) {
      this.avisos.falha(erro);
    }
  }
}
