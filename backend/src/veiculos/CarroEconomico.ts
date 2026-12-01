import { CnhExigida, Veiculo } from './Veiculo';

export class CarroEconomico extends Veiculo {
  override categoria(): string {
    return 'Econômico';
  }
  override tarifaDiaria(): number {
    return 120;
  }
  override franquiaKmPorDia(): number | null {
    return 200;
  }
  override tarifaKmExcedente(): number {
    return 0.8;
  }
  override cnhExigida(): CnhExigida {
    return 'B';
  }
  override idadeMinima(): number {
    return 21;
  }
  override intervaloDeRevisaoKm(): number {
    return 10000;
  }
}
