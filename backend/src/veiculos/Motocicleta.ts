import { CnhExigida, Veiculo } from './Veiculo';

export class Motocicleta extends Veiculo {
  override categoria(): string {
    return 'Moto';
  }
  override tarifaDiaria(): number {
    return 90;
  }
  override franquiaKmPorDia(): number | null {
    return 150;
  }
  override tarifaKmExcedente(): number {
    return 0.5;
  }
  override cnhExigida(): CnhExigida {
    return 'A';
  }
  override idadeMinima(): number {
    return 21;
  }
  override intervaloDeRevisaoKm(): number {
    return 5000;
  }
}
