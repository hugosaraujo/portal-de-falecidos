# Contrato de Dados (Data Contract) — GECOR/COADM

Este documento define formalmente a especificação dos arquivos JSON que serão gerados pelo script Python a partir das planilhas de controle e consumidos pelo módulo de serviço `src/services/dataService.ts`.

> [!IMPORTANT]
> - **Regra de Privacidade**: Nenhum dado pessoal (nome, CPF, contato ou conta bancária) consta nos dados. Cada processo é identificado por `#XXXX`.
> - **Decisão Homologada**: A competência contábil de um resgate é definida exclusivamente pela **Data da Documentação Completa** (`dataDocumentacaoCompleta`).
> - **Siglas Padrão**: Não inventar ou deduzir significados para as siglas. Usar estritamente: `Cotas`, `DAP`, `RDC`, `Sobras`, `Rendimentos`, `Prestamista`, `FQM`, `Sem cobertura`, `CNAB`, `GECOR/COADM`.
> - Campos assinalados com **[A confirmar]** representam pontos em aberto que serão validados com as planilhas reais.

---

## 1. Processos de Resgates a Herdeiros (`resgates.json`)

Armazena a relação individual de processos de resgate a sucessores.

### Schema JSON
```json
[
  {
    "id": "1042",
    "numeroProcesso": "#1042",
    "status": "em_analise",
    "tipo": "Prestamista",
    "dataEntrada": "2024-08-10",
    "dataDocumentacaoCompleta": "2024-09-01",
    "quantidadeHerdeiros": 3,
    "valorTotal": 84500.50,
    "valorApropriado": 52000.00,
    "valorNaoApropriado": 32500.50,
    "competencia": "2024-09"
  }
]
```

### Dicionário de Campos
| Campo | Tipo TypeScript | Formato / Valores Permitidos | Descrição | Status |
| :--- | :--- | :--- | :--- | :--- |
| `id` | `string` | String numérica (ex.: `"1042"`) | Identificador único interno | Confirmado |
| `numeroProcesso` | `string` | `"#"` + número (ex.: `"#1042"`) | Código público visível do processo | Confirmado |
| `status` | `StatusProcesso` | `"em_analise" \| "a_pagar" \| "pago" \| "indeferido"` | Situação do processo na esteira | Confirmado |
| `tipo` | `TipoSeguro` | `"Prestamista" \| "FQM" \| "Sem cobertura"` | Cobertura de seguro associada | Confirmado |
| `dataEntrada` | `string` | ISO 8601 (`"YYYY-MM-DD"`) | Data do protocolo inicial de óbito | Confirmado |
| `dataDocumentacaoCompleta`| `string` | ISO 8601 (`"YYYY-MM-DD"`) | Marco de início do prazo de 60 dias corridos e definição da competência | Confirmado |
| `quantidadeHerdeiros` | `number` | Inteiro $\ge 1$ | Número de sucessores habilitados | Confirmado |
| `valorTotal` | `number` | Decimal $\ge 0$ | Valor total bruto do processo (R$) | Confirmado |
| `valorApropriado` | `number` | Decimal $\ge 0$ | Valor com apropriação efetuada (R$) | Confirmado |
| `valorNaoApropriado` | `number` | Decimal $\ge 0$ | Valor pendente de apropriação (R$) | Confirmado |
| `competencia` | `string` | `"YYYY-MM"` | Derivada de `dataDocumentacaoCompleta` | Confirmado |

---

## 2. Consolidação Mensal (`consolidacao.json`)

Série histórica dos últimos 6 meses com os totais consolidados de resgates e herdeiros.

### Schema JSON
```json
[
  {
    "competencia": "2024-05",
    "mesRotulo": "Mai/2024",
    "quantidadeResgates": 28,
    "quantidadeHerdeiros": 64,
    "valorApropriado": 1420500.00,
    "valorNaoApropriado": 380200.00,
    "valorTotal": 1800700.00
  }
]
```

### Dicionário de Campos
| Campo | Tipo TypeScript | Formato / Valores | Descrição | Status |
| :--- | :--- | :--- | :--- | :--- |
| `competencia` | `string` | `"YYYY-MM"` | Ano e mês contábil | Confirmado |
| `mesRotulo` | `string` | `"Mmm/AAAA"` | Rótulo formatado para exibição | Confirmado |
| `quantidadeResgates` | `number` | Inteiro $\ge 0$ | Total de processos na competência | Confirmado |
| `quantidadeHerdeiros` | `number` | Inteiro $\ge 0$ | Total de herdeiros atendidos | Confirmado |
| `valorApropriado` | `number` | Decimal (R$) | Montante apropriado | Confirmado |
| `valorNaoApropriado` | `number` | Decimal (R$) | Montante não apropriado | Confirmado |
| `valorTotal` | `number` | Decimal (R$) | `valorApropriado + valorNaoApropriado` | Confirmado |

---

## 3. Auxílio Funeral (`auxilio-funeral.json`)

Execução orçamentária mensal do auxílio funeral (Orçado x Realizado x Saldo).

### Schema JSON
```json
[
  {
    "competencia": "2024-05",
    "mesRotulo": "Mai/2024",
    "orcado": 160000.00,
    "realizado": 128500.00,
    "saldo": 31500.00,
    "percentualUtilizado": 80.31,
    "quantidadeBeneficios": 26
  }
]
```

