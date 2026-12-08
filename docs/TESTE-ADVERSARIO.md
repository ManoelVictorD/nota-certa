# Teste adversário — nota-certa (A21)

Antes da v1.0.0. Vetores tentados contra o núcleo Rust
(`src-tauri/core/tests/validator.rs`, `src-tauri/src/lib.rs`) e contra o
front-end (`tests/adversario.test.ts`, `tests/validator.test.ts`,
`tests/report.test.ts`).

## Núcleo Rust

| # | Vetor | Resultado |
|---|---|---|
| 1 | XML com `<!ENTITY SYSTEM "file:///etc/passwd">` | Recusado (`E_ENTIDADE_XML`); o conteúdo da entidade nunca aparece no resultado. ✅ bloqueado |
| 2 | XML malformado/truncado (tags sem fechamento) | Reprovado (`E_XML_MALFORMADO`) — o parser recusa elemento aberto no EOF. ✅ bloqueado |
| 3 | Arquivo que não é NF-e (outra raiz) | Reprovado (`E_NAO_NFE`). ✅ bloqueado |
| 4 | Arquivo de 6 MB | Recusado (`E_ARQUIVO_GRANDE`). ✅ bloqueado |
| 5 | Pasta inexistente | Erro tratado, genérico, sem vazar o caminho. ✅ bloqueado |
| 6 | Pasta com mais de 500 XMLs | Recusa tratada ("divida em lotes menores"). ✅ bloqueado |
| 7 | Symlink para fora da pasta | Ignorado na varredura. ✅ bloqueado |
| 8 | Nome de arquivo com `../` no comando `validar_xml_texto` | Sanitizado (só o nome base é usado). ✅ bloqueado |
| 9 | Emitente com `<img onerror>` | Escapado no HTML do relatório. ✅ bloqueado |
| 10 | Emitente com `=2+5+cmd` | Neutralizado no CSV (prefixo `'`). ✅ bloqueado |
| 11 | CST 999 desconhecido / formato `00A` | Erro (`E_CST_DESCONHECIDO` / `E_CST_FORMATO`). ✅ bloqueado |
| 12 | cClassTrib incoerente com o CST | Erro (`E_CCLASSTRIB_INCOERENTE`). ✅ bloqueado |
| 13 | vBC negativo / com texto | Erro (`E_VBC_INVALIDO`); vBC ausente em CST com valores é aviso. ✅ bloqueado |

## Front-end (TypeScript)

| # | Vetor | Resultado |
|---|---|---|
| 1 | Entidade externa (`file://`) no modo navegador | Recusada antes do parse (`E_ENTIDADE_XML`). ✅ bloqueado |
| 2 | Entidades aninhadas (billion laughs) | Recusadas pelo mesmo check. ✅ bloqueado |
| 3 | XML de 6 MB / truncado / texto que não é XML | Recusado/reprovado com erro tratado. ✅ bloqueado |
| 4 | Nome de arquivo com `../` | Tratado como nome, nunca como caminho. ✅ bloqueado |
| 5 | Emitente com `<img onerror>` | Escapado no HTML; no CSV fica como dado (entre aspas). ✅ bloqueado |
| 6 | vBC negativo / texto / ausente | Erro / erro / aviso, como no Rust. ✅ bloqueado |

## Achados corrigidos durante o teste

- **quick-xml 0.42 mudou a API** (o núcleo foi escrito contra a API
  0.31/0.36): `QName::as_ref()` agora devolve `&str`, `decode()` de
  `BytesText` sumiu (substituído por `xml10_content()`),
  `decode_and_unescape_value()` foi removido com a feature `encoding`
  (substituído por `normalized_value(XmlVersion::Implicit1_0)`) e
  `buffer_position()` devolve `u64`. Corrigido em `parser.rs`.
- **`&'static str` não desserializa**: `Issue.codigo`/`regra` viraram
  `String` para o tipo poder ir e voltar como JSON (Tauri IPC).
- **XML truncado passava como válido**: o quick-xml 0.42 devolve `Eof`
  sem erro mesmo com elementos abertos — o parser agora recusa elemento
  aberto no EOF (`E_XML_MALFORMADO`).
