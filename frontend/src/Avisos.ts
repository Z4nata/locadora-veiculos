import { ErroDaApi } from './Api';

export class Avisos {
  private readonly caixa: HTMLElement;

  constructor(caixa: HTMLElement) {
    this.caixa = caixa;
  }

  sucesso(texto: string): void {
    this.mostrar(texto, 'sucesso');
  }

  erro(texto: string): void {
    this.mostrar(texto, 'erro');
  }

  falha(erro: unknown): void {
    if (erro instanceof ErroDaApi) {
      this.erro(erro.message);
    } else {
      console.error(erro);
      this.erro('Algo deu errado na tela');
    }
  }

  private mostrar(texto: string, tipo: 'sucesso' | 'erro'): void {
    const aviso = document.createElement('div');
    aviso.className = `aviso aviso-${tipo}`;
    aviso.textContent = texto;
    this.caixa.append(aviso);
    setTimeout(() => {
      aviso.classList.add('saindo');
      aviso.addEventListener('animationend', () => aviso.remove());
    }, 4500);
  }
}
