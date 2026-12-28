# Pendências e Decisões de Negócio — GECOR/COADM

Este documento consolida as decisões tomadas pela equipe de negócio e os pontos que permanecem em aberto para as próximas etapas do **Portal de Gerenciamento de Associados Falecidos**.

Os códigos P1–P17 referem-se à análise da planilha de origem em [`analise-planilha-fonte-de-dados.md`](analise-planilha-fonte-de-dados.md), §7.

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

4. **P1 — Status dos Resgates** *(validada em 07/12/2026)*:
   - `RESGATADO` → `pago`; `INDEFERIDO` → `indeferido`.
   - `RESGATADO` significa necessariamente que o pagamento foi efetuado. A ausência ou inconsistência da data de pagamento não altera o status, mas gera alerta no diagnóstico.
   - `Em análise` → `em_analise`; `A pagar` → `a_pagar`. Os registros entram no portal quando o status correspondente é informado na coluna D.

5. **P2 — Modalidade de Cobertura** *(validada em 07/12/2026)*:
   - Contratos celebrados até 31/10/2025 pertencem à modalidade Prestamista; a partir de 01/11/2025, à modalidade FQM. A modalidade permanece vinculada ao contrato, independentemente da data do falecimento.
   - Autorizado o cruzamento entre as abas *Resgates Falecidos Geral* e *Sinistro* pela inscrição (mesmo cooperado), exclusivamente no backend e sem exposição da inscrição:
     - correspondências exclusivamente Prestamista → **Prestamista**;
     - correspondências exclusivamente FQM → **FQM**;
     - correspondências com ambas as modalidades → **cobertura indeterminada**;
     - nenhuma correspondência → **cobertura não identificada** (não confundir com *Sem cobertura*).
   - Não inferir a modalidade pela data do falecimento, da documentação ou do resgate.

6. **P3 — Data da Documentação Completa** *(validada em 07/12/2026)*:
   - A coluna A (`Data`) da aba *Resgates Falecidos Geral* é a data de recebimento da documentação completa.
   - Usada para competência mensal dos resgates, Consolidação Mensal, indicadores correspondentes da Visão Geral, prazo de 60 dias corridos e regras de urgência.
   - A data de entrada inicial do processo não está disponível na fonte. A data da documentação completa **não** é usada como substituta (`dataEntrada = null`).

7. **Fonte de Dados e Privacidade** *(07/12/2026)*:
   - A fonte é a planilha real, lida localmente e somente para leitura pelo backend Node.js (`server/`), carregada em memória na inicialização. Sem banco de dados nesta etapa.
   - Dados pessoais não saem do backend; identificadores expostos são opacos e temporários (ver P17).

---

## 2. Dúvidas em Aberto (A Confirmar)

Enquanto abertas, o sistema **não inventa respostas**: as informações afetadas são exibidas como indisponíveis (`—`) ou como somas parciais sinalizadas, e cada limitação aparece em `/api/diagnostico` e na tela correspondente.

- **Status operacionais de resgate na fonte**. Confirmar as grafias adotadas na planilha quando a fonte começar a registrar os processos em andamento. A importação reconhece `Em análise` e `A pagar`; sem ocorrência do status na carga, o cartão correspondente exibe `—`.

1. **Definição de "Resgates no Período" (Visão Geral)**:
   - Confirmar se o indicador de topo deve computar todos os processos com documentação completa na competência (inclusive `indeferido`) ou apenas `pago` / `a pagar`.
   - *Premissa provisória em uso*: computa todos os status; o mesmo vale para a Consolidação Mensal.

2. **Critério de Data / Competência de Sinistros e de Auxílio Funeral**:
   - Opção A: data do aviso / requerimento; Opção B: data do pagamento / liquidação; Opção C: data do falecimento.
   - *Tratamento atual*: nenhuma data alternativa é adotada. As séries mensais desses módulos ficam indisponíveis e os totais referem-se a toda a base (indisponíveis quando um período é selecionado).

3. **Projeções de Encerramento do Exercício de Auxílio Funeral**:
   - *Decisão*: fora do escopo. O painel restringe-se a Orçado x Realizado x Saldo.

4. **Pendências da planilha de origem (P4–P17)** — detalhes em `analise-planilha-fonte-de-dados.md`, §7:

   | ID | Pergunta | Tratamento provisório |
   | :-- | :-- | :-- |
   | P4 | `Favorecidos` vazio em resgate concluído | Quantidade de herdeiros desconhecida (`null`); somas sinalizadas como parciais |
   | P5 | `Valor Apropriado` vazio equivale a zero? | `null`; somas parciais sinalizadas |
   | P6 | Significado de `ATÉ dd/mm` em datas de resgate/pagamento | Data inválida (`null`) com alerta; ano não é presumido |
   | P7 | Auxílio: `PAGO` sem valor / `INDEFERIDO` com valor | Realizado = soma dos `PAGO` com valor (parcial); `INDEFERIDO` não entra |
   | P8 | Orçamento mensal do Auxílio Funeral | Orçado, saldo e % utilizado indisponíveis |
   | P9 | `Sem cobertura`: modalidade ou situação? | Tratado como situação, exibido fora da distribuição por modalidade |
   | P10 | Exibição de sinistros `RESSARCIDO` | Contagem e valor exibidos separadamente |
   | P11 | Coluna da data de aviso do sinistro | Avisados e taxas de liquidação indisponíveis |
   | P12 | Composição de `Rendimentos` e valor resgatado | Valor resgatado de Rendimentos indisponível |
   | P13 | Colunas `SALDO_*`: saldo original ou restante? | Valor restante, total e % resgatado indisponíveis |
   | P14 | Período em Valores Apropriados | Valores da base inteira; indisponíveis com período selecionado |
   | P15 | Registros após o subcabeçalho da aba Sinistro | Fora dos agregados e do cruzamento de cobertura |
   | P16 | Duplicidades: lançamentos legítimos ou erro? | Mantidos e sinalizados no diagnóstico |
   | P17 | Identificador de processo | Identificador opaco e temporário por carga (ver proposta abaixo) |

---

## 3. Proposta Técnica para P17 (Identificador de Processo)

O identificador HMAC truncado proposto na análise foi descartado (risco de colisões e múltiplos registros com a mesma inscrição e data). Proposta para validação:

1. **Preferencial — número oficial**: se existir um número de processo no sistema de origem, incluí-lo como coluna da planilha. Resolve unicidade, estabilidade e rastreabilidade sem derivar nada da inscrição.
2. **Alternativa — registro local de identificadores**: o backend mantém, fora do repositório e com acesso restrito, um arquivo de correspondência `HMAC-SHA256(chave secreta, inscrição + data da documentação + ordem de ocorrência)` → número sequencial (`#000001`, `#000002`…):
   - *Unicidade*: o número é atribuído sequencialmente; não há truncamento nem colisão.
   - *Privacidade*: o arquivo guarda apenas hashes completos (não reversíveis sem a chave, mantida no `.env`) e números sequenciais; a API expõe só o número.
   - *Duplicidades*: a "ordem de ocorrência" diferencia registros com mesma inscrição e data; continuam sinalizados como possíveis duplicados.
   - *Estabilidade*: o mesmo registro recebe o mesmo número entre cargas; mudanças de ordem ou correções de data geram novo número (registradas no diagnóstico).
3. **Situação atual**: identificadores `#TMP-XXXXXXXX` aleatórios, únicos apenas dentro da carga e alterados a cada reinício, explicitamente sem valor oficial.
