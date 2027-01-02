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

## Teste de porta falsa e sensibilidade de preço, 29/12/2026

### Teste de porta falsa

A candidata desta rodada: comparação entre duas pastas de XML, antes e depois da correção, mostrando quais notas saíram do erro e quais entraram. Ela ainda não existe e não tem demanda provada. Se a janela for aberta, a porta aparece em relatorio da validação no aplicativo, logo depois de validar uma pasta com erro de grupo IBS e CBS, CST ou cClassTrib, onde a necessidade se apresenta no uso real, com texto que sugere a possibilidade sem prometer entrega. A hipótese registrada antes da exposição: quem corrigiu o emissor quer provar que a pasta nova ficou limpa sem reler nota por nota. O limiar também fica fechado antes: construir somente se, numa janela de 21 dias, os pedidos de aviso forem pelo menos 25 e superarem metade dos cliques registrados. Expostos, cliques e pedidos de aviso são contados durante a janela e escritos aqui antes de qualquer decisão de construir. Quem clicar encontra aviso honesto de que a funcionalidade ainda não existe, pode deixar pedido de aviso se quiser, não paga nada por algo inexistente e não entrega dado além desse pedido. Estado em 29/12/2026: teste não executado, sem contagem alguma afirmada. Ao fim da janela, retira-se a porta do ponto de exposição, tenha a funcionalidade sido construída ou não.

### Sensibilidade de preço de Van Westendorp

Antes de coletar qualquer resposta, o conceito precificado fica declarado: licença de equipe com tabela de cClassTrib mantida contra a fonte oficial, instalador assinado e suporte para a virada da NT 2025.002. Unidade de cobrança: reais por mês, por empresa que valida XML de NF-e e NFC-e antes de emitir. Quem responde: contador, analista fiscal e fornecedor de sistema emissor que validam nota antes da emissão. Amostra alvo, como estimativa de planejamento e não como fato: estimativa de planejamento: 30 respostas válidas antes de ler qualquer faixa. As quatro perguntas abertas são: a que preço esse conceito seria barato demais, a ponto de duvidar da qualidade; a que preço seria barato; a que preço seria caro; a que preço seria caro demais para considerar. Quem responder fora da ordem crescente entre as quatro tem a resposta contada como inválida, com o motivo registrado, e ela fica fora das curvas por critério declarado antes da coleta. Das respostas válidas saem as curvas acumuladas; a faixa aceitável fica entre o ponto de barateza marginal e o ponto de encarecimento marginal, e o ponto de indiferença e o ponto ótimo servem somente de referência de percepção, sem provar demanda. Preço publicado, se houver, nasce do cruzamento dessa faixa com custo, margem e teste real de compra. Estado em 29/12/2026: coleta não executada, nenhum preço afirmado; inválidas, curvas, pontos e decisão entram aqui quando a coleta acontecer.

## Escolha, prazo, pontuação, metas e jornada, 02/01/2027

### Análise conjunta de escolha

Decisão que esta análise sustenta: montar o validador mantido de XML de NF-e e NFC-e sem adivinhar o que emissor e contador valorizam entre tabela completa, relatório e conferência totalmente offline. Em vez de perguntar atributo por atributo, a pessoa escolhe entre perfis completos combinados, e a troca aceita em cada escolha revela o peso de cada atributo.
Quem escolhe: contador, emissor e dono de comércio que emitem nota e já viram a operação parar com o cliente esperando por CST ou cClassTrib errado. Só entra na amostra quem vive a situação descrita, com triagem registrada junto das respostas.
Atributos e níveis, tirados do produto real e das candidatas registradas neste documento:

- cobertura da validação: grupo IBS/CBS, CST, cClassTrib, vBC, modelo, chave e CRT; ou só presença do grupo; ou só formato dos códigos.
- tabela de cClassTrib embarcada: os 173 códigos oficiais com descrição conferida; ou subconjunto verificado com aviso fora da lista; ou sem tabela, só formato.
- relatório do lote: HTML para o contador e CSV para planilha, com campo exato e sugestão; ou só lista de erros na tela; ou só contagem de reprovadas.
- forma de uso: pasta inteira de XMLs offline no computador; ou arquivo a arquivo no navegador; ou serviço online com envio do XML.
- preço do validador mantido por ano: menor, intermediário ou maior dentro da faixa que a coleta de sensibilidade de preço indicar, sem valor fechado antes dela.

