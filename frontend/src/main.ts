import '@fontsource-variable/schibsted-grotesk';
import './estilo.css';
import { Api } from './Api';
import { Avisos } from './Avisos';
import { Tela } from './telas/Tela';
import { TelaClientes } from './telas/TelaClientes';
import { TelaFrota } from './telas/TelaFrota';
import { TelaLocacoes } from './telas/TelaLocacoes';
import { TelaNovaLocacao } from './telas/TelaNovaLocacao';

const area = document.querySelector<HTMLElement>('#area')!;
const abas = document.querySelector<HTMLElement>('#abas')!;
const api = new Api();
const avisos = new Avisos(document.querySelector<HTMLElement>('#avisos')!);

const telas: Tela[] = [
  new TelaLocacoes(api, avisos),
  new TelaNovaLocacao(api, avisos, () => abrir('locacoes')),
  new TelaFrota(api, avisos),
  new TelaClientes(api, avisos),
];

for (const tela of telas) {
  const botao = document.createElement('a');
  botao.href = `#${tela.endereco}`;
  botao.textContent = tela.titulo;
  botao.dataset.endereco = tela.endereco;
  abas.append(botao);
}

function abrir(endereco: string): void {
  if (location.hash !== `#${endereco}`) {
    location.hash = endereco;
    return;
  }
  const tela = telas.find((t) => t.endereco === endereco) ?? telas[0];
  for (const botao of abas.querySelectorAll<HTMLElement>('a')) {
    botao.toggleAttribute('aria-current', botao.dataset.endereco === tela.endereco);
  }
  document.title = `${tela.titulo} | CarRent`;
  tela.mostrar(area).catch((erro) => avisos.falha(erro));
}

window.addEventListener('hashchange', () => abrir(location.hash.slice(1)));
abrir(location.hash.slice(1) || telas[0].endereco);
