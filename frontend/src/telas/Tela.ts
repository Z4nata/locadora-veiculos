export interface Tela {
  readonly titulo: string;
  readonly endereco: string;
  mostrar(area: HTMLElement): Promise<void>;
}