Proibição declarada antes de montar os perfis: nenhum perfil envia o XML para fora da máquina, garante aceitação pela SEFAZ ou transforma código fora da tabela embarcada em erro, porque a tabela oficial muda e o validador não reprova o que não conhece. Combinação proibida não entra em perfil nenhum, nem para testar limite.
Tarefa de escolha: em cada tarefa, dois ou três perfis completos lado a lado, mais a opção de não escolher nenhum. Estimativa de planejamento: 12 tarefas por pessoa, ordem dos perfis variando entre pessoas e perfil repetido de conferência no meio, sem aviso.
Hipótese declarada antes da coleta: conferir a pasta inteira sem enviar nada pesa mais que a tabela completa, e o campo exato para corrigir é obrigação, não enfeite do relatório. Hipótese é aposta registrada, não resultado.
Amostra alvo: estimativa de planejamento de 30 pessoas válidas do perfil acima, antes de ler qualquer utilidade. Não é contagem de gente já ouvida.
Leitura, só depois da coleta: utilidades parciais por nível e importância relativa de cada atributo, com a incerteza declarada ao lado. Simulação de perfil novo só dentro dos níveis testados, nunca extrapolando nível que ninguém escolheu. A decisão final cruza utilidade e importância com o custo de construir e manter cada nível e com teste real de uso ou de compra, porque escolha declarada em tarefa não é compra.
Registro: análise não executada até 02/01/2027, sem coleta, sem respondente e sem utilidade calculada. Nenhum número de demanda, preferência ou preço é afirmado aqui. Quando a coleta rodar, amostra real, tarefas aplicadas, utilidades parciais, importância relativa, simulações dentro dos níveis testados e a decisão tomada entram nesta seção, e a hipótese acima é conferida contra o resultado.

### Priorização MoSCoW por prazo fixo

Prazo fechado nomeado: 04/01/2027, quando o grupo IBS/CBS passa a ser obrigatório também para Simples Nacional e MEI nos modelos 55 e 65. A data não se move quando o trabalho aperta; quem cede é o escopo, rebaixando ou cortando requisito pelas categorias abaixo. Nenhuma data de cliente, demanda, usuário, métrica ou preço é afirmada como fato: o marco é do próprio produto e a classificação vale para esse prazo.
Repartição do esforço do prazo, como estimativa de planejamento: Must Have com 60 por cento, no teto de sessenta por cento ou abaixo dele; Should Have com 20 por cento; Could Have com 20 por cento, em torno de vinte por cento como contingência que absorve atraso sem tocar no núcleo. Must Have só entra quando, sem o item, a entrega perde o sentido ou fica ilegal, insegura ou inviável.

#### Must Have, sem o qual a entrega não sai neste prazo

- presença do grupo det/imposto/IBSCBS por item, com erro ou aviso conforme o CRT do emitente: sem separar regime normal de Simples, o validador reprova quem ainda não deve e absolve quem já deve.
- CST de três dígitos na tabela oficial de 18 códigos e cClassTrib de seis dígitos coerente com o CST: é a rejeição 1115 que para a operação com o cliente esperando.
- achado com campo exato, código estável, regra da Nota Técnica 2025.002 e sugestão de correção: erro sem endereço no XML não vira conserto no emissor.

#### Should Have, importante e cortável se o prazo apertar

- pasta inteira validada de uma vez, offline, com relatório em HTML e CSV: nota a nota na mão é exatamente o trabalho que o produto elimina.
- aviso, nunca erro, para cClassTrib fora do subconjunto embarcado de 31 códigos: a tabela oficial tem 173 códigos e muda; reprovar o desconhecido quebraria nota certa.

#### Could Have, contingência em torno de vinte por cento do esforço

- atualização das tabelas oficiais com um comando, conferindo a fonte: mantém a tabela viva depois do prazo, sem bloquear a entrega.
- exemplos sintéticos para testar sem nota real de cliente: ajuda a primeira experiência e entra com folga no prazo.

