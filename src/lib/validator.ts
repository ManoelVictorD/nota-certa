// Validador TypeScript — espelho do núcleo Rust
// (`src-tauri/core/src/validator.rs`). Usado no modo navegador (quando o app
// roda com `npm run dev`, sem o Tauri): as mesmas regras, os mesmos códigos
// de achado e as mesmas mensagens, para que os dois lados concordem sobre o
// mesmo XML. No modo desktop, quem valida é o Rust — este arquivo só existe
// para testar a interface sem compilar o app.
//
// Segurança (Onda G5, 2026-12-19, CodeQL #14 js/xss-through-dom): o XML do
// usuário NÃO é reinterpretado como DOM. Parser XML estrito e inerte
// próprio (analisarXml): tokeniza tags/atributos/texto, valida fechamento,
// só entidades predefinidas/numéricas, DTD/ENTITY recusados (XXE / billion
// laughs) e devolve campos como strings — nunca HTML.

import { buscarCClassTrib, buscarCst, TABELAS, type Tabelas } from "./tabelas";
import type {
  Issue,
  ItemResultado,
  NotaResultado,
  StatusNota,
} from "./types";

export const TAMANHO_MAXIMO_XML_BYTES = 5_000_000;
export const MAX_ITENS_POR_NOTA = 990;

interface ItemParseado {
  n_item: number;
  x_prod?: string;
  tem_ibscbs: boolean;
  cst?: string;
  cclass_trib?: string;
  vbc?: string;
}

interface NotaParseada {
  chave?: string;
  modelo?: string;
  numero?: string;
  dh_emi?: string;
  emitente?: string;
  crt?: string;
  itens: ItemParseado[];
  duplicados: string[];
}

function erro(
  codigo: string,
  campo: string,
  mensagem: string,
  sugestao: string,
  regra?: string,
): Issue {
  return { codigo, severidade: "erro", campo, mensagem, sugestao, regra };
}

function aviso(
  codigo: string,
  campo: string,
  mensagem: string,
  sugestao: string,
  regra?: string,
): Issue {
  return { codigo, severidade: "aviso", campo, mensagem, sugestao, regra };
}

function falha(arquivo: string, issue: Issue): NotaResultado {
  return {
    arquivo,
    status: "Reprovada",
    issues: [issue],
    itens: [],
  };
}


interface NoXml {
  localName: string;
  children: NoXml[];
  atributos: Map<string, string>;
  texto: string;
  nomeCompleto: string;
  getAttribute(nome: string): string | null;
  readonly textContent: string;
}

function decodificarEntidades(bruto: string): string | null {
  let saida = "";
  let i = 0;
  while (i < bruto.length) {
    const amp = bruto.indexOf("&", i);
    if (amp === -1) {
      saida += bruto.slice(i);
      break;
    }
    saida += bruto.slice(i, amp);
    const fim = bruto.indexOf(";", amp);
    if (fim === -1) return null;
    const entidade = bruto.slice(amp + 1, fim);
    const predefinidas: Record<string, string> = {
      amp: "&",
      lt: "<",
      gt: ">",
      quot: '"',
      apos: "'",
    };
    if (entidade in predefinidas) {
      saida += predefinidas[entidade];
    } else if (/^#\d+$/.test(entidade) || /^#x[0-9a-fA-F]+$/.test(entidade)) {
      const codigo = entidade.startsWith("#x")
        ? Number.parseInt(entidade.slice(2), 16)
        : Number.parseInt(entidade.slice(1), 10);
      if (codigo <= 0 || codigo > 0x10ffff) return null;
      saida += String.fromCodePoint(codigo);
    } else {
      return null;
    }
    i = fim + 1;
  }
  return saida;
}

/** Parser XML estrito e inerte: sem DOM, sem DTD, sem entidade externa.
 * DOCTYPE pelado (so o nome, sem subconjunto interno e sem SYSTEM/PUBLIC)
 * e aceito e ignorado: nao ha nada para expandir nem buscar. Qualquer
 * subconjunto, entidade ou referencia externa reprova fechado. */
