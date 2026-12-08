import { Suspense } from "react";

import ConfettiOnLoad from "./confetti";

export const dynamic = "force-dynamic";

const TABNEWS_URL = "https://www.tabnews.com.br";

async function getTotalContents() {
  try {
    const response = await fetch(
      `${TABNEWS_URL}/api/v1/contents?strategy=new&page=1&per_page=1`,
      {
        cache: "no-store",
        signal: AbortSignal.timeout(5000),
      },
    );

    if (!response.ok) {
      return null;
    }

    const total = Number(response.headers.get("x-pagination-total-rows"));
    return Number.isFinite(total) ? total : null;
  } catch {
    return null;
  }
}

async function ContentsCounter() {
  const totalContents = await getTotalContents();

  return (
    <p className="counter">
      {totalContents !== null ? (
        <>
          <strong>{totalContents.toLocaleString("pt-BR")}</strong> conteúdos já
          publicados no TabNews
        </>
      ) : (
        "Não foi possível carregar o total de conteúdos agora."
      )}
    </p>
  );
}

export default function Home() {
  return (
    <main className="construction">
      <ConfettiOnLoad />
      <h1>Em Construção</h1>
      <p>
        Estamos neste exato momento reconstruindo o TabNews, um lugar na
        internet para quem trabalha com tecnologia e precisa consumir conteúdos
        com valor concreto
      </p>
      <Suspense
        fallback={<p className="counter">Carregando total de conteúdos...</p>}
      >
        <ContentsCounter />
      </Suspense>
      <a href={TABNEWS_URL} target="_blank" rel="noopener noreferrer">
        Visitar o TabNews
      </a>
    </main>
  );
}
