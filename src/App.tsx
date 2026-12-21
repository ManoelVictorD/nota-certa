import AvisoAtualizacao from "./components/AvisoAtualizacao";
import { useCallback, useEffect, useRef, useState } from "react";
import NotaCard from "./components/NotaCard";
import {
  baixarRelatorio,
  createNotaApi,
  type NotaApi,
} from "./lib/api";
import { EXEMPLO_COM_ERRO, EXEMPLO_VALIDO } from "./lib/exemplo";
import { TABELAS } from "./lib/tabelas";
import type { InfoTabelas, ScanResultado, StatusNota } from "./lib/types";
import { totalAvisos, totalErros } from "./lib/types";

const api: NotaApi = createNotaApi();

type Filtro = "todas" | StatusNota;

export default function App() {
  const [info, setInfo] = useState<InfoTabelas | null>(null);
  const [caminho, setCaminho] = useState("");
  const [scan, setScan] = useState<ScanResultado | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [filtro, setFiltro] = useState<Filtro>("todas");
  const [busca, setBusca] = useState("");
  const pastaRef = useRef<HTMLInputElement>(null);
  const arquivosRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    api
      .infoTabelas()
      .then(setInfo)
      .catch(() => {
        setInfo({
          versao: TABELAS.versao,
          versao_fonte: TABELAS.versao_fonte,
          fonte: TABELAS.fonte,
          atualizado_em: TABELAS.atualizado_em,
          conferido_em: TABELAS.conferido_em,
          cst_total: TABELAS.cst.length,
          cclass_trib_total: TABELAS.cclass_trib.length,
          aviso: TABELAS.aviso,
        });
      });
  }, []);

  const executar = useCallback(async (trabalho: () => Promise<ScanResultado>) => {
    setOcupado(true);
    setErro(null);
    try {
      const resultado = await trabalho();
      setScan(resultado);
      if (resultado.resumo.total_arquivos === 0) {
        setErro("Nenhum arquivo XML encontrado na seleção.");
      }
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Não foi possível validar a seleção.");
    } finally {
      setOcupado(false);
    }
  }, []);

  async function validarPasta() {
    await executar(() => api.validarPasta(caminho));
  }

  async function aoEscolherArquivos(arquivos: FileList | null) {
    if (!arquivos || arquivos.length === 0) return;
    const lista = Array.from(arquivos);
    await executar(() => api.validarArquivos(lista));
  }

  async function carregarExemplo(comErro: boolean) {
    const xml = comErro ? EXEMPLO_COM_ERRO : EXEMPLO_VALIDO;
    const nome = comErro ? "exemplo-com-erro.xml" : "exemplo-valido.xml";
    await executar(async () => {
      const nota = await api.validarXmlTexto(xml, nome);
      const notas = [nota];
      const resumo = {
        total_arquivos: 1,
        aprovadas: notas.filter((n) => n.status === "Aprovada").length,
        com_avisos: notas.filter((n) => n.status === "ComAvisos").length,
        reprovadas: notas.filter((n) => n.status === "Reprovada").length,
        total_erros: notas.reduce((acc, n) => acc + totalErros(n), 0),
        total_avisos: notas.reduce((acc, n) => acc + totalAvisos(n), 0),
        ignorados: 0,
      };
      return { versao_tabelas: TABELAS.versao, resumo, notas };
    });
  }

  const notasFiltradas = (scan?.notas ?? []).filter((nota) => {
    if (filtro !== "todas" && nota.status !== filtro) return false;
    if (busca.trim() === "") return true;
    const termo = busca.trim().toLowerCase();
    return (
      nota.arquivo.toLowerCase().includes(termo) ||
      (nota.emitente ?? "").toLowerCase().includes(termo) ||
      (nota.numero ?? "").includes(termo) ||
      nota.itens.some((item) =>
        item.issues.some(
          (issue) =>
            issue.codigo.toLowerCase().includes(termo) ||
            issue.campo.toLowerCase().includes(termo),
        ),
      )
    );
  });

  return (
    <div className="app">
      <AvisoAtualizacao />
      <header className="topo">
        <div className="marca">
          <span className="marca-selo" aria-hidden="true">✓</span>
          <div>
            <h1>
              nota<span>-</span>certa
            </h1>
            <p>Validador offline de XML de NF-e/NFC-e — grupo IBS/CBS, CST e cClassTrib</p>
          </div>
        </div>
        <div className="topo-badges">
          <span className="badge-modo">
            {api.mode === "tauri" ? "App desktop" : "Modo navegador (demonstração)"}
          </span>
          <span className="badge-tabelas">
            Tabelas v{info?.versao ?? TABELAS.versao} · IT 2025.002
          </span>
        </div>
      </header>

      <div className="aviso-sefaz" role="alert">
        <strong>Atenção:</strong> validar não garante aceitação pela SEFAZ — a
        SEFAZ aplica outras regras e o estado do cadastro do emitente. Em caso
        de dúvida sobre o enquadramento tributário,{" "}
        <strong>confirme com o seu contador</strong>.
      </div>

      <main>
        <section className="painel-entrada" aria-label="Validar XMLs">
          <h2>Validar uma pasta de XMLs</h2>
          <p className="explicacao">
            Escolha a pasta com os XMLs de NF-e/NFC-e. A validação roda{" "}
            <strong>100% offline</strong>: nenhum arquivo sai da sua máquina. O
            relatório mostra o campo exato a corrigir em cada nota — CST,
            cClassTrib ou grupo IBSCBS ausente.
          </p>

          {api.mode === "tauri" ? (
            <div className="linha-pasta">
              <label htmlFor="caminho-pasta">Caminho da pasta</label>
              <div className="entrada-pasta">
                <input
                  id="caminho-pasta"
                  type="text"
                  value={caminho}
                  onChange={(e) => setCaminho(e.target.value)}
                  placeholder="Ex.: C:\Notas\Dezembro ou /home/usuario/notas"
                  disabled={ocupado}
                />
                <button
                  type="button"
                  onClick={validarPasta}
                  disabled={ocupado || caminho.trim() === ""}
                >
                  {ocupado ? "Validando…" : "Validar pasta"}
                </button>
              </div>
              <p className="dica">
                Limites de segurança: até 500 XMLs por varredura, 5 MB por
                arquivo, 8 níveis de subpasta. Links simbólicos para fora da
                pasta são ignorados.
              </p>
            </div>
          ) : (
            <p className="dica">
              No modo navegador, o app não enxerga pastas do disco: use o
              seletor de pasta abaixo (os arquivos são lidos no seu navegador
              e validados localmente).
            </p>
          )}

          <div className="botoes-arquivo">
            <button
              type="button"
              onClick={() => pastaRef.current?.click()}
              disabled={ocupado}
            >
              Escolher pasta de XMLs
            </button>
            <button
              type="button"
              onClick={() => arquivosRef.current?.click()}
              disabled={ocupado}
            >
              Escolher arquivos avulsos
            </button>
            <button
              type="button"
              className="secundario"
              onClick={() => carregarExemplo(false)}
              disabled={ocupado}
            >
              Exemplo válido
            </button>
            <button
              type="button"
              className="secundario"
              onClick={() => carregarExemplo(true)}
              disabled={ocupado}
            >
              Exemplo com erro
            </button>
          </div>
          <input
            ref={pastaRef}
            type="file"
            webkitdirectory=""
            multiple
            accept=".xml"
            hidden
            onChange={(e) => {
              void aoEscolherArquivos(e.target.files);
              e.target.value = "";
            }}
          />
          <input
            ref={arquivosRef}
            type="file"
            multiple
            accept=".xml"
            hidden
            onChange={(e) => {
              void aoEscolherArquivos(e.target.files);
              e.target.value = "";
            }}
          />
          {ocupado ? (
            <p role="status" aria-live="polite">Carregando — validando os XMLs selecionados…</p>
          ) : null}
          {erro ? <p className="erro-mensagem" role="alert">{erro} Confira a seleção e tente de novo.</p> : null}
          {!scan && !ocupado ? (
            <p>Nenhuma nota validada ainda. Escolha uma pasta de XMLs ou abra um exemplo acima para começar.</p>
          ) : null}
        </section>

        {scan ? (
          <>
            <section className="resumo" aria-label="Resumo da validação">
              <div className="cartao">
                <b>{scan.resumo.total_arquivos}</b>
                <span>arquivos validados</span>
              </div>
              <div className="cartao">
                <b>{scan.resumo.aprovadas}</b>
                <span>aprovadas</span>
              </div>
              <div className="cartao aviso">
                <b>{scan.resumo.com_avisos}</b>
                <span>com avisos</span>
              </div>
              <div className="cartao erro">
                <b>{scan.resumo.reprovadas}</b>
                <span>reprovadas</span>
              </div>
              <div className="cartao erro">
                <b>{scan.resumo.total_erros}</b>
                <span>erros</span>
              </div>
              <div className="cartao aviso">
                <b>{scan.resumo.total_avisos}</b>
                <span>avisos</span>
              </div>
              <div className="cartao exportar">
                <button
                  type="button"
                  onClick={() => baixarRelatorio(scan, "html")}
                >
                  Exportar HTML
                </button>
                <button
                  type="button"
                  onClick={() => baixarRelatorio(scan, "csv")}
                >
                  Exportar CSV
                </button>
              </div>
            </section>

            <section className="filtros" aria-label="Filtrar notas">
              <div className="filtro-botoes" role="group" aria-label="Status">
                {(
                  [
                    ["todas", "Todas"],
                    ["Aprovada", "Aprovadas"],
                    ["ComAvisos", "Com avisos"],
                    ["Reprovada", "Reprovadas"],
                  ] as Array<[Filtro, string]>
                ).map(([valor, rotulo]) => (
                  <button
                    key={valor}
                    type="button"
                    className={filtro === valor ? "ativo" : ""}
                    onClick={() => setFiltro(valor)}
                  >
                    {rotulo}
                  </button>
                ))}
              </div>
              <input
                type="search"
                value={busca}
                onChange={(e) => setBusca(e.target.value)}
                placeholder="Buscar por arquivo, emitente, número ou código (ex.: E_CST_FORMATO)"
                aria-label="Buscar nas notas validadas"
              />
            </section>

            <section className="lista-notas" aria-label="Notas validadas">
              {notasFiltradas.length === 0 ? (
                <p className="vazio">
                  Nenhuma nota corresponde ao filtro.
                </p>
              ) : (
                notasFiltradas.map((nota) => (
                  <NotaCard key={nota.arquivo} nota={nota} />
                ))
              )}
              {scan.resumo.ignorados > 0 ? (
                <p className="dica">
                  {scan.resumo.ignorados} arquivo(s) sem extensão .xml foram
                  ignorados na varredura.
                </p>
              ) : null}
            </section>
          </>
        ) : (
          <section className="como-funciona" aria-label="Como funciona">
            <h2>Como funciona</h2>
            <ol>
              <li>
                <strong>Escolha a pasta</strong> com os XMLs de NF-e (modelo
                55) ou NFC-e (modelo 65) — ou arquivos avulsos.
              </li>
              <li>
                <strong>O app valida cada nota</strong>: presença do grupo
                IBSCBS, CST com 3 dígitos na tabela oficial, cClassTrib com 6
                dígitos coerente com o CST, e vBC nos CSTs que carregam
                valores.
              </li>
              <li>
                <strong>Corrija o que apontar</strong>: cada achado mostra o
                campo exato (<code>det[1]/imposto/IBSCBS/CST</code>), o motivo
                e a sugestão — antes de emitir, não na rejeição.
              </li>
              <li>
                <strong>Exporte o relatório</strong> em HTML (para enviar ao
                contador) ou CSV (para planilha).
              </li>
            </ol>
            <p className="dica">
              Regras: NT 2025.002, regra UB12-10 (rejeição 1115). Grupo IBSCBS
              obrigatório para CRT 3 (Regime Normal) a partir de 03/08/2026 e
              para CRT 1/2/4 (Simples Nacional/MEI) a partir de 04/01/2027.
              O app <strong>não emite nem transmite</strong> nota fiscal.
            </p>
          </section>
        )}
      </main>

      <footer>
        <p>
          Tabelas oficiais embarcadas v{info?.versao ?? TABELAS.versao} (
          {info?.versao_fonte ?? TABELAS.versao_fonte}) —{" "}
          {info?.cst_total ?? TABELAS.cst.length} CST e{" "}
          {info?.cclass_trib_total ?? TABELAS.cclass_trib.length} cClassTrib
          conferidos. Fonte: {info?.fonte ?? TABELAS.fonte}.
        </p>
        <p>
          A lista de cClassTrib embarcada é um subconjunto verificado (31 dos
          173 códigos oficiais): um código fora dela gera aviso, nunca erro.
          Atualize com <code>npm run tabelas:atualizar</code> (ver{" "}
          <code>scripts/update-tabelas.mjs</code>).
        </p>
        <p>
          <strong>Validar não garante aceitação pela SEFAZ — confirme com o
          seu contador.</strong> Os XMLs nunca saem da sua máquina.
        </p>
      </footer>
    </div>
  );
}
