import { CnhExigida, Veiculo } from './Veiculo';

export class CarroExecutivo extends Veiculo {
  override categoria(): string {
    return 'Executivo';
  }
  override tarifaDiaria(): number {
    return 280;
  }
  override franquiaKmPorDia(): number | null {
    return null;
  }
  override tarifaKmExcedente(): number {
    return 0;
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
