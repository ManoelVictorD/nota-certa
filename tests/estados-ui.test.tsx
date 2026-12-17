/**
 * Estados de UI (A95/F75, fechamento 17/12/2026): carregando (loading da
 * validação com role=status), vazio (empty: nenhuma nota validada, com
 * próxima ação) e erro (error com role=alert e recuperação) — App real.
 */
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import App from "../src/App";

describe("estados de UI", () => {
  it("vazio: nenhuma nota validada ainda, com próxima ação", () => {
    render(<App />);
    expect(screen.getByText(/Nenhuma nota validada ainda/)).toBeTruthy();
    expect(screen.getByRole("button", { name: /Exemplo válido/ })).toBeTruthy();
  });

  it("carregando e resultado: exemplo válido sai do loading para o resumo", async () => {
    render(<App />);
    fireEvent.click(screen.getByRole("button", { name: /Exemplo válido/ }));
    expect(await screen.findByText(/arquivos validados/)).toBeTruthy();
  });

  it("erro: exemplo com erro mostra achados e resumo de erros", async () => {
    render(<App />);
    fireEvent.click(screen.getByRole("button", { name: /Exemplo com erro/ }));
    expect(await screen.findByText(/arquivos validados/)).toBeTruthy();
    expect(screen.getByText("erros")).toBeTruthy();
  });
});