function analisarXml(xml: string): NoXml | null {
  if (/<!ENTITY/i.test(xml)) return null;
  let pos = 0;
  const pilha: NoXml[] = [];
  let raiz: NoXml | null = null;
  const novoNo = (localName: string, atributos: Map<string, string>): NoXml => ({
    localName,
    children: [],
    atributos,
    texto: "",
    nomeCompleto: "",
    getAttribute(nome: string) {
      return this.atributos.get(nome) ?? null;
    },
    get textContent() {
      return this.texto + this.children.map((filho) => filho.textContent).join("");
    },
  });
  while (pos < xml.length) {
    const abre = xml.indexOf("<", pos);
    const textoBruto = abre === -1 ? xml.slice(pos) : xml.slice(pos, abre);
    if (textoBruto !== "") {
      const texto = decodificarEntidades(textoBruto);
      if (texto === null) return null;
      if (pilha.length === 0) {
        if (texto.trim() !== "") return null;
      } else {
        pilha[pilha.length - 1].texto += texto;
      }
    }
    if (abre === -1) break;
    if (xml.startsWith("<!--", abre)) {
      const fim = xml.indexOf("-->", abre + 4);
      if (fim === -1) return null;
      pos = fim + 3;
      continue;
    }
    if (xml.startsWith("<![CDATA[", abre)) {
      const fim = xml.indexOf("]]>", abre + 9);
      if (fim === -1 || pilha.length === 0) return null;
      pilha[pilha.length - 1].texto += xml.slice(abre + 9, fim);
      pos = fim + 3;
      continue;
    }
    if (xml.startsWith("<?", abre)) {
      const fim = xml.indexOf("?>", abre + 2);
      if (fim === -1) return null;
      pos = fim + 2;
      continue;
    }
    if (xml.startsWith("<!DOCTYPE", abre)) {
      // So antes da raiz e so na forma pelada <!DOCTYPE nome>.
      if (raiz !== null || pilha.length !== 0) return null;
      const fechaDoctype = xml.indexOf(">", abre);
      if (fechaDoctype === -1) return null;
      const declaracao = xml.slice(abre, fechaDoctype + 1);
      if (!/^<!DOCTYPE\s+[^\s[\]]+\s*>$/i.test(declaracao)) return null;
      pos = fechaDoctype + 1;
      continue;
    }
    if (xml.startsWith("<!", abre)) return null;
    const fecha = xml.indexOf(">", abre);
    if (fecha === -1) return null;
    const interno = xml.slice(abre + 1, fecha);
    pos = fecha + 1;
    if (interno.startsWith("/")) {
      const nome = interno.slice(1).trim();
      const topo = pilha.pop();
      if (!topo || topo.nomeCompleto !== nome) return null;
      continue;
    }
    const autoFecha = interno.endsWith("/");
    const corpo = autoFecha ? interno.slice(0, -1) : interno;
    const casamento = /^([^\s/>]+)([\s\S]*)$/.exec(corpo.trim());
    if (!casamento) return null;
    const nomeCompleto = casamento[1];
    const atributos = new Map<string, string>();
    const resto = casamento[2];
    const reAtributo = /([^\s=/>]+)\s*=\s*("([^"]*)"|'([^']*)')/g;
    let consumido = "";
    let m: RegExpExecArray | null;
    while ((m = reAtributo.exec(resto)) !== null) {
      const valor = decodificarEntidades(m[3] ?? m[4] ?? "");
      if (valor === null || atributos.has(m[1])) return null;
      atributos.set(m[1], valor);
      consumido += m[0];
    }
    if (resto.replace(/\s+/g, "") !== consumido.replace(/\s+/g, "")) return null;
    const no = novoNo(nomeCompleto.split(":").pop() ?? nomeCompleto, atributos);
    no.nomeCompleto = nomeCompleto;
    if (pilha.length === 0) {
      if (raiz !== null) return null;
      raiz = no;
    } else {
      pilha[pilha.length - 1].children.push(no);
    }
    if (!autoFecha) pilha.push(no);
  }
  if (pilha.length !== 0) return null;
  return raiz;
}

function textoDe(el: NoXml | undefined): string | undefined {
  if (!el) return undefined;
  const t = (el.textContent ?? "").trim();
  return t === "" ? undefined : t;
}

