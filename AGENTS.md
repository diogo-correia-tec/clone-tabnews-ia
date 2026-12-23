# AGENTS.md

## Objetivo do projeto

Este repositório é um **projeto de treinamento de IA**: ao longo do treinamento será feita a clonagem do site [TabNews](https://www.tabnews.com.br). Ele não é uma aplicação de produção.

O estado atual é uma página "Em Construção" em `/`, renderizada dinamicamente: ela lê o total de conteúdos publicados na API pública do TabNews a cada acesso e dispara uma animação de confete (`react-confetti`) ao carregar.

## Stack

- **Next.js 16.2.12** (versão pinada, sem `^`) — App Router, Turbopack.
- **React 19.3.1** / **React DOM 19.3.1**.
- **JavaScript puro** — o projeto não usa TypeScript (`tsconfig.json` não existe).
- **CSS global** em `app/globals.css` — sem Tailwind, CSS Modules ou biblioteca de componentes.
- **Postgres 19.0** local em Docker Compose (`compose.yaml`), com credenciais no `.env.development` e acesso via `pg`.
- **ESLint 10** com **`eslint-config-next`** (flat config em `eslint.config.mjs`, preset `core-web-vitals`), **`@vitest/eslint-plugin`** (regras Vitest aplicadas apenas em `tests/**/*.js`) e **Prettier** (`prettier.config.mjs`, integrado ao ESLint via `eslint-config-prettier`).
- **Vitest 4** (`vitest.config.mjs`, pool `vmThreads`) para testes E2E contra o build de produção.
- Node.js 24 / npm 11 no ambiente de desenvolvimento (Windows).

Prefira o mínimo de código e de dependências. Não adicione pacotes sem necessidade real.

## Estrutura

```
app/
  layout.js               # layout raiz, metadata e viewport
  page.js                 # página "/" (Server Component, dinâmica)
  confetti.js             # animação de confete no carregamento (Client Component)
  globals.css             # estilos globais
  api/v1/status/route.js  # GET /api/v1/status (data/hora e dados do banco)
tests/
  global-setup.js         # roda `next build`, sobe `next start`, derruba o servidor no fim
  home.test.js            # GET / (200 + "Em Construção") e rota inexistente (404)
  api/v1/status.test.js   # E2E de /api/v1/status (servidor e Postgres reais)
compose.yaml              # Postgres 19.0 local
vitest.config.mjs
```

A estrutura é intencionalmente enxuta.

## Comandos

```bash
npm install
docker compose up -d  # sobe o Postgres 19.0 local (credenciais em .env.development)
npm run dev           # http://localhost:3000
npm run build
npm start             # servir o build de produção
npm run lint          # ESLint (flat config)
npm test              # build + testes E2E (exige o Postgres rodando)
npm run format        # formata com Prettier
npm run format:check  # verifica formatação sem alterar
```

Os testes E2E usam Vitest e `tests/global-setup.js`: ele roda `next build`, sobe um `next start` em porta livre e o encerra no fim. O `npm test` carrega o `.env.development` no processo (`node --env-file`), então o servidor de produção dos testes acessa o Postgres real com as mesmas credenciais do desenvolvimento. No CI (`.github/workflows/ci.yml`), o job de testes sobe o Postgres com `docker compose up -d --wait`.

## Convenções

- App Router: componentes são Server Components por padrão. Use `"use client"` somente quando houver estado, efeitos ou APIs do browser.
- Use `next/font` para fontes, em vez de `<link>` para o Google Fonts.
- Prefira componentes/arquivos colocados dentro de `app/` (sem pasta `components/` por enquanto).
- Textos da interface e documentação são em **português (pt-BR)**.
- **Toda rota precisa de um teste E2E** que acessa o servidor e o banco de verdade (sem mocks). Coloque o teste em `tests/<caminho-da-rota>.test.js` espelhando a rota (ex.: `app/api/v1/status/route.js` → `tests/api/v1/status.test.js`) e rode com `npm test`.
- Siga o **GitHub Flow**: sempre parta da `main` atualizada (`git switch main && git pull`) e crie uma branch nova e descritiva para cada mudança (ex.: `feat/...`, `fix/...`, `docs/...`). Nunca commite direto na `main`.
- Abra uma Pull Request para a `main` e faça o merge após as verificações passarem. Depois do merge, apague a branch local e a remota (`git branch -d <branch>` e `git push origin --delete <branch>`).

## Histórico relevante

O projeto começou como um jogo de nave em canvas em um único arquivo HTML (`nave-estelar.html`). Ele foi migrado para Next.js como um Client Component (`app/game.js` + canvas) e depois **removido por completo** a pedido do usuário, substituído pela página de "em construção". Não reintroduza o jogo nem referências a ele sem pedido explícito.

## Atenção

- `npm audit` acusa vulnerabilidades críticas no Next.js 16.2.12 (corrigidas a partir da série 16.4.x). A versão foi escolhida explicitamente pelo usuário — não faça upgrade de versão sem confirmar antes.
- Existe um `.env.local` local (ignorado pelo git). Não leia nem versione segredos.
- `.env.development` contém apenas credenciais locais de desenvolvimento e é versionado de propósito (exceção no `.gitignore`).
- O `.gitignore` contém `.env*` duplicado; é inofensivo.
