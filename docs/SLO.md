# SLO e recuperação — nota-certa

- **Objetivo:** demonstração/serviço disponível e íntegro; orçamento
  de erro mensal de 1% das verificações de uptime (quando há uptime).
- **Detecção:** workflow de uptime/console do CI; falha abre alerta e
  só fecha com recuperação verificada, nunca por silêncio.
- **Recuperação:** rollback pela release anterior (docs/ROLLBACK.md);
  dado local do usuário não é tocado pela recuperação.
- **Revisão:** SLO e orçamento revistos a cada rotação de especialistas.

## Capacidade na máquina de quem emite (29/12/2026)

Não há serviço com demanda variável: a varredura roda no computador da
pessoa, com teto de 500 arquivos por varredura e de 5.000.000 de bytes
por XML, que são os limites que protegem memória e tempo de leitura.
São 0 processos de servidor e 0 conexões; margem de pico e perda de
instância não se aplicam, e sem Kubernetes não há orçamento de
interrupção de pods. A cota a observar é o tamanho da pasta conferida,
declarado nos tetos acima. Revisar se a validação virar serviço
hospedado.

## Quando chamar uma pessoa (ESP-20, 2026-12-30)

Chame uma pessoa quando o validador aprovar nota que a regra reprova,
ou travar a conferencia de uma pasta inteira em dia de emissao, e
houver gesto util ao alcance, como orientar a nao emitir, voltar a
versao anterior ou corrigir a regra publicada. Urgencia do prazo,
acao possivel e impacto visivel precisam andar juntos. Arquivo
isolado ilegivel, recusado com motivo claro, e comportamento
esperado e nao acorda ninguem.