#### Won't Have this time, exclusão registrada para este prazo

- emissão ou transmissão da nota para a SEFAZ: validar antes é o produto; transmitir exige certificado, contingência e outra responsabilidade.
- cálculo de imposto, alíquota ou enquadramento tributário do emitente: quem decide enquadramento é o contador; o validador confere leiaute e tabela.

Item novo que aparecer no meio do prazo entra na fila e não empurra a data: quem cede é o escopo, nunca o prazo nomeado acima. Mudança de categoria só com registro datado nesta seção e motivo escrito, para a exclusão registrada não voltar por conversa informal.

### Pontuação RICE das iniciativas candidatas

A obrigatoriedade chega ao Simples e ao MEI em 04/01/2027, e a rejeição acontece na frente do cliente. As candidatas foram ordenadas por pegar o erro ainda na pasta de XMLs.

Período nomeado: janeiro de 2027. Alcance em pastas de XMLs validadas estimadas no cenário de planejamento: número declarado como estimativa de planejamento para comparar candidatas, nunca métrica de usuário, demanda ou receita afirmada como fato, porque não há medição de uso registrada neste documento. Impacto por pessoa na escala fixa de 3 maciço, 2 alto, 1 médio, 0,5 baixo e 0,25 mínimo. Confiança em 100, 80 ou 50 por cento conforme a evidência da estimativa. Esforço total de produto, design e engenharia em pessoas-mês, com mínimo de meio mês. Fórmula refeita em cada linha: pontuação igual a alcance vezes impacto vezes confiança, dividido pelo esforço.

| Iniciativa candidata | Alcance estimado | Impacto | Confiança | Esforço em pessoas-mês | Pontuação RICE |
|---|---|---|---|---|---|
| tabela de cClassTrib completa, dos 31 códigos embarcados para os 173 oficiais conferidos | 900 | 2 | 80 por cento | 1,5 | 960 |
| modo de linha de comando para barrar lote reprovado no processo de emissão | 550 | 2 | 80 por cento | 1 | 880 |
| relatório agrupado por emitente e por código de erro para o escritório contábil | 800 | 1 | 80 por cento | 1 | 640 |
| conferência dos valores de IBS e CBS contra a base declarada, além do vBC presente | 750 | 2 | 50 por cento | 1,5 | 500 |
| atualização assinada das tabelas com registro do que mudou e desde quando vale | 600 | 1 | 80 por cento | 1 | 480 |

Motivo de cada estimativa, na mesma ordem da tabela:

- tabela de cClassTrib completa, dos 31 códigos embarcados para os 173 oficiais conferidos: cada código fora da lista hoje vira aviso que o emissor precisa interpretar sozinho.
- modo de linha de comando para barrar lote reprovado no processo de emissão: portão automático não depende de alguém lembrar de arrastar a pasta.
- relatório agrupado por emitente e por código de erro para o escritório contábil: o contador corrige o padrão de erro, não nota isolada.
- conferência dos valores de IBS e CBS contra a base declarada, além do vBC presente: grupo presente com valor incoerente também volta rejeitado.
- atualização assinada das tabelas com registro do que mudou e desde quando vale: tabela velha em silêncio reprova nota certa com confiança.

Ordenação resultante: 1º tabela de cClassTrib completa, dos 31 códigos embarcados para os 173 oficiais conferidos (960); 2º modo de linha de comando para barrar lote reprovado no processo de emissão (880); 3º relatório agrupado por emitente e por código de erro para o escritório contábil (640); 4º conferência dos valores de IBS e CBS contra a base declarada, além do vBC presente (500); 5º atualização assinada das tabelas com registro do que mudou e desde quando vale (480). Limiar de corte deste ciclo: pontuação de 380 ou mais entra no próximo ciclo, o que seleciona 5 de 5 candidatas; abaixo do limiar, a iniciativa fica na fila e só sobe com estimativa nova registrada. A ordem não é regra rígida diante de dependência obrigatória ou item indispensável: item fora da ordem exige motivo escrito e datado nesta seção, e a tabela é reavaliada quando qualquer estimativa mudar.

### OKR do ciclo

