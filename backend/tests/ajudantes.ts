import { CategoriaCnh, Cliente } from '../src/clientes/Cliente';
import { Periodo } from '../src/locacoes/Periodo';
import { CarroEconomico } from '../src/veiculos/CarroEconomico';
import { CarroExecutivo } from '../src/veiculos/CarroExecutivo';
import { Motocicleta } from '../src/veiculos/Motocicleta';
import { Suv } from '../src/veiculos/Suv';

export function data(texto: string): Date {
  return new Date(texto.includes('T') ? texto : `${texto}T00:00`);
}

export function periodo(inicio: string, fim: string): Periodo {
  return new Periodo(data(inicio), data(fim));
}

export function horasDepois(base: Date, horas: number): Date {
  return new Date(base.getTime() + horas * 60 * 60 * 1000);
}

export function cliente(opcoes: {
  nome?: string;
  cpf?: string;
  nascimento?: string;
  cnh?: CategoriaCnh;
  validadeCnh?: string;
} = {}): Cliente {
  return new Cliente(
    opcoes.nome ?? 'Ana Souza',
    opcoes.cpf ?? '529.982.247-25',
    data(opcoes.nascimento ?? '1990-05-20'),
    opcoes.cnh ?? 'AB',
    data(opcoes.validadeCnh ?? '2030-01-01'),
  );
}

export const economico = (km = 1000) => new CarroEconomico('ECO1A11', 'Fiat Mobi', 2024, km);
export const suv = (km = 1000) => new Suv('SUV2B22', 'Jeep Compass', 2023, km);
export const executivo = (km = 1000) => new CarroExecutivo('EXE3C33', 'Toyota Corolla', 2025, km);
export const moto = (km = 1000) => new Motocicleta('MOT4D44', 'Honda CG 160', 2024, km);
