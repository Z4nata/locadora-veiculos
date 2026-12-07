import { Cliente } from '../clientes/Cliente';
import { Locacao } from '../locacoes/Locacao';
import { Veiculo } from '../veiculos/Veiculo';

export function veiculoParaTela(v: Veiculo) {
  return {
    placa: v.placa,
    modelo: v.modelo,
    ano: v.ano,
    categoria: v.categoria(),
    descricao: v.descricao(),
    tarifaDiaria: v.tarifaDiaria(),
    franquiaKmPorDia: v.franquiaKmPorDia(),
    tarifaKmExcedente: v.tarifaKmExcedente(),
    cnhExigida: v.cnhExigida(),
    idadeMinima: v.idadeMinima(),
    quilometragem: v.quilometragem,
    kmDesdeARevisao: v.kmDesdeARevisao(),
    intervaloDeRevisaoKm: v.intervaloDeRevisaoKm(),
    precisaDeRevisao: v.precisaDeRevisao(),
    emManutencao: v.emManutencao,
  };
}

export function clienteParaTela(c: Cliente, hoje: Date) {
  return {
    nome: c.nome,
    cpf: c.cpf,
    idade: c.idadeEm(hoje),
    categoriaCnh: c.categoriaCnh,
    validadeCnh: c.validadeCnh.toISOString(),
    cnhValidaHoje: c.cnhValidaEm(hoje),
    bloqueado: c.estaBloqueado(),
    motivoBloqueio: c.motivoBloqueio,
  };
}

export function locacaoParaTela(l: Locacao) {
  const dados = l.paraJSON();
  return {
    id: l.id,
    status: l.status,
    cliente: { nome: l.cliente.nome, cpf: l.cliente.cpf },
    veiculo: { placa: l.veiculo.placa, descricao: l.veiculo.descricao(), categoria: l.veiculo.categoria() },
    inicio: dados.inicio,
    fim: dados.fim,
    diarias: l.periodo.diarias(),
    valorDasDiarias: l.valorDasDiarias(),
    desconto: l.desconto(),
    valorPrevisto: l.valorPrevisto(),
    cobrancasExtras: l.cobrancasExtras,
    multaCancelamento: dados.multaCancelamento,
    valorTotal: l.valorTotal(),
    retirada: dados.retirada,
    devolucao: dados.devolucao,
  };
}
