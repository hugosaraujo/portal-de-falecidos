# Contrato de Dados (API REST) — GECOR/COADM

Este documento define as respostas da API do backend (`server/`), que lê a planilha de controle local e é consumida por `src/services/dataService.ts`. Os tipos TypeScript correspondentes estão em `src/types/domain.ts` e são validados em runtime por `src/services/validators.ts`.

> [!IMPORTANT]
> - **Privacidade**: nenhuma resposta contém nome, CPF, inscrição, proposta, favorecidos, contatos, dados bancários ou observações. A inscrição é usada apenas em memória no backend.
> - **`null` = indisponível**: ausência de informação na fonte ou indicador cuja regra de negócio não foi validada. Nunca equivale a zero.
> - **Competência dos resgates** (decisão confirmada + P3): `YYYY-MM` da data da documentação completa, que é a coluna `Data` da aba *Resgates Falecidos Geral*.
> - **Siglas padrão**: `Cotas`, `DAP`, `RDC`, `Sobras`, `Rendimentos`, `Prestamista`, `FQM`, `Sem cobertura`, `CNAB`, `GECOR/COADM` — sem expansões.
> - **Parâmetros**: `competencia` (`todas` ou `YYYY-MM`), `status` (`todos` ou um `StatusProcesso`), `tipo` (`todos`, `Prestamista`, `FQM`, `Sem cobertura`). Parâmetros desconhecidos ou inválidos retornam `400 { "erro": "..." }`.

---

## Origem dos campos

| Aba (intervalo) | Uso |
| :-- | :-- |
| Resgates Falecidos Geral (A–J) | Resgates, Consolidação Mensal, Visão Geral, competências |
| Auxilio Funeral Geral (A–K) | Auxílio Funeral, Visão Geral |
| Sinistro (A–I) | Sinistros, Visão Geral, cobertura dos resgates (cruzamento P2) |
| Apropriação de Valores (A–O) | Valores Apropriados |

As abas *Resgates Falecidos Herdeiros*, *Resgates - Resumo*, *Auxilio Funeral - Controle* e *Sinistro Relatório* são modelos de relatório e não são lidas como fonte de registros.

---

## 1. `GET /api/resgates` → `ProcessoResgate[]`

Parâmetros: `competencia`, `status`. Ordenado pela data da documentação completa (mais recente primeiro).

```json
[
  {
    "id": "KXBQRMZD",
    "numeroProcesso": "#TMP-KXBQRMZD",
    "status": "pago",
    "tipo": "Prestamista",
    "dataEntrada": null,
    "dataDocumentacaoCompleta": "2024-09-01",
    "dataPagamento": "2024-09-20",
    "quantidadeHerdeiros": 3,
    "valorTotal": 84500.5,
    "valorApropriado": 52000.0,
    "valorNaoApropriado": 32500.5,
    "competencia": "2024-09",
    "alertas": []
  }
]
```

| Campo | Tipo | Origem / Regra | Status |
| :-- | :-- | :-- | :-- |
| `id`, `numeroProcesso` | `string` | Identificador opaco e temporário, único na carga; **não** é número oficial nem derivado da inscrição | Provisório (P17) |
| `status` | `StatusProcesso` | Col. D: `RESGATADO` → `pago`, `INDEFERIDO` → `indeferido`, `Em análise` → `em_analise`, `A pagar` → `a_pagar`. Status vazio, desconhecido ou de tipo inválido exclui a linha e gera registro no diagnóstico | Confirmado (P1) |
| `tipo` | `CoberturaResgate` | Cruzamento da inscrição com a aba Sinistro: `Prestamista`, `FQM`, `indeterminada` (ambas), `nao_identificada` (nenhuma) | Confirmado (P2) |
| `dataEntrada` | `string \| null` | Não disponível na fonte (sempre `null`) | Confirmado (P3) |
| `dataDocumentacaoCompleta` | `string \| null` | Col. A (`Data`), ISO `YYYY-MM-DD`; `null` se malformada | Confirmado (P3) |
| `dataPagamento` | `string \| null` | Col. F (`Data do Resgate`); `null` se ausente ou malformada (ex.: `ATÉ dd/mm`) | — |
| `quantidadeHerdeiros` | `number \| null` | Col. I (`Favorecidos`); `null` = desconhecida | P4 aberta |
| `valorTotal` | `number \| null` | Col. G (`Valor`) | — |
| `valorApropriado` | `number \| null` | Col. H; vazio = `null` | P5 aberta |
| `valorNaoApropriado` | `number \| null` | `valorTotal − valorApropriado` quando ambos existem | — |
| `competencia` | `string \| null` | `YYYY-MM` de `dataDocumentacaoCompleta` | Confirmado |
| `alertas` | `string[]` | Códigos de qualidade, ex.: `dataPagamento:data_invalida`, `pago_sem_data_pagamento`, `possivel_duplicado` | — |

