import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';
import { Locadora, LocadoraDados } from '../Locadora';

export class ArquivoDaLocadora {
  private _caminho: string;

  constructor(caminho: string) {
    this._caminho = caminho;
  }

  get caminho(): string {
    return this._caminho;
  }

  async salvar(locadora: Locadora): Promise<void> {
    await mkdir(dirname(this._caminho), { recursive: true });
    const texto = JSON.stringify(locadora.paraJSON(), null, 2);
    await writeFile(this._caminho, texto, 'utf-8');
  }

  async carregar(): Promise<Locadora> {
    const texto = await readFile(this._caminho, 'utf-8');
    const dados = JSON.parse(texto) as LocadoraDados;
    return Locadora.deJSON(dados);
  }
}