function parseNota(xml: string): { nota?: NotaParseada; erro?: string; naoNfe?: boolean } {
  const raiz = analisarXml(xml);
  if (raiz === null) {
    return { erro: "XML malformado: o documento não pôde ser lido." };
  }
  if (!raiz || (raiz.localName !== "NFe" && raiz.localName !== "nfeProc")) {
    return {
      naoNfe: true,
      erro: `o elemento raiz é <${raiz?.localName ?? "?"}>, não <NFe> nem <nfeProc> — este arquivo não é um XML de NF-e/NFC-e.`,
    };
  }
  // Caminho ABSOLUTO (14/12, espelho do Rust): só filho direto conta;
  // primeira ocorrência vence e duplicidade vira E_CAMPO_DUPLICADO.
  const filhos = (el: NoXml | undefined, nome: string): NoXml[] => {
    if (!el) return [];
    const out: NoXml[] = [];
    for (let i = 0; i < el.children.length; i++) {
      if (el.children[i].localName === nome) out.push(el.children[i]);
    }
    return out;
  };
  const duplicados: string[] = [];
  const registrar = (els: NoXml[], campo: string): NoXml | undefined => {
    if (els.length > 1 && !duplicados.includes(campo)) duplicados.push(campo);
    return els[0];
  };
  const nfe = raiz.localName === "NFe" ? raiz : registrar(filhos(raiz, "NFe"), "NFe");
  const infNFe = registrar(filhos(nfe, "infNFe"), "infNFe");
  const ide = registrar(filhos(infNFe, "ide"), "ide");
  const emit = registrar(filhos(infNFe, "emit"), "emit");
  const campo = (pai: NoXml | undefined, nome: string, rotulo: string) =>
    textoDe(registrar(filhos(pai, nome), rotulo));
  const chaveBruta = infNFe?.getAttribute("Id") ?? undefined;
  const nota: NotaParseada = {
    chave: chaveBruta?.replace(/^NFe/, ""),
    modelo: campo(ide, "mod", "ide/mod"),
    numero: campo(ide, "nNF", "ide/nNF"),
    dh_emi: campo(ide, "dhEmi", "ide/dhEmi"),
    emitente: campo(emit, "xNome", "emit/xNome"),
    crt: campo(emit, "CRT", "emit/CRT"),
    itens: [],
    duplicados,
  };
  for (const det of filhos(infNFe, "det")) {
    const nItem = Number.parseInt(det.getAttribute("nItem") ?? "0", 10) || 0;
    const imposto = registrar(filhos(det, "imposto"), `det[${nItem}]/imposto`);
    const ibscbs = registrar(filhos(imposto, "IBSCBS"), `det[${nItem}]/imposto/IBSCBS`);
    const prod = registrar(filhos(det, "prod"), `det[${nItem}]/prod`);
    nota.itens.push({
      n_item: nItem,
      x_prod: campo(prod, "xProd", `det[${nItem}]/prod/xProd`),
      tem_ibscbs: ibscbs !== undefined,
      cst: campo(ibscbs, "CST", `det[${nItem}]/imposto/IBSCBS/CST`),
      cclass_trib: campo(ibscbs, "cClassTrib", `det[${nItem}]/imposto/IBSCBS/cClassTrib`),
      vbc: campo(ibscbs, "vBC", `det[${nItem}]/imposto/IBSCBS/vBC`),
    });
  }
  return { nota };
}

function campoItem(nItem: number, resto: string): string {
  return `det[${nItem}]/imposto/IBSCBS/${resto}`;
}