O prazo (+60 dias corridos e destaque de urgência) é calculado na interface com `calcularPrazo60Dias` (`src/utils/calculations.ts`); sem `dataDocumentacaoCompleta`, não há prazo.

---

## 2. `GET /api/consolidacao` → `ConsolidacaoMensal[]`

Parâmetro: `competencia`. Agrupa os resgates pela competência da documentação completa; processos sem essa data não entram em nenhum mês. Inclui todos os status (premissa provisória — pendência 1).

```json
[
  {
    "competencia": "2024-09",
    "mesRotulo": "Set/2024",
    "quantidadeResgates": 10,
    "quantidadeHerdeiros": 20,
    "valorApropriado": 50000.0,
    "valorNaoApropriado": 150000.0,
    "valorTotal": 200000.0,
    "registrosIncompletos": { "quantidadeHerdeiros": 2, "valorApropriado": 1, "valorNaoApropriado": 1, "valorTotal": 0 }
  }
]
```

`registrosIncompletos` informa quantos processos não tinham a informação; quando maior que zero, a soma correspondente é **parcial**.

---

## 3. `GET /api/auxilio-funeral` → `AuxilioFuneralDados`

Parâmetro: `competencia`. O critério de competência do Auxílio Funeral **não foi validado** (pendência 2): `mensal` é sempre vazio e, com uma competência específica, todos os totais são `null`.

```json
{
  "mensal": [],
  "totais": {
    "orcado": null,
    "realizado": 98000.0,
    "saldo": null,
    "percentualUtilizado": null,
    "quantidadeBeneficios": 50,
    "pagosSemValor": 2
  }
}
```

| Campo | Regra | Status |
| :-- | :-- | :-- |
| `orcado`, `saldo`, `percentualUtilizado` | Orçamento inexistente na fonte → `null` | P8 aberta |
| `realizado` | Soma de `Valor` (col. E) dos registros com status `PAGO`; parcial se `pagosSemValor > 0` | P7 aberta |
| `quantidadeBeneficios` | Quantidade de registros com status `PAGO` | — |

---

## 4. `GET /api/sinistros` → `SinistrosDados`

Parâmetros: `competencia`, `tipo`. O critério de competência **não foi validado** (pendência 2): `mensal` é sempre vazio e, com uma competência específica, os totais são `null`. O filtro `tipo=Sem cobertura` retorna totais `null` (P9).

```json
{
  "mensal": [],
  "distribuicaoTipo": [
    { "tipo": "Prestamista", "quantidade": 30, "valor": 600000.0, "percentual": 75.0 },
    { "tipo": "FQM", "quantidade": 10, "valor": 200000.0, "percentual": 25.0 }
  ],
  "totais": {
    "avisadosQtd": null, "avisadosValor": null,
    "pagosQtd": 40, "pagosValor": 800000.0, "pagosSemValor": 0,
    "taxaLiquidacaoQtd": null, "taxaLiquidacaoValor": null,
    "semCoberturaQtd": 3, "ressarcidosQtd": 2, "ressarcidosValor": 15000.0
  }
}
```

| Campo | Regra | Status |
| :-- | :-- | :-- |
| `distribuicaoTipo` | Sinistros com situação `Pago`, por `Tipo Sinistralidade` (`Seguro Prestamista` → `Prestamista`, `FQM`); `percentual` sobre o valor pago | — |
| `avisados*`, `taxaLiquidacao*` | `Data Aviso` vazia na fonte → `null` | P11 aberta |
| `semCoberturaQtd` | Situação `Sem cobertura` (tratada como situação, não modalidade) | P9 aberta |
| `ressarcidosQtd/Valor` | Situação `RESSARCIDO` | P10 aberta |

