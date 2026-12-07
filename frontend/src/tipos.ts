export type Categoria = 'Econômico' | 'SUV' | 'Executivo' | 'Moto';
export type CategoriaCnh = 'A' | 'B' | 'AB';
export type StatusLocacao = 'Reservada' | 'Em andamento' | 'Finalizada' | 'Cancelada';

export interface Veiculo {
  placa: string;
  modelo: string;
  ano: number;
  categoria: Categoria;
  descricao: string;
  tarifaDiaria: number;
  franquiaKmPorDia: number | null;
  tarifaKmExcedente: number;
  cnhExigida: 'A' | 'B';
  idadeMinima: number;
  quilometragem: number;
  kmDesdeARevisao: number;
  intervaloDeRevisaoKm: number;
  precisaDeRevisao: boolean;
  emManutencao: boolean;
}

export interface Cliente {
  nome: string;
  cpf: string;
  idade: number;
  categoriaCnh: CategoriaCnh;
  validadeCnh: string;
  cnhValidaHoje: boolean;
  bloqueado: boolean;
  motivoBloqueio: string | null;
}

export interface Cobranca {
  descricao: string;
  valor: number;
}

export interface Registro {
  dataHora: string;
  km: number;
  tanque: number;
}

export interface Locacao {
  id: number;
  status: StatusLocacao;
  cliente: { nome: string; cpf: string };
  veiculo: { placa: string; descricao: string; categoria: Categoria };
  inicio: string;
  fim: string;
  diarias: number;
  valorDasDiarias: number;
  desconto: number;
  valorPrevisto: number;
  cobrancasExtras: Cobranca[];
  multaCancelamento: number;
  valorTotal: number;
  retirada: Registro | null;
  devolucao: Registro | null;
}

export interface Cotacao {
  diarias: number;
  valorDasDiarias: number;
  desconto: number;
  valorPrevisto: number;
  problemas: string[];
}

export interface PreviaDaDevolucao {
  valorPrevisto: number;
  cobrancas: Cobranca[];
  total: number;
}

export interface PedidoDeReserva {
  cpf: string;
  placa: string;
  inicio: string;
  fim: string;
}

export interface DadosDaDevolucao {
  dataHora: string;
  km: number;
  tanque: number;
}

export interface NovoVeiculo {
  categoria: Categoria;
  placa: string;
  modelo: string;
  ano: number;
  quilometragem: number;
}

export interface NovoCliente {
  nome: string;
  cpf: string;
  dataNascimento: string;
  categoriaCnh: CategoriaCnh;
  validadeCnh: string;
}