function validarItem(
  item: ItemParseado,
  grupoObrigatorio: boolean,
  crt: string,
  tabelas: Tabelas,
): ItemResultado {
  const issues: Issue[] = [];
  const n = item.n_item;

  if (!item.tem_ibscbs) {
    const campo = `det[${n}]/imposto/IBSCBS`;
    if (grupoObrigatorio) {
      issues.push(
        erro(
          "E_IBSCBS_AUSENTE",
          campo,
          `grupo IBSCBS ausente no item ${n} — a nota será rejeitada (código 1115) para emitente do Regime Normal (CRT 3).`,
          "Inclua o grupo IBSCBS no item, com CST e cClassTrib coerentes com a operação. Confirme com o seu contador.",
          "UB12-10",
        ),
      );
    } else {
      issues.push(
        aviso(
          "A_IBSCBS_AUSENTE",
          campo,
          `grupo IBSCBS ausente no item ${n}. Para CRT ${crt} (Simples Nacional/MEI) o grupo passa a ser obrigatório a partir de 04/01/2027 — antecipe a adequação.`,
          "Inclua o grupo IBSCBS no item, com CST e cClassTrib coerentes com a operação. Confirme com o seu contador.",
          "UB12-10",
        ),
      );
    }
    return { n_item: n, x_prod: item.x_prod, issues };
  }

  let cstValido;
  if (item.cst === undefined) {
    issues.push(
      erro(
        "E_CST_AUSENTE",
        campoItem(n, "CST"),
        `CST ausente no item ${n}.`,
        "Informe o CST do IBS/CBS (3 dígitos) no grupo IBSCBS do item.",
        "UB12-10",
      ),
    );
  } else if (item.cst.length !== 3 || !/^\d{3}$/.test(item.cst)) {
    issues.push(
      erro(
        "E_CST_FORMATO",
        campoItem(n, "CST"),
        `CST "${item.cst}" fora do formato: o CST do IBS/CBS tem exatamente 3 dígitos.`,
        "Corrija o CST para 3 dígitos, conforme a tabela do Informe Técnico 2025.002.",
      ),
    );
  } else {
    const entrada = buscarCst(tabelas, item.cst);
    if (!entrada) {
      issues.push(
        erro(
          "E_CST_DESCONHECIDO",
          campoItem(n, "CST"),
          `CST ${item.cst} não consta na tabela oficial de 18 códigos do IBS/CBS (IT 2025.002).`,
          "Confira o CST na tabela oficial (Portal da Conformidade Fácil) e corrija o enquadramento. Confirme com o seu contador.",
        ),
      );
    } else {
      if (!entrada.ativo) {
        issues.push(
          aviso(
            "A_CST_ENCERRADO",
            campoItem(n, "CST"),
            `CST ${item.cst} (${entrada.nome}) está ENCERRADO desde 01/01/2026 — não tem cClassTrib ativo.`,
            "Troque o enquadramento por um CST vigente. Confirme com o seu contador.",
          ),
        );
      }
      cstValido = entrada;
    }
  }

  if (item.cclass_trib === undefined) {
    issues.push(
      erro(
        "E_CCLASSTRIB_AUSENTE",
        campoItem(n, "cClassTrib"),
        `cClassTrib ausente no item ${n}.`,
        "Informe o cClassTrib (6 dígitos) no grupo IBSCBS do item, conforme a hipótese legal da operação.",
        "UB12-10",
      ),
    );
  } else if (item.cclass_trib.length !== 6 || !/^\d{6}$/.test(item.cclass_trib)) {
    issues.push(
      erro(
        "E_CCLASSTRIB_FORMATO",
        campoItem(n, "cClassTrib"),
        `cClassTrib "${item.cclass_trib}" fora do formato: são exatamente 6 dígitos.`,
        "Corrija o cClassTrib para 6 dígitos, conforme a tabela do Informe Técnico 2025.002.",
      ),
    );
  } else {
    const cc = item.cclass_trib;
    if (
      item.cst !== undefined &&
      /^\d{3}$/.test(item.cst) &&
      cc.slice(0, 3) !== item.cst
    ) {
      issues.push(
        erro(
          "E_CCLASSTRIB_INCOERENTE",
          campoItem(n, "cClassTrib"),
          `cClassTrib ${cc} não pertence ao CST ${item.cst}: os 3 primeiros dígitos do cClassTrib repetem o CST.`,
          `Use um cClassTrib que comece com ${item.cst}, ou corrija o CST para ${cc.slice(0, 3)}.`,
        ),
      );
    }
    if (!buscarCClassTrib(tabelas, cc)) {
      issues.push(
        aviso(
          "A_CCLASSTRIB_NAO_TABELADO",
          campoItem(n, "cClassTrib"),
          `cClassTrib ${cc} não consta na tabela embarcada (v${tabelas.versao} — subconjunto verificado de 31 dos 173 códigos oficiais). Isso NÃO significa que o código seja inválido.`,
          "Confira o código na tabela oficial vigente (Portal da Conformidade Fácil) e, se for o caso, atualize as tabelas do app (npm run tabelas:atualizar).",
        ),
      );
    }
  }

  if (cstValido?.exige_valores) {
    if (item.vbc === undefined) {
      issues.push(
        aviso(
          "A_VBC_AUSENTE",
          campoItem(n, "vBC"),
          `vBC ausente no item ${n} — o CST ${cstValido.codigo} (${cstValido.nome}) carrega grupo de valores (base de cálculo).`,
          "Confira se o grupo IBSCBS do item está completo (vBC e alíquotas/valores do IBS e da CBS).",
        ),
      );
    } else {
      if (!/^\d+(\.\d{1,2})?$/.test(item.vbc)) {
        issues.push(
          erro(
            "E_VBC_INVALIDO",
            campoItem(n, "vBC"),
            `vBC "${item.vbc}" inválido: a base de cálculo precisa ser um número maior ou igual a zero.`,
            "Corrija o vBC para o valor da base de cálculo do item (ex.: 100.00).",
          ),
        );
      }
    }
  }

  return {
    n_item: n,
    x_prod: item.x_prod,
    cst: item.cst,
    cclass_trib: item.cclass_trib,
    issues,
  };
}