Registros após o subcabeçalho embutido da aba ficam fora dos agregados e do cruzamento de cobertura (P15).

---

## 5. `GET /api/valores-apropriados` → `ValorApropriadoRubrica[]`

Parâmetro: `competencia`. Sem critério de período definido (P14): com uma competência específica, os valores são `null`.

```json
[
  { "rubricaId": "cotas", "rubricaNome": "Cotas", "valorResgatado": 125000.0, "valorRestante": null, "valorTotal": null, "percentualResgatado": null, "registrosDesconsiderados": 1 }
]
```

| Rubrica | Valor resgatado (origem) |
| :-- | :-- |
| Cotas | `VALOR RESGATADO_COTAS_CAPITAL_PAGAR` (col. L) |
| DAP | `VALOR RESGATADO__CREDORES_DIVERSOS_DAP` (col. M) |
| RDC | `VALOR RESGATADO__CREDORES_DIVERSOS_RDC` (col. N) |
| Sobras | `VALOR RESGATADO__CREDITOS_DIVERSOS_SOBRAS` (col. O) |
| Rendimentos | Sem coluna na fonte → `null` (P12) |

`valorRestante`, `valorTotal` e `percentualResgatado` dependem da interpretação das colunas `SALDO_*` e são `null` (P13). Células com fórmulas inconsistentes (referências a células ou funções, ex.: `SUM(E:K)`), valores negativos ou inválidos são desconsideradas e contadas em `registrosDesconsiderados`.

---

## 6. `GET /api/visao-geral` → `IndicadoresVisaoGeral`

Parâmetro: `competencia`.

| Campo | Regra |
| :-- | :-- |
| `totalResgatesPeriodo` | Processos com competência no período (todos os status — pendência 1) |
| `valorTotalResgatado` | Soma de `valorTotal` dos processos `pago`; parcial se `resgatesPagosSemValor > 0` |
| `orcamentoAuxilioTotal`, `percentualAuxilioFuneralUsado` | `null` (P8) |
| `realizadoAuxilioTotal` | Igual a `/api/auxilio-funeral` (`null` com competência específica) |
| `sinistrosPagosQtd`, `sinistrosPagosValor` | Igual a `/api/sinistros` (`null` com competência específica) |
| `sinistrosAvisados*`, `sinistrosPagosSobreAvisadosPercentual` | `null` (P11) |

---

## 7. `GET /api/competencias` → `{ valor: "YYYY-MM", rotulo: "Mmm/AAAA" }[]`

Competências presentes nos resgates (data da documentação completa), em ordem cronológica.

---

## 8. `GET /api/diagnostico` → `Diagnostico`

Qualidade da carga, sem conteúdo de células.

```json
{
  "carregadoEm": "2026-01-15T12:00:00.000Z",
  "arquivoModificadoEm": "2026-01-10T12:00:00.000Z",
  "statusResgateObservados": ["pago", "indeferido"],
  "abas": [
    {
      "aba": "Sinistro",
      "registrosLidos": 40,
      "registrosExcluidos": [{ "motivo": "subcabecalho_embutido", "quantidade": 1, "linhas": [35] }],
      "alertas": [{ "codigo": "data_invalida", "coluna": "E", "quantidade": 1, "linhas": [12] }]
    }
  ],
  "limitacoes": [
    { "modulo": "sinistros", "indicador": "Avisados e taxas de liquidação", "motivo": "...", "pendencia": "P11" }
  ]
}
```

`statusResgateObservados` lista os códigos de status encontrados na carga completa de resgates, independentemente dos filtros. O campo pode estar ausente em versões anteriores da API. Os cartões de Em análise e A pagar mostram `—` quando o status não aparece na carga e `0` quando aparece na carga, mas está ausente do resultado filtrado.

`linhas` lista até 50 números de linha da planilha por regra. `limitacoes` alimenta o aviso "Limitações dos dados nesta tela" de cada painel.
