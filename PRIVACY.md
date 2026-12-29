# Privacidade — nota-certa

- **Telemetria de terceiros: nenhuma.** Sem analytics, pixel ou fonte
  externa rastreável na demonstração.
- **Dado local fica local.** O que a interface guarda no navegador
  (localStorage/IndexedDB, quando usa) serve só ao funcionamento no
  próprio dispositivo, com expiração e caminho de apagar/exportar na
  própria interface quando há dado do usuário.
- **Minimização:** só o campo necessário à tarefa; nada de CPF, senha
  ou dado sensível em log, URL ou armazenamento em claro.
- **Base legal e finalidade:** execução da tarefa pedida pelo usuário;
  nenhum compartilhamento com terceiros além do serviço que o próprio
  usuário configurar explicitamente.
- **Direitos:** apagar os dados locais do navegador encerra o
  tratamento local; dúvidas pelo canal do SECURITY.md.

## Registro de tratamento (LGPD, ESP-13)
- Finalidade: executar a tarefa pedida pelo usuário neste produto.
- Base legal: execução de contrato/legítimo interesse conforme o uso;
  dado sensível só com base legal específica declarada na interface.
- Retenção: dado local expira/apaga pelo próprio usuário; sem cópia
  em servidor além do que o serviço configurado por ele exigir.
- Direitos: acesso, correção, exportação e eliminação pelo canal do
  SECURITY.md; encarregado/DPO responde por esse canal.
- IA Aplicada: quando houver modelo/IA, a interface declara uso,
  limites e revisão humana para decisão sobre pessoa.

## XML da nota: retenção zero fora da máquina (29/12/2026)

O validador lê os XMLs na máquina de quem emite e não envia nota para
servidor algum; o relatório em HTML ou CSV só existe se a pessoa
exportar e guardar onde ela decidir. Prazo por finalidade: durante a
varredura, o conteúdo vive na memória do aplicativo; fechada a
varredura, não resta cópia feita pelo programa, e a eliminação do que
a pessoa exportou é apagar o arquivo exportado, incluindo as cópias
nos backups dela no ciclo desses backups. Nenhuma hipótese do artigo
16 é invocada pelo programa para conservar nota de cliente. Impacto,
artigos 5, XVII, e 38: a nota contém dado de emitente, destinatário e
operação, e o risco alto seria vazamento desse conteúdo; as
mitigações são operação offline, recusa de entidade XML, teto de
tamanho por arquivo e de arquivos por varredura e ausência de
telemetria. Sem envio nem guarda pelo programa, não há operação de
alto risco a relatar; se surgir sincronização ou conta, o relatório de
impacto precisa existir antes do lançamento dessa função.
