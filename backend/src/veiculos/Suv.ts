import { CnhExigida, Veiculo } from './Veiculo';

export class Suv extends Veiculo {
  override categoria(): string {
    return 'SUV';
  }
  override tarifaDiaria(): number {
    return 220;
  }
  override franquiaKmPorDia(): number | null {
    return 250;
  }
  override tarifaKmExcedente(): number {
    return 1.2;
  }
  override cnhExigida(): CnhExigida {
    return 'B';
  }
  override idadeMinima(): number {
    return 25;
  }
  override intervaloDeRevisaoKm(): number {
    return 10000;
  }
}
