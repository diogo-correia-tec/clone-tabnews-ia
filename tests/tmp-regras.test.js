import { describe, expect, it, vi } from "vitest";

describe("Temp regras", () => {
  it("tem variável não usada", () => {
    const naoUsada = 42;
    expect(true).toBe(true);
  });

  it("usa mock", () => {
    const espiao = vi.fn();
    espiao();
    expect(espiao).toHaveBeenCalled();
  });

  it("tem expect que nunca é executado", () => {
    const executarExpect = () => {
      expect(true).toBe(true);
    };

    if (Date.now() < 0) {
      executarExpect();
    }
  });
});
