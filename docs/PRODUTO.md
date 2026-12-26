# Produto — nota-certa

Validador offline de XML de NF-e/NFC-e — grupo IBS/CBS, CST e cClassTrib (NT 2025.002). Desktop (Tauri).

## Persona
Quem sente a dor que este projeto resolve, no contexto de uso real
descrito no README. Sem persona inventada além do uso documentado.

## Métrica de sucesso
A tarefa principal conclui sem erro e sem vazamento: suíte verde,
console limpo, demonstração abrindo e fluxo principal executável de
ponta a ponta por um usuário novo seguindo o "Como usar".

## Critérios de aceite
- Fluxo principal funciona como documentado, com estados de erro claros.
- Nenhum dado sai do dispositivo/serviço sem necessidade declarada
  (ver PRIVACY.md quando aplicável).
- Acessível por teclado, com foco visível e movimento reduzido.
- Regressão coberta por teste automatizado no CI.

## ESP-01 Produto: práticas vigentes (passada de 26/12/2026)

Registro de produto sem número inventado: hipótese aparece como hipótese, sem amostra, usuário ou métrica afirmada. Medição é local quando existir, sem telemetria de terceiros afirmada.

### Feature toggles com ciclo de vida

Fonte: Hodgson e Fowler, Feature Toggles. Todo toggle admitido tem tipo, dono, prazo ou condição de remoção e teste nos dois estados; experimento só liga com hipótese e métrica de guarda registradas antes.

| Toggle | Tipo | Dono | Remoção | Teste nos dois estados |
|---|---|---|---|---|
| exemplo sintético para testar sem XML real | liberação | mantenedor | remover quando o primeiro uso guiado dispensar exemplo | com exemplo e sem exemplo, a pasta real valida igual |
| relatório em HTML ou CSV | ops | mantenedor | sem remoção, é a saída para contador e planilha revisada a cada formato novo | HTML só com nome do arquivo e CSV conferidos |

### Árvore de oportunidade e solução (OST)

North Star (definição registrada, sem telemetria afirmada): pastas de XML de NF-e e NFC-e validadas offline com o campo exato a corrigir apontado antes da emissão, sem nenhum XML sair da máquina. Definição registrada sem telemetria coletada hoje; medição local, sem inventar dado.

Oportunidades a partir da dor real:
- CST ou cClassTrib errado só aparece na rejeição, com o cliente esperando
- conferência online de uma nota por vez não escala para a pasta do dia
- XML enviado para conferência externa expõe dado fiscal
- código fora da tabela embarcada pode ser lido como erro confirmado

Soluções comparadas:

| Solução | Decisão | Motivo |
|---|---|---|
| validador offline de pasta com campo, motivo e sugestão por achado | adotada | pega o erro antes de emitir sem tirar o XML da máquina |
| conferência online nota a nota | descartada | não escala e tira o XML da máquina |
| emissor de nota com transmissão à SEFAZ | descartada | fora do escopo declarado e amplia o risco |

Hipótese e teste de suposição com limiar antes de construir: apontar o campo exato com código estável faz quem emite corrigir sem ler o XML inteiro. Teste: pasta de exemplo com erro plantado de CST; limiar hipotético de achar campo e correção sem abrir o XML. Sem amostra coletada.

### Kano (hipótese, sem amostra)

Classificação hipotética com 2 itens por classe nas classes obrigatória, desempenho, atrativa, indiferente e reversa, sem questionário aplicado e sem coeficiente inventado. Regra de decisão: obrigatória incompleta reprova lançamento; indiferente e reversa só permanecem ou são recusadas com a justificativa registrada.

| Funcionalidade | Classe Kano | Justificativa |
|---|---|---|
| validação offline, XML nunca sai da máquina | obrigatória | dado fiscal fora da máquina quebra a promessa |
| campo exato, motivo e sugestão em cada achado | obrigatória | sem campo exato a correção vira caça no XML |
| validação de pasta inteira de uma vez | desempenho | quanto mais notas por rodada, maior o ganho |
| relatório HTML para o contador e CSV para planilha | desempenho | facilita a conversa sobre o erro |
| aviso distinto para cClassTrib fora do subconjunto embarcado | atrativa | evita acusar erro onde só falta tabela |
| código estável por achado, como E_CST_FORMATO | atrativa | permite tratar o mesmo erro sempre igual |
| tema visual do relatório | indiferente | não decide a correção; justificativa registrada |
| estatística decorativa da pasta | indiferente | ajuda pouco; mantida só com custo baixo |
| garantir aceitação pela SEFAZ | reversa | promessa que o app não pode cumprir; recusada |
| enviar XML para validação em nuvem | reversa | anula o offline; recusada |

