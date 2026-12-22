# AGENTS.md

## Objetivo do projeto

Este repositório é um **projeto de treinamento de IA**: ao longo do treinamento será feita a clonagem do site [TabNews](https://www.tabnews.com.br). Ele não é uma aplicação de produção.

O estado atual é uma página "Em Construção" em `/`, renderizada dinamicamente: ela lê o total de conteúdos publicados na API pública do TabNews a cada acesso e dispara uma animação de confete (`react-confetti`) ao carregar.

## Stack

- **Next.js 16.2.12** (versão pinada, sem `^`) — App Router, Turbopack.
- **React 19.3.1** / **React DOM 19.3.1**.
- **JavaScript puro** — o projeto não usa TypeScript (`tsconfig.json` não existe).
- **CSS global** em `app/globals.css` — sem Tailwind, CSS Modules ou biblioteca de componentes.
- **ESLint 10** com **`eslint-config-next`** (flat config em `eslint.config.mjs`, preset `core-web-vitals`) e **Prettier** (`prettier.config.mjs`, integrado ao ESLint via `eslint-config-prettier`).
- **Vitest 4** (`vitest.config.mjs`, pool `vmThreads`) para testes de integração contra o build de produção.
- Node.js 24 / npm 11 no ambiente de desenvolvimento (Windows).

Prefira o mínimo de código e de dependências. Não adicione pacotes sem necessidade real.

## Estrutura

```
app/
  layout.js    # layout raiz, metadata e viewport
  page.js      # página "/" (Server Component, dinâmica)
  confetti.js  # animação de confete no carregamento (Client Component)
  globals.css  # estilos globais
tests/
  global-setup.js  # roda `next build`, sobe `next start`, derruba o servidor no fim
  home.test.js     # GET / (200 + "Em Construção") e rota inexistente (404)
vitest.config.mjs
```

Não há outras rotas. A estrutura é intencionalmente enxuta.

## Comandos

```bash
npm install
npm run dev     # http://localhost:3000
npm run build
npm start       # servir o build de produção
npm run lint    # ESLint (flat config)
npm test        # build + testes de integração (sobe e desliga o servidor)
npm run format  # formata com Prettier
npm run format:check  # verifica formatação sem alterar
```

## Convenções

- App Router: componentes são Server Components por padrão. Use `"use client"` somente quando houver estado, efeitos ou APIs do browser.
- Use `next/font` para fontes, em vez de `<link>` para o Google Fonts.
- Prefira componentes/arquivos colocados dentro de `app/` (sem pasta `components/` por enquanto).
- Textos da interface e documentação são em **português (pt-BR)**.
- Commits são feitos na branch `main`; o usuário costuma commitar manualmente.

## Histórico relevante

O projeto começou como um jogo de nave em canvas em um único arquivo HTML (`nave-estelar.html`). Ele foi migrado para Next.js como um Client Component (`app/game.js` + canvas) e depois **removido por completo** a pedido do usuário, substituído pela página de "em construção". Não reintroduza o jogo nem referências a ele sem pedido explícito.

## Atenção

- `npm audit` acusa vulnerabilidades críticas no Next.js 16.2.12 (corrigidas a partir da série 16.4.x). A versão foi escolhida explicitamente pelo usuário — não faça upgrade de versão sem confirmar antes.
- Existe um `.env.local` local (ignorado pelo git). Não leia nem versione segredos.
- O `.gitignore` contém `.env*` duplicado; é inofensivo.