O rumo do ciclo é a nota errada ser pega na pasta, antes da SEFAZ, sem nenhum XML sair da máquina. Validação que vaza nota de cliente reprova tudo, mesmo acertando o CST.

Ciclo declarado: primeiro trimestre de 2027. Objetivo qualitativo: emissor descobre o campo exato a corrigir antes de emitir, com a nota nunca saindo do próprio computador.
Resultados-chave mensuráveis, cada um com valor de partida verificável no estado atual do produto, meta do ciclo e evidência fácil de conferir. Nenhum cliente, demanda ou métrica de uso é inventado como fato: partida é o que o repositório mostra hoje e meta é compromisso de produto, não promessa a terceiro.

- Resultado-chave 1: códigos de cClassTrib embarcados com descrição conferida contra a fonte. Partida: 31 dos 173 códigos oficiais embarcados, conferidos em 07/12/2026. Meta: 173 de 173 códigos embarcados ou ausência nomeada código a código. Evidência: tabela versionada com a fonte e a data da conferência.
- Resultado-chave 2: achados com campo exato, código estável e sugestão de correção. Partida: achados já mostram campo, código como E_CST_FORMATO e sugestão. Meta: 100 por cento dos achados dos cenários com os três elementos. Evidência: cenários de XML sintético executados na suíte.
- Resultado-chave 3: requisições de rede durante a validação de uma pasta inteira. Partida: núcleo em Rust 100 por cento offline, sem envio do XML. Meta: 0 requisições provadas em auditoria de rede da versão entregue. Evidência: registro da auditoria amarrado à versão publicada.

Conferência ao longo do ciclo registrada e datada nesta seção, sem transformar a lista em lista de tarefas: resultado-chave descreve resultado, não atividade. Ao fim do ciclo, nota de 0 a 1 por resultado a partir da evidência, com média em torno de 0,6 a 0,7 tratada como sinal de ambição saudável e nota cheia repetida tratada como meta pouco ambiciosa para o ciclo seguinte. A nota nunca avalia pessoa.

### Mapeamento de histórias do usuário (story mapping, A206)

Pessoa da história: dono de comércio que emite NF-e e NFC-e e não pode parar a venda por rejeição. Começo nomeado: gerar os XMLs do dia no emissor. Fim nomeado: emitir com a pasta conferida e o relatório guardado para o contador. A espinha dorsal abaixo conta os passos na ordem em que a pessoa os vive, da esquerda para a direita, cada passo com frase curta de verbo e não nome de funcionalidade. Os detalhes pendurados em cada passo vão de cima para baixo, do indispensável ao refinamento, e os cortes horizontais formam fatias de entrega que atravessam a jornada inteira em vez de entregar uma parte perfeita com o resto faltando.

1. Escolher a pasta de XMLs:
   - arrastar a pasta dos modelos 55 e 65.
   - ou abrir um exemplo sintético para testar.
2. Ver quais notas reprovam:
   - separar erro de aviso por CRT do emitente.
   - ver a contagem de notas certas e reprovadas.
3. Entender o campo a corrigir:
   - abrir o achado com o caminho det/imposto/IBSCBS.
   - ler a regra da Nota Técnica e a sugestão.
4. Corrigir na origem:
   - ajustar CST e cClassTrib no emissor.
   - gerar os XMLs de novo sem editar nota na mão.
5. Revalidar e guardar a prova:
   - arrastar a pasta corrigida e ver o lote limpo.
   - exportar HTML para o contador ou CSV para a planilha.

Cortes de entrega, do esqueleto que anda ao refinamento:
- Esqueleto que anda: arrastar a pasta, ver a nota reprovada e o campo exato a corrigir, tudo offline.
- Fatia seguinte: relatório em HTML e CSV e aviso honesto para código fora da tabela.
- Fatia posterior: tabela completa dos 173 códigos e portão automático no processo de emissão.

Lacuna nomeada no mapa: o código fora dos 31 embarcados ainda exige interpretação do emissor; completar a tabela fecha essa lacuna. Lacuna escrita é trabalho visível na fila, nunca passo escondido da jornada. Quando um passo mudar de lugar ou uma fatia for cortada, o mapa é atualizado nesta seção com data e motivo, e a fatia entregue continua atravessando a história do começo ao fim.