### CD3: custo de atraso dividido pela duração

Custo de atraso por semana em ordem de grandeza declarada como estimativa de produto, unidade relativa de 1 a 10, sem dado financeiro medido. Duração até resultado utilizável em semanas. Fila ordenada da maior para a menor razão; dependência obrigatória e item de data fixa não são substituídos pela razão.

| Item candidato | Custo de atraso por semana (estimativa) | Duração até utilizável (semanas) | CD3 |
|---|---:|---:|---:|
| guia de correção por código de achado | 8 | 1 | 8,00 |
| ampliar o subconjunto de cClassTrib conferido contra a fonte | 9 | 2 | 4,50 |
| revalidação rápida só dos arquivos que mudaram | 6 | 2 | 3,00 |
| resumo por emitente e CRT na pasta mista | 5 | 2 | 2,50 |
| modelo de relatório para o contador assinar a conferência | 4 | 2 | 2,00 |

### Pré-mortem

Premissa: daqui a um ano o produto fracassou de forma espetacular e pública. Causas plausíveis específicas, cada uma convertida em mitigação, sinal de alerta precoce ou decisão registrada, com dono:

- Causa: tabela oficial muda e o validador acusa código válido. Resposta: mitigação: tabela versionada e aviso para fora do subconjunto; dono: mantenedor.
- Causa: usuário lê validado como garantia de aceitação. Resposta: mitigação: aviso explícito de que validar não garante aceitação; dono: mantenedor.
- Causa: XML hostil trava ou engana o parser. Resposta: sinal precoce: limites e fuzz no CI; decisão: falhar fechado com erro claro; dono: mantenedor.
- Causa: relatório vaza caminho completo da máquina. Resposta: mitigação: só nome do arquivo no relatório, conferido em teste; dono: mantenedor.
- Causa: regra de CRT e data de obrigatoriedade é aplicada errada. Resposta: sinal precoce: casos por CRT e data na suíte; decisão: corrigir regra e caso na mesma passada; dono: mantenedor.

### Mapeamento de suposições

Cada crença classificada em desejabilidade, viabilidade ou factibilidade e posicionada por importância e evidência observável. O quadrante importante e sem evidência é testado primeiro; opinião sem observação conta como ausência de evidência.

| Suposição | Tipo | Importância | Evidência | Teste do quadrante importante sem evidência | Decisão registrada |
|---|---|---|---|---|---|
| quem emite quer validar a pasta antes de emitir, não nota a nota | desejabilidade | alta | baixa | tarefa com pasta de exemplo e observação do fluxo | perseverar se a pasta for o caminho natural; pivotar a entrada se não for |
| campo exato e sugestão bastam para corrigir sem o contador | desejabilidade | alta | baixa | erro plantado corrigido só com o achado | perseverar se corrigir sozinho; reforçar guia se travar |
| subconjunto de cClassTrib embarcado cobre o uso comum | viabilidade | alta | média | conferir códigos de exemplo contra a tabela | ampliar o subconjunto onde faltar, com fonte |
| núcleo offline valida pasta grande sem travar a tela | viabilidade | média | média | pasta sintética grande medida localmente | perseverar; otimizar se a espera crescer |
| aviso de fora da tabela é entendido como conferir, não como erro | desejabilidade | média | baixa | perguntar o significado do aviso após a tarefa | perseverar no texto; reescrever se for lido como reprovação |
| manter tabelas oficiais cabe em passada curta | factibilidade | média | média | atualizar um código com fonte e medir o esforço | perseverar se o ciclo for curto |

### Mapa de impacto

Objetivo mensurável no centro, atores que podem ajudar ou bloquear, impacto como mudança de comportamento observável, entregável ligado a impacto nomeado e suposição testável, sem entrega órfã. Fonte: Gojko Adzic, Impact Mapping. Replanejamento registrado quando o impacto for atingido ou a entrega não mover o comportamento.

Objetivo: pastas de XML de NF-e e NFC-e validadas offline com o campo exato a corrigir apontado antes da emissão, sem nenhum XML sair da máquina.

| Ator | Impacto (comportamento observável) | Entregável | Suposição testável |
|---|---|---|---|
| emissor de NF-e | valida a pasta antes de emitir e corrige o campo apontado | guia de correção por código | o achado basta para corrigir |
| contador | recebe relatório HTML sem o XML do cliente | relatório só com nome do arquivo | o relatório sustenta a conversa |
| dono de comércio | não para a operação por rejeição evitável | validação de pasta inteira | o erro aparece antes da emissão |
| mantenedor | atualiza tabela oficial com fonte e data | subconjunto conferido contra a fonte | o ciclo de atualização é curto |