export function validarXml(
  xml: string,
  arquivo: string,
  tabelas: Tabelas = TABELAS,
): NotaResultado {
  if (new TextEncoder().encode(xml).length > TAMANHO_MAXIMO_XML_BYTES) {
    return falha(
      arquivo,
      erro(
        "E_ARQUIVO_GRANDE",
        arquivo,
        `o arquivo tem mais de ${TAMANHO_MAXIMO_XML_BYTES} bytes — acima do limite por XML.`,
        "Divida a pasta em lotes menores ou confira se o arquivo é mesmo um XML de NF-e.",
      ),
    );
  }

  if (xml.toUpperCase().includes("<!ENTITY")) {
    return falha(
      arquivo,
      erro(
        "E_ENTIDADE_XML",
        arquivo,
        "o XML contém definição de entidade (<!ENTITY) e foi recusado por segurança.",
        "Remova a definição de entidade do XML ou gere o arquivo novamente no emissor.",
      ),
    );
  }

  const parsed = parseNota(xml);
  if (parsed.erro !== undefined) {
    return falha(
      arquivo,
      erro(
        parsed.naoNfe ? "E_NAO_NFE" : "E_XML_MALFORMADO",
        arquivo,
        parsed.erro,
        "Abra o XML num editor e confira a estrutura, ou gere o arquivo novamente no emissor.",
      ),
    );
  }
  const nota = parsed.nota as NotaParseada;

  const issuesNota: Issue[] = [];
  for (const campoDup of nota.duplicados) {
    issuesNota.push(
      erro(
        "E_CAMPO_DUPLICADO",
        campoDup,
        `campo ${campoDup} repetido no XML — só a primeira ocorrência vale e a nota é reprovada.`,
        "Remova o campo repetido e gere o XML novamente no emissor.",
      ),
    );
  }
  if (nota.modelo !== "55" && nota.modelo !== "65") {
    issuesNota.push(
      erro(
        "E_MODELO",
        "ide/mod",
        nota.modelo === undefined
          ? "campo ide/mod ausente — não foi possível identificar o modelo do documento."
          : `modelo ${nota.modelo} não é NF-e (55) nem NFC-e (65).`,
        "A v1 valida apenas NF-e e NFC-e. Confira se o arquivo é mesmo uma nota fiscal eletrônica.",
      ),
    );
  }

  const crt = nota.crt ?? "";
  const crtValido = ["1", "2", "3", "4"].includes(crt);
  // CRT inválido não rebaixa a obrigatoriedade: fail-closed (erro).
  const grupoObrigatorio = crt === "3" || (nota.crt !== undefined && !crtValido);
  if (nota.crt !== undefined && !crtValido) {
    issuesNota.push(
      erro(
        "E_CRT_INVALIDO",
        "emit/CRT",
        `CRT "${crt}" inválido — os valores do leiaute são 1, 2, 3 ou 4. A obrigatoriedade do grupo IBSCBS foi tratada como erro.`,
        "Confira o CRT no cadastro do emitente (emit/CRT: 1, 2, 3 ou 4).",
      ),
    );
  }
  if (nota.itens.length === 0) {
    issuesNota.push(
      erro(
        "E_SEM_ITENS",
        "infNFe",
        "a nota não tem nenhum item (det) — documento sem itens não pode ser aprovado.",
        "Confira se o XML está completo, com os itens da operação.",
      ),
    );
  }
  if (nota.crt === undefined) {
    issuesNota.push(
      aviso(
        "A_CRT_AUSENTE",
        "emit/CRT",
        "CRT do emitente não informado — a obrigatoriedade do grupo IBSCBS foi tratada como aviso, não como erro.",
        "Confira o CRT no cadastro do emitente (emit/CRT: 1, 2, 3 ou 4).",
      ),
    );
  }

  if (nota.itens.length > MAX_ITENS_POR_NOTA) {
    issuesNota.push(
      erro(
        "E_MUITOS_ITENS",
        "infNFe",
        `a nota tem ${nota.itens.length} itens, acima do limite de ${MAX_ITENS_POR_NOTA} do leiaute da NF-e.`,
        "Divida a operação em mais de uma nota.",
      ),
    );
  }

  const itens = nota.itens.map((item) =>
    validarItem(item, grupoObrigatorio, crt, tabelas),
  );

  const temErro =
    itens.some((i) => i.issues.some((x) => x.severidade === "erro")) ||
    issuesNota.some((x) => x.severidade === "erro");
  const temAchado = itens.some((i) => i.issues.length > 0) || issuesNota.length > 0;
  const status: StatusNota = temErro
    ? "Reprovada"
    : temAchado
      ? "ComAvisos"
      : "Aprovada";

  return {
    arquivo,
    chave: nota.chave,
    modelo: nota.modelo,
    numero: nota.numero,
    dh_emi: nota.dh_emi,
    emitente: nota.emitente,
    crt: nota.crt,
    status,
    issues: issuesNota,
    itens,
  };
}
