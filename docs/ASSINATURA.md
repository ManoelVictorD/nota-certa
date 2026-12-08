# Assinatura de código dos instaladores — nota-certa

> Estado em 08/12/2026: **os instaladores são gerados pelo CI sem assinatura
> de código do sistema operacional.** O pipeline de assinatura já está
> preparado no workflow `.github/workflows/ci.yml` (job `build`): quando os
> secrets abaixo existirem no repositório, o mesmo build passa a assinar
> automaticamente — sem mudar nada no código. Enquanto os secrets não
> existirem, o build segue gerando os instaladores sem assinatura e registra
> isso no resumo do run (nada falha silenciosamente).

## O que é a assinatura (e por que importa)

- **macOS:** sem assinatura + notarização, o Gatekeeper bloqueia ou exibe
  aviso assustador ao abrir o `.dmg`/`.app` baixado da internet.
- **Windows:** sem assinatura, o SmartScreen exibe "o Windows protegeu o
  computador" ao executar o `.exe`/`.msi`. A assinatura não remove o aviso
  de primeira vez de um certificado novo (a reputação se constrói com o
  tempo), mas prova a origem do instalador.
- **Linux:** `.deb`, `.rpm` e `.AppImage` **não usam assinatura de código
  do sistema operacional** — não há nada a comprar aqui. A integridade é
  garantida pelos hashes SHA-256 (`SHA256SUMS.txt`, gerado pelo CI dentro
  de cada artefato de instaladores) + download feito só do repositório
  oficial.

## O que já está preparado (não falta nada de código)

| Plataforma | Mecanismo no CI | Quando dispara |
|---|---|---|
| macOS | O passo "Preparar assinatura (macOS)" exporta `APPLE_SIGNING_IDENTITY`, `APPLE_CERTIFICATE`, `APPLE_CERTIFICATE_PASSWORD`, `APPLE_ID`, `APPLE_PASSWORD` e `APPLE_TEAM_ID` para o build. O Tauri importa o certificado no keychain, assina o `.app`/`.dmg` e notariza automaticamente quando essas variáveis existem. | Só quando o secret `APPLE_CERTIFICATE` existe |
| Windows | O passo "Preparar assinatura (Windows)" decodifica o `.pfx` do secret `WINDOWS_CERTIFICATE`, importa no repositório de certificados do runner, lê o thumbprint e gera `src-tauri/tauri.windows-sign.json` (`bundle.windows.certificateThumbprint` + `digestAlgorithm: sha256` + `timestampUrl`). O build usa `--config` com esse arquivo. O Tauri chama o `signtool` e assina o `.exe` e o instalador. | Só quando o secret `WINDOWS_CERTIFICATE` existe |
| Todas | O passo "Verificar assinatura dos instaladores" confere a assinatura (`codesign --verify` no macOS, `signtool verify /pa` no Windows) quando ela existe, e registra "sem assinatura" no resumo do run quando não existe. O passo "Gerar SHA256SUMS" (`scripts/hash-bundles.mjs`) grava `SHA256SUMS.txt` dentro do artefato. | Sempre |

Nenhum secret é lido fora desses passos. Sem os secrets, o build é
idêntico ao de hoje.

## O que falta do Manoel (nada disto pode ser feito pela Pôti)

> **Regra do Manoel (2026-12-06): ele não compra nada pago.** Por isso o
> caminho definitivo do projeto é o gratuito — instaladores gerados só
> pelo CI do repositório oficial + `SHA256SUMS.txt` em cada artefato — e
> a falta de certificado **não é pendência**: o projeto está completo
> sem ele. Os passos pagos abaixo existem apenas documentados, para o
> caso de ele um dia decidir diferente. Se isso acontecer, o pipeline
> já está pronto — basta cadastrar os secrets e o próximo build assina.
>
> **Nenhuma senha é enviada à Pôti nem digitada por ela.** O Manoel cria
> cada item na conta dele e cadastra os valores em
> `Settings → Secrets and variables → Actions` do repositório
> `ManoelVictorD/nota-certa` (botão "New repository secret"). Os nomes dos
> secrets são exatamente os da tabela — o CI só reconhece esses nomes.

### macOS — conta Apple Developer (US$ 99/ano)