### Dicionário de Campos
| Campo | Tipo TypeScript | Formato / Valores | Descrição | Status |
| :--- | :--- | :--- | :--- | :--- |
| `competencia` | `string` | `"YYYY-MM"` | Mês de competência orçamentária | **[A confirmar critério]** |
| `mesRotulo` | `string` | `"Mmm/AAAA"` | Rótulo formatado | Confirmado |
| `orcado` | `number` | Decimal (R$) | Dotação orçamentária aprovada | Confirmado |
| `realizado` | `number` | Decimal (R$) | Despesa efetivamente realizada | Confirmado |
| `saldo` | `number` | Decimal (R$) | `orcado - realizado` | Confirmado |
| `percentualUtilizado`| `number` | Decimal (0 a 100) | `(realizado / orcado) * 100` | Confirmado |
| `quantidadeBeneficios`| `number` | Inteiro $\ge 0$ | Total de auxílios pagos no mês | **[A confirmar]** |

---

## 4. Sinistros (`sinistros.json`)

Acompanhamento de avisos versus pagamentos e distribuição por modalidade de cobertura.

### Schema JSON
```json
{
  "mensal": [
    {
      "competencia": "2024-05",
      "mesRotulo": "Mai/2024",
      "avisadosQtd": 34,
      "avisadosValor": 1720000.00,
      "pagosQtd": 29,
      "pagosValor": 1465000.00,
      "taxaLiquidacaoQtd": 85.29,
      "taxaLiquidacaoValor": 85.17
    }
  ],
  "distribuicaoTipo": [
    {
      "tipo": "Prestamista",
      "quantidade": 152,
      "valor": 7760000.00,
      "percentual": 65.5
    },
    {
      "tipo": "FQM",
      "quantidade": 61,
      "valor": 3080000.00,
      "percentual": 26.0
    },
    {
      "tipo": "Sem cobertura",
      "quantidade": 19,
      "valor": 1010000.00,
      "percentual": 8.5
    }
  ]
}
```

### Dicionário de Campos
| Campo | Tipo TypeScript | Formato / Valores | Descrição | Status |
| :--- | :--- | :--- | :--- | :--- |
| `mensal[].competencia` | `string` | `"YYYY-MM"` | Mês de referência | **[A confirmar critério]** |
| `mensal[].avisadosQtd` | `number` | Inteiro $\ge 0$ | Quantidade de sinistros avisados | Confirmado |
| `mensal[].avisadosValor`| `number` | Decimal (R$) | Valor total avisado no mês | Confirmado |
| `mensal[].pagosQtd` | `number` | Inteiro $\ge 0$ | Quantidade de sinistros pagos | Confirmado |
| `mensal[].pagosValor` | `number` | Decimal (R$) | Valor total liquidado no mês | Confirmado |
| `mensal[].taxaLiquidacaoQtd` | `number` | Decimal (0 a 100) | `(pagosQtd / avisadosQtd) * 100` | Confirmado |
| `mensal[].taxaLiquidacaoValor` | `number` | Decimal (0 a 100) | `(pagosValor / avisadosValor) * 100` | Confirmado |
| `distribuicaoTipo[].tipo` | `TipoSeguro` | `"Prestamista" \| "FQM" \| "Sem cobertura"` | Modalidade de cobertura | Confirmado |
| `distribuicaoTipo[].quantidade` | `number` | Inteiro $\ge 0$ | Quantidade acumulada | Confirmado |
| `distribuicaoTipo[].valor` | `number` | Decimal (R$) | Valor financeiro acumulado | Confirmado |
| `distribuicaoTipo[].percentual` | `number` | Decimal (0 a 100) | Proporção sobre o total | Confirmado |

---

## 5. Valores Apropriados por Rubrica (`valores-apropriados.json`)

Demonstrativo por rubrica contábil das contas de passivo dos associados falecidos.

### Schema JSON
```json
[
  {
    "rubricaId": "cotas",
    "rubricaNome": "Cotas",
    "valorResgatado": 4250000.00,
    "valorRestante": 530000.00,
    "valorTotal": 4780000.00,
    "percentualResgatado": 88.91
  },
  {
    "rubricaId": "dap",
    "rubricaNome": "DAP",
    "valorResgatado": 2340000.00,
    "valorRestante": 340000.00,
    "valorTotal": 2680000.00,
    "percentualResgatado": 87.31
  },
  {
    "rubricaId": "rdc",
    "rubricaNome": "RDC",
    "valorResgatado": 1820000.00,
    "valorRestante": 210000.00,
    "valorTotal": 2030000.00,
    "percentualResgatado": 89.66
  },
  {
    "rubricaId": "sobras",
    "rubricaNome": "Sobras",
    "valorResgatado": 810000.00,
    "valorRestante": 95000.00,
    "valorTotal": 905000.00,
    "percentualResgatado": 89.50
  },
  {
    "rubricaId": "rendimentos",
    "rubricaNome": "Rendimentos",
    "valorResgatado": 560000.00,
    "valorRestante": 52000.00,
    "valorTotal": 612000.00,
    "percentualResgatado": 91.50
  }
]
```

### Dicionário de Campos
| Campo | Tipo TypeScript | Formato / Valores | Descrição | Status |
| :--- | :--- | :--- | :--- | :--- |
| `rubricaId` | `string` | `"cotas" \| "dap" \| "rdc" \| "sobras" \| "rendimentos"` | Chave programática da rubrica | Confirmado |
| `rubricaNome` | `string` | `"Cotas" \| "DAP" \| "RDC" \| "Sobras" \| "Rendimentos"` | Nome da rubrica (sem expansões) | Confirmado |
| `valorResgatado` | `number` | Decimal $\ge 0$ | Valor já resgatado pelos herdeiros | Confirmado |
| `valorRestante` | `number` | Decimal $\ge 0$ | Saldo que resta a resgatar | Confirmado |
| `valorTotal` | `number` | Decimal $\ge 0$ | `valorResgatado + valorRestante` | Confirmado |
| `percentualResgatado` | `number` | Decimal (0 a 100) | `(valorResgatado / valorTotal) * 100` | Confirmado |
