# Locadora de Veículos

Projeto da disciplina de Programação Orientada a Objetos.

## Sobre o projeto

Sistema para gerenciar uma locadora de veículos, escrito em TypeScript com programação orientada a objetos. As classes do backend concentram as regras de negócio: cadastrar a frota e os clientes, reservar, retirar, devolver e cancelar locações, e guardar tudo num arquivo JSON. Uma API expõe essas operações, e o frontend conversa com ela.

## Principais regras de negócio

- **Disponibilidade:** um veículo não pode ter duas locações no mesmo período, nem ser alugado enquanto está em manutenção.
- **Cliente apto:** a idade mínima e a categoria da CNH dependem do tipo de veículo (moto exige CNH A, carro exige CNH B). A CNH precisa estar válida até a data de devolução, e cliente com pendência não pode alugar.
- **Preço:** a diária varia conforme a categoria do veículo, com desconto para locações longas.
- **Devolução:** multa por atraso, cobrança dos quilômetros acima da franquia e taxa de reabastecimento se o tanque voltar com menos combustível do que saiu.
- **Ciclo de vida:** a locação passa por Reservada → Em andamento → Finalizada (ou Cancelada), e cada etapa só aceita as operações que fazem sentido nela. Cancelar em cima da hora gera multa.
- **Manutenção:** ao atingir a quilometragem de revisão, o veículo sai da frota disponível até a manutenção ser concluída.

## Como a POO entra no projeto

- Classe abstrata `Veiculo` com subclasses por categoria (econômico, executivo, SUV, moto), cada uma com sua tarifa e suas exigências (herança e polimorfismo).
- Atributos privados que só mudam por métodos que validam, como a quilometragem do veículo e o status da locação (encapsulamento).
- Interface `RegraDeReserva` com uma classe para cada regra; a locadora percorre todas sem saber qual é qual.
- `Locacao` composta de `Cliente`, `Veiculo` e `Periodo`; `Locadora` reunindo a frota, os clientes e as locações.
- Persistência em JSON com `async/await`.
- Erros próprios do sistema, que herdam de `ErroDeDominio`. A API transforma cada tipo de erro numa resposta HTTP (404, 409 ou 422).
- No frontend, cada tela é uma classe que implementa a interface `Tela`, e a classe `Api` concentra as chamadas ao backend.

## Estrutura

```
backend/
  src/          classes do domínio (veículos, clientes, regras, locações, locadora)
  src/api/      servidor Express que expõe a locadora em /api
  tests/        testes automatizados das regras e da API
frontend/
  src/          telas em TypeScript puro (sem framework), servidas pelo Vite
```

## Tecnologias

- TypeScript e Node.js
- Express (API)
- Vitest (testes)
- Vite (frontend)

## Como rodar

Requer Node.js 24 ou mais recente. São dois terminais: um para a API e outro para o frontend.

```bash
cd backend
npm install
npm run api
```

A API sobe em `http://localhost:3333/api`. Na primeira vez ela cria `backend/dados/locadora.json` com dados de exemplo (veículos, clientes e locações em todos os estados). Para começar do zero, é só apagar esse arquivo.

```bash
cd frontend
npm install
npm run dev
```

O frontend abre em `http://localhost:5173` e repassa as chamadas de `/api` para a API.

## Testes

```bash
cd backend
npm run test:run
```

Os testes cobrem as regras de cada classe (diárias, regras de reserva, fechamento da devolução, multa de cancelamento, manutenção) e as rotas da API. `npm test` deixa os testes rodando enquanto o código muda, e `npm run typecheck` confere os tipos.

`npm run demo` mostra as regras funcionando no terminal, sem a API.
## Equipe

- Felipe Pinto Zanata
