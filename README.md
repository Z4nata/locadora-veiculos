# Locadora de Veículos

Projeto da disciplina de Programação Orientada a Objetos.

## Sobre o projeto

Sistema para gerenciar uma locadora de veículos, escrito em TypeScript com programação orientada a objetos. As classes concentram as regras de negócio: cadastrar a frota e os clientes, reservar, retirar, devolver e cancelar locações, e guardar tudo num arquivo JSON.

## Principais regras de negócio

- **Disponibilidade:** um veículo não pode ter duas locações no mesmo período, nem ser alugado enquanto está em manutenção.
- **Cliente apto:** a idade mínima e a categoria da CNH dependem do tipo de veículo (moto exige CNH A, carro exige CNH B). A CNH precisa estar válida até a data de devolução, e cliente com pendência não pode alugar.
- **Preço:** a diária varia conforme a categoria do veículo, com desconto para locações longas.
- **Devolução:** multa por atraso, cobrança dos quilômetros acima da franquia e taxa de reabastecimento se o tanque voltar com menos combustível do que saiu.
- **Ciclo de vida:** a locação passa por Reservada → Em andamento → Finalizada (ou Cancelada), e cada etapa só aceita as operações que fazem sentido nela. Cancelar em cima da hora gera multa.
- **Manutenção:** ao atingir a quilometragem de revisão, o veículo sai da frota disponível até a manutenção ser concluída.

## Como a POO entra no projeto (previsto)

- Classe abstrata `Veiculo` com subclasses por categoria (econômico, executivo, SUV, moto), cada uma com sua tarifa e suas exigências (herança e polimorfismo).
- Atributos privados que só mudam por métodos que validam, como a quilometragem do veículo e o status da locação (encapsulamento).
- Interface `RegraDeReserva` com uma classe para cada regra; a locadora percorre todas sem saber qual é qual.
- `Locacao` composta de `Cliente`, `Veiculo` e `Periodo`; `Locadora` reunindo a frota, os clientes e as locações.
- Persistência em JSON com `async/await`.
- Erros próprios do sistema, que herdam de `ErroDeDominio`.

## Tecnologias

- TypeScript
- Node.js

## Como rodar

Requer Node.js 24 ou mais recente.

```bash
cd backend
npm install
npm run demo
```

O `demo` roda uma demonstração das regras de negócio. `npm run typecheck` confere os tipos.

## Equipe

- Felipe Pinto Zanata
