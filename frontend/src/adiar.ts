export function adiar(acao: () => void, espera = 250): () => void {
  let relogio: number | undefined;
  return () => {
    clearTimeout(relogio);
    relogio = setTimeout(acao, espera);
  };
}
