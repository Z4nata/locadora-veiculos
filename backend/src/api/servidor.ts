import { Locadora } from '../Locadora';
import { ArquivoDaLocadora } from '../persistencia/ArquivoDaLocadora';
import { criarDadosIniciais } from './dadosIniciais';
import { criarApp } from './rotas';

const arquivo = new ArquivoDaLocadora('dados/locadora.json');

async function abrirLocadora(): Promise<Locadora> {
  try {
    return await arquivo.carregar();
  } catch (erro) {
    if ((erro as NodeJS.ErrnoException).code !== 'ENOENT') throw erro;
    const locadora = criarDadosIniciais(new Date());
    await arquivo.salvar(locadora);
    console.log(`Arquivo novo criado em ${arquivo.caminho} com os dados de exemplo`);
    return locadora;
  }
}

const locadora = await abrirLocadora();
const app = criarApp(locadora, () => arquivo.salvar(locadora));
const porta = Number(process.env.PORTA ?? 3333);

app.listen(porta, () => {
  console.log(`API da locadora em http://localhost:${porta}/api`);
});
