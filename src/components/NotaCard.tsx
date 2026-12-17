import { useState } from "react";
import type { Issue, NotaResultado } from "../lib/types";
import { formatarEmissao } from "../lib/report";

function rotuloStatus(status: NotaResultado["status"]): string {
  if (status === "Aprovada") return "Aprovada";
  if (status === "ComAvisos") return "Com avisos";
  return "Reprovada";
}

function LinhaIssue({ issue, nItem }: { issue: Issue; nItem: number | null }) {
  return (
    <tr>
      <td>{nItem ?? "—"}</td>
      <td>
        <code>{issue.campo}</code>
      </td>
      <td className={issue.severidade === "erro" ? "sev-erro" : "sev-aviso"}>
        {issue.severidade === "erro" ? "Erro" : "Aviso"}
      </td>
      <td>
        <code>{issue.codigo}</code>
        {issue.regra ? <small> ({issue.regra})</small> : null}
      </td>
      <td>{issue.mensagem}</td>
      <td>{issue.sugestao}</td>
    </tr>
  );
}

export default function NotaCard({ nota }: { nota: NotaResultado }) {
  const [aberto, setAberto] = useState(nota.status !== "Aprovada");
  const erros = nota.issues.filter((i) => i.severidade === "erro").length +
    nota.itens.reduce(
      (acc, item) => acc + item.issues.filter((i) => i.severidade === "erro").length,
      0,
    );
  const avisos = nota.issues.filter((i) => i.severidade === "aviso").length +
    nota.itens.reduce(
      (acc, item) => acc + item.issues.filter((i) => i.severidade === "aviso").length,
      0,
    );
  const temAchados =
    nota.issues.length > 0 || nota.itens.some((i) => i.issues.length > 0);

  return (
    <article className={`nota-card ${nota.status.toLowerCase()}`}>
      <button
        type="button"
        className="nota-cabecalho"
        onClick={() => setAberto((v) => !v)}
        aria-expanded={aberto}
      >
        <span className="nota-arquivo">{nota.arquivo}</span>
        <span className="nota-resumo">
          {erros > 0 ? <span className="conta erro">{erros} erro(s)</span> : null}
          {avisos > 0 ? <span className="conta aviso">{avisos} aviso(s)</span> : null}
          {erros === 0 && avisos === 0 ? (
            <span className="conta ok">sem achados</span>
          ) : null}
          <span className={`badge ${nota.status.toLowerCase()}`}>
            {rotuloStatus(nota.status)}
          </span>
          <span className="seta" aria-hidden="true">{aberto ? "▾" : "▸"}</span>
        </span>
      </button>
      {aberto ? (
        <div className="nota-detalhe">
          <dl>
            <div><dt>Modelo</dt><dd>{nota.modelo ?? "—"}</dd></div>
            <div><dt>Número</dt><dd>{nota.numero ?? "—"}</dd></div>
            <div><dt>Emissão</dt><dd>{formatarEmissao(nota.dh_emi)}</dd></div>
            <div><dt>Emitente</dt><dd>{nota.emitente ?? "—"}</dd></div>
            <div><dt>CRT</dt><dd>{nota.crt ?? "—"}</dd></div>
            <div><dt>Chave</dt><dd className="chave">{nota.chave ?? "—"}</dd></div>
          </dl>
          {nota.itens.length > 0 ? (
            <p className="itens-lista">
              Itens:{" "}
              {nota.itens
                .map((item) =>
                  `${item.n_item}${item.x_prod ? ` — ${item.x_prod}` : ""}${item.cst ? ` (CST ${item.cst}${item.cclass_trib ? `, cClassTrib ${item.cclass_trib}` : ""})` : ""}`,
                )
                .join(" · ")}
            </p>
          ) : null}
          {!temAchados ? (
            <p className="sem-achados">
              Sem achados — CST, cClassTrib e grupo IBSCBS conferidos.
            </p>
          ) : (
            <table>
              <thead>
                <tr>
                  <th>Item</th>
                  <th>Campo</th>
                  <th>Severidade</th>
                  <th>Código</th>
                  <th>O que está errado</th>
                  <th>O que corrigir</th>
                </tr>
              </thead>
              <tbody>
                {nota.issues.map((issue, i) => (
                  <LinhaIssue key={`nota-${i}`} issue={issue} nItem={null} />
                ))}
                {nota.itens.flatMap((item) =>
                  item.issues.map((issue, j) => (
                    <LinhaIssue
                      key={`item-${item.n_item}-${j}`}
                      issue={issue}
                      nItem={item.n_item}
                    />
                  )),
                )}
              </tbody>
            </table>
          )}
        </div>
      ) : null}
    </article>
  );
}
