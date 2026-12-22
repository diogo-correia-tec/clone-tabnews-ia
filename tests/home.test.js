import { describe, expect, inject, it } from "vitest";

describe("Home", () => {
  it("retorna 200 e mostra 'Em Construção'", async () => {
    const response = await fetch(`${inject("baseUrl")}/`);

    expect(response.status).toBe(200);

    const html = await response.text();
    expect(html).toContain("Em Construção");
  });

  it("retorna 404 para um endereço que não existe", async () => {
    const response = await fetch(
      `${inject("baseUrl")}/endereco-que-nao-existe`,
    );

    expect(response.status).toBe(404);
  });
});
