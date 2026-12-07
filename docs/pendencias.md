# Pendências e Decisões de Negócio — GECOR/COADM

Este documento consolida as decisões tomadas pela equipe de negócio e os pontos que permanecem em aberto para as próximas etapas do **Portal de Gerenciamento de Associados Falecidos**.

---

## 1. Decisões Confirmadas

As seguintes regras foram homologadas e vigoram como padrão do sistema:

1. **Contagem do Prazo Limite (60 Dias)**:
   - O prazo de 60 dias é contado estritamente em **dias corridos**, a partir da Data da Documentação Completa, sem ajuste ou prorrogação por finais de semana ou feriados.
   - Fórmula: `data_limite = data_documentacao_completa + 60 dias corridos`.
   - Sinalização de urgência na interface:
     - **Âmbar** (`0 <= dias_restantes <= 10`): prazo crítico (restando 10 dias ou menos).
     - **Vermelho** (`dias_restantes < 0`): vencido.
     - **Neutro**: regular (`dias_restantes > 10`).
     - Processos com status `pago` ou `indeferido` não recebem destaque de urgência de prazo.

2. **Critério de Competência dos Resgates**:
   - A competência contábil e operacional de um resgate é definida exclusivamente pela **Data da Documentação Completa**.
   - Essa data governa o agrupamento mensal na *Consolidação Mensal*, a apuração de métricas na *Visão Geral* e o filtro de período na tela de *Resgates a Herdeiros*.
   - *Escopo desta regra*: aplica-se estritamente ao processo de **Resgates a Herdeiros**.

3. **Padronização Estrita de Siglas**:
   - Manutenção das nomenclaturas e siglas oficiais sem expansões ou suposições de significado:
     - Rubricas Contábeis: `Cotas`, `DAP`, `RDC`, `Sobras`, `Rendimentos`.
     - Coberturas de Sinistro: `Prestamista`, `FQM`, `Sem cobertura`.
     - Processos e Unidades: `CNAB`, `GECOR/COADM`.

---

## 2. Dúvidas em Aberto (A Confirmar)

1. **Definição de "Resgates no Período" (Visão Geral)**:
   - Dado que a competência é fixada pela Data da Documentação Completa, confirmar se o indicador de topo deve computar todos os processos que tiveram documentação completada na competência (inclusive `indeferido`), ou se deve restringir-se a processos com status `pago` / `a pagar`.
   - *Premissa provisória adotada na Fase 1*: computa-se o total de processos cuja competência (documentação completa) pertença ao período filtrado, detalhando a quantidade de pagos e o valor total liquidado.

2. **Critério de Data / Competência de Sinistros e de Auxílio Funeral**:
   - O critério de competência baseado em documentação completa foi definido apenas para resgates. Para sinistros e auxílio funeral, qual data rege a competência mensal?
     - Opção A: Data do aviso de sinistro / requerimento do auxílio.
     - Opção B: Data do efetivo pagamento / liquidação.
     - Opção C: Data do falecimento do associado.
   - *Premissa provisória adotada na Fase 1*: nos dados fictícios de Sinistros, agrupa-se pelo mês do aviso para balanço com os pagamentos correspondentes; no Auxílio Funeral, agrupa-se pela competência contábil de pagamento do benefício.

3. **Projeções de Encerramento do Exercício de Auxílio Funeral**:
   - Requisitos de extrapolação ou estimativas futuras de consumo orçamentário não possuem fórmula atuarial ou regra homologada.
   - *Decisão*: Fora do escopo da Fase 1. O painel restringe-se ao demonstrativo contábil real: **Orçado x Realizado x Saldo Disponível** por competência mensal e acumulado.