1. Inscrever-se no [Apple Developer Program](https://developer.apple.com/programs/)
   (US$ 99 por ano, cobrado pela Apple; não há alternativa gratuita para
   distribuir fora da App Store sem o aviso do Gatekeeper).
2. No portal do desenvolvedor, criar um certificado **Developer ID
   Application** (Certificates, Identifiers & Profiles → Certificates →
   "Developer ID Application") e instalá-lo no Keychain do Mac.
3. No Keychain, exportar o certificado como `.p12` com uma senha de
   exportação e converter para base64:
   `openssl base64 -A -in certificado.p12 -out certificado-base64.txt`
4. Em [appleid.apple.com](https://appleid.apple.com) → "Sign-In and
   Security" → "App-Specific Passwords", gerar uma **senha específica de
   app** (não é a senha do Apple ID).
5. Descobrir a identidade exata: `security find-identity -v -p codesigning`
   (ex.: `Developer ID Application: Manoel Victor Duarte (TEAMID)`).
6. Cadastrar os secrets:

| Secret | Valor |
|---|---|
| `APPLE_SIGNING_IDENTITY` | A identidade exata do passo 5 |
| `APPLE_CERTIFICATE` | Conteúdo de `certificado-base64.txt` |
| `APPLE_CERTIFICATE_PASSWORD` | A senha de exportação do `.p12` |
| `APPLE_ID` | O e-mail da conta Apple |
| `APPLE_PASSWORD` | A senha específica de app do passo 4 |
| `APPLE_TEAM_ID` | O Team ID (10 caracteres, no portal do desenvolvedor) |

### Windows — certificado de assinatura de código (duas rotas)

**Rota A (recomendada para começar) — certificado OV/EV em arquivo `.pfx`:**

1. Comprar um certificado de assinatura de código OV (Organization
   Validated) ou EV (Extended Validation) de um emissor da lista da
   Microsoft (ex.: SSL.com, DigiCert, Sectigo). Preço típico de mercado
   em 2026: **cerca de US$ 200–500 por ano** (varia por emissor e por OV
   vs EV — confirmar no site do emissor antes de comprar). A validação da
   organização exige CNPJ e comprovação da empresa.
2. Exportar o certificado com a chave privada como `.pfx` (com senha) e
   converter para base64: `certutil -encode certificado.pfx base64cert.txt`
   (no Windows) ou `openssl base64 -A -in certificado.pfx`.
3. Cadastrar os secrets:

| Secret | Valor |
|---|---|
| `WINDOWS_CERTIFICATE` | Conteúdo base64 do `.pfx` |
| `WINDOWS_CERTIFICATE_PASSWORD` | A senha de exportação do `.pfx` |

**Rota B (alternativa) — Azure Trusted Signing (US$ 9,99/mês):**

1. Assinar o [Azure Trusted Signing](https://azure.microsoft.com/en-us/products/trusted-signing)
   (US$ 9,99/mês em 2026; a chave fica no HSM da Microsoft, nenhuma chave
   privada circula). Criar a conta, o perfil de certificado e um service
   principal com acesso de assinatura.
2. Esta rota **não usa os secrets da Rota A** e exige uma pequena mudança
   no CI: instalar a ferramenta `sign` (`dotnet tool install -g
   --prerelease sign`) e informar o `signCommand` do Tauri
   (`bundle.windows.signCommand`) apontando para
   `sign code artifact-signing --timestamp-url
   http://timestamp.acs.microsoft.com --artifact-signing-endpoint
   <endpoint> --artifact-signing-account <conta>
   --artifact-signing-certificate-profile <perfil> %1`, com os secrets
   `AZURE_SIGNING_ENDPOINT`, `AZURE_SIGNING_ACCOUNT` e
   `AZURE_SIGNING_PROFILE` + credenciais do service principal
   (`AZURE_TENANT_ID`, `AZURE_CLIENT_ID`, `AZURE_CLIENT_SECRET`). A
   mudança é pequena e está mapeada aqui para ser aplicada quando o Manoel
   escolher esta rota — não foi aplicada agora para não deixar no CI um
   caminho morto que nunca roda.

### Linux — nada a fazer

Nenhum certificado, nenhuma conta, nenhum custo.

## Como confirmar que passou a assinar

1. Após cadastrar os secrets, qualquer push no `main` dispara o CI.
2. No resumo do job `Build Tauri + instaladores`, o passo "Verificar
   assinatura dos instaladores" mostra `ASSINADO` (com o detalhe da
   verificação) ou `SEM ASSINATURA` por instalador.
3. Conferência manual: baixar o artefato e rodar `codesign --verify
   --verbose=2 nota-certa.app` (macOS) ou
   `signtool verify /pa nota-certa_1.0.0_x64-setup.exe` (Windows).

## Referências

- Guia oficial do Tauri v2 — macOS:
  <https://v2.tauri.app/distribute/sign/macos/>
- Guia oficial do Tauri v2 — Windows:
  <https://v2.tauri.app/distribute/sign/windows/>
- Azure Trusted Signing:
  <https://azure.microsoft.com/en-us/products/trusted-signing>
