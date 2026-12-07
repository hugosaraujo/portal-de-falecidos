# Análise da planilha como fonte de dados — Portal de Falecidos

> Data da análise: 07/12/2026 · Planilha original analisada em modo somente leitura (não foi alterada).
> Este relatório não contém dados pessoais: nomes, CPFs, inscrições, propostas, contatos e observações foram avaliados apenas por contagem e padrão de preenchimento. Números de linha referem-se à planilha original (linha 1 = cabeçalho).
> Valores monetários agregados foram omitidos de propósito; podem ser recalculados localmente para conferência.

> **Atualização (07/12/2026):** P1, P2 e P3 foram validadas e a implementação do backend foi autorizada. Decisões e tratamento provisório das demais pendências: [`pendencias.md`](pendencias.md). Contrato da API: [`contrato-de-dados.md`](contrato-de-dados.md). A proposta de identificador HMAC truncado (§6.4) foi substituída pela proposta em `pendencias.md` §3. A ExcelJS (§6.5) foi reprovada no `npm audit`; o backend usa leitor `.xlsx` próprio.

---

## 1. Estrutura da planilha

Arquivo: `docs/planilhas-resgate-apropriacao/Planilhas_Resgate_Apropriação_Auxilio_Sinistro_Prestamista_PREENCHIDOS.xlsx` (≈2,6 MB, 8 abas, sem nomes definidos e sem tabelas do Excel; filtros automáticos nas abas de dados).

**Visão geral:** 4 abas têm dados (registros individuais). As outras 4 são **apenas modelos**: têm uma única linha com textos de exemplo como `<mês/ano>` e descrevem o relatório agregado desejado, mas não trazem dados.

| Aba | Tipo | Registros | Colunas | Fórmulas |
| :--- | :--- | ---: | ---: | ---: |
| Resgates Falecidos Geral | Dados | 2.913 (+2 linhas vazias) | 10 (A–J) | 14 |
| Resgates Falecidos Herdeiros | **Modelo** | 0 | 7 | 0 |
| Resgates - Resumo | **Modelo** | 0 | 6 | 0 |
| Auxilio Funeral Geral | Dados | 2.333 | 11 (A–K) | 1 |
| Auxilio Funeral - Controle | **Modelo** | 0 | 6 | 0 |
| Sinistro | Dados | 1.941 (inclui 1 subcabeçalho) | 9 (A–I) | 0 |
| Sinistro Relatório | **Modelo** | 0 | 4 | 0 |
| Apropriação de Valores | Dados | 27.686 | 15 (A–O) | 20 |

Obs.: a área usada da aba *Resgates Falecidos Geral* vai até a coluna XFD (formatação aplicada à linha inteira). A leitura deve ficar restrita a A–J.

### 1.1 Resgates Falecidos Geral

| Col. | Cabeçalho | Tipo predominante | Vazios | Observações |
| :-- | :-- | :-- | --: | :-- |
| A | Data | data | 0 | 9 textos com data malformada (`17//06/2024`, `30/05/202`, `05/0/2023`, `07/07/2021 1`…); anos 1912 (linha 377) e 2012 (linhas 608, 619) |
| B | Inscrição | inteiro | 0 | **Pessoal.** 3 valores como texto (com tab/quebra de linha ou letras) |
| C | Nome | texto | 0 | **Pessoal** |
| D | Status | texto | 0 | Só `RESGATADO` (2.642) e `INDEFERIDO` (271) |
| E | Manifestação GEJUR | data | 59 | 9 textos (`27/03/20203`, `PARCIALMENTE`, `INDEFERIDO`, `18//11/2025`…) |
| F | Data do Resgate | data | 279 | 21 textos `ATÉ dd/mm` (sem ano); 9 datas futuras (até 07/2027) |
| G | Valor | decimal | 1 | 267 zeros (indeferidos); 10 fórmulas de soma de parcelas (`=a+b+c`) |
| H | Valor Apropriado | decimal | 126 | 2.508 zeros; 279 com valor > 0 |
| I | Favorecidos | inteiro | 357 | Quantidade de herdeiros (1 a 22); 1 célula com espaço em branco |
| J | OBSERVAÇÕES | — | 2.913 | Coluna totalmente vazia |

### 1.2 Auxilio Funeral Geral

| Col. | Cabeçalho | Tipo | Vazios | Observações |
| :-- | :-- | :-- | --: | :-- |
| A | Data | data | 0 | 5 datas futuras: 2027 (3), 2028, 2029 (linhas 2330–2334) |
| B | Inscrição | inteiro | 4 | **Pessoal.** Linhas 1476–1479 sem inscrição e sem nome |
| C | Nome | texto | 4 | **Pessoal** |
| D | Status | texto | 0 | `Pago` (1.515), `PAGO` (647), `Indeferido` (171): diferença só de caixa |
| E | Valor | decimal | 224 | Valor fixo por ano (ex.: um único valor predominante em cada ano de 2022 a 2026) |
| F | Data do Pagamento | data | 196 | 12× `28/04/20203`; 9 textos `ATÉ dd/mm` |
| G | Favorecido | texto | 47 | **Pessoal** |
| H | CPF | — | 2.333 | **Pessoal.** Totalmente vazia |
| I | Contatos | texto | 2.331 | **Pessoal**, 2 preenchidas |
| J | Dados bancários | — | 2.333 | **Pessoal.** Totalmente vazia |
| K | OBSERVAÇÕES | texto livre | 2.035 | 298 preenchidas; texto livre pode conter dado pessoal |

Fórmula: `A412 = A411`.

### 1.3 Sinistro

| Col. | Cabeçalho | Tipo | Vazios | Observações |
| :-- | :-- | :-- | --: | :-- |
| A | Data Aviso | — | 1.940 | **Coluna vazia**: só a linha 1938 tem o texto `<data do recebimento da documentação>` |
| B | Tipo Sinistralidade | texto | 0 | `Seguro Prestamista` (1.660), `FQM` (281) |
| C | Insc.: | inteiro | 0 | **Pessoal** |
| D | Nome | texto | 0 | **Pessoal** |
| E | Data Evento | data | 0 | 33 como texto (datas válidas `dd/mm/aaaa` gravadas como texto, 1× `08/12/204`); desde 2017 |
| F | Recebimento Cert. Obito (FQM) / Dt.Trasm (Seguro) | data | 4 | `10/11/20026`; 3 datas gravadas como texto |
| G | Situação | texto | 0 | `Pago` (1.902), `RESSARCIDO` (20), `Sem cobertura` (19) |
| H | Data Pagamento do Sinistro | data | 19 | Vazia exatamente nos 19 `Sem cobertura`; 1× `30 e 14/04` |
| I | Valor Sinistro | decimal | 19 | 22 valores como texto `R$ 19.966,07` (com espaços não separáveis), linhas 543–1938 |

**A linha 1938 é um subcabeçalho embutido** (`Data do óbito`, `Dt/transm.`, `Data`, `Valor ressarcido`), seguido de 4 registros. Os 20 `RESSARCIDO` estão nas linhas 1888–1934.

### 1.4 Apropriação de Valores

| Col. | Cabeçalho | Tipo | Vazios | Observações |
| :-- | :-- | :-- | --: | :-- |
| A | Inscrição | inteiro | 0 | **Pessoal.** 13.576 inscrições distintas em 27.686 linhas |
| B | Nome | texto | 4.936 | **Pessoal** |
| C | PROPOSTA | inteiro | 4.913 | **Pessoal/identificador.** Linhas sem nome sempre têm proposta e vice-versa (dois formatos de origem misturados) |
| D | DATA_CONTABIL | data | 40 | 57× `1//11/2024` (linhas 12721–12777); concentrações em 07/2014, 02/2015 e 07/2019; sem lançamentos de 2016 a 2018 |
| E | SALDO_COTAS_CAPITAL_PAGAR | decimal | 273 | ≥ 0 |
| F | SALDO_CREDORES_DIVERSOS_DAP | decimal | 6.527 | ≥ 0 |
| G | SALDO_CREDORES_DIVERSOS_RDC | decimal | 6.527 | ≥ 0 |
| H | SALDO_CREDITOS_DIVERSOS_SOBRAS | decimal | 6.254 | ≥ 0 |
| I | RENDIMENTOS_DAP | decimal | 13.196 | ≥ 0 |
| J | RENDIMENTOS_RDC | decimal | 16.659 | ≥ 0 |
| K | Data Resgate | data | 26.483 | 1.203 preenchidas; 3 com duas datas na mesma célula (`dd/mm/aaaa e dd/mm/aaaa`) |
| L | VALOR RESGATADO_COTAS_CAPITAL_PAGAR | decimal | 23.102 | 56 números como texto com vírgula (`999,99`); 1 negativo (linha 10499, fórmula `=J10499-4134.04`) |
| M | VALOR RESGATADO__CREDORES_DIVERSOS_DAP | decimal | 27.665 | — |
| N | VALOR RESGATADO__CREDORES_DIVERSOS_RDC | decimal | 27.645 | — |
| O | VALOR RESGATADO__CREDITOS_DIVERSOS_SOBRAS | decimal | 27.599 | 8 números como texto com vírgula |

Fórmulas (20, todas em L–N): somas de parcelas fixas (`=4543.12+2524.34`), referências a outras colunas (`=D8637`, `=G11411`) e `=SUM(E:K)` (linhas 5431, 5836, 6919, 9223). **`=SUM(E5431:K5431)` soma saldos de todas as rubricas e também a coluna K (data) dentro do "resgatado de Cotas".** O mesmo vale para `=D8637` (data contábil usada como valor). Os valores dessas células estão provavelmente errados.

---

## 2. Mapeamento das abas para os módulos

| Painel | Aba de origem | Situação |
| :-- | :-- | :-- |
| Resgates a Herdeiros | Resgates Falecidos Geral | Atende parcialmente (ver §3.1) |
| Consolidação Mensal | Agregação de *Resgates Falecidos Geral* (modelo: *Resgates - Resumo*) | Atende, mas o modelo usa outro critério de data (ver §5) |
| Auxílio Funeral | Auxilio Funeral Geral (realizado) + *Auxilio Funeral - Controle* (orçado) | **Realizado: sim. Orçado: não existe na planilha** |
| Sinistros | Sinistro (modelo: *Sinistro Relatório*) | Atende parcialmente: falta a data de aviso |
| Valores Apropriados | Apropriação de Valores | Atende parcialmente: não há "resgatado" de Rendimentos |
| Visão Geral | Derivada dos painéis acima | Depende das pendências acima (o KPI % Auxílio Funeral exige o orçado) |

A aba *Resgates Falecidos Herdeiros* (um registro por herdeiro, com percentual e valor) é só um modelo vazio. O portal precisa apenas da **quantidade** de herdeiros, que vem da coluna `Favorecidos` da aba Geral.

---

## 3. Mapeamento dos campos

### 3.1 Resgates (`ProcessoResgate`)

| Campo do contrato | Origem | Situação |
| :-- | :-- | :-- |
| `id` / `numeroProcesso` | — | Gerar identificador sintético (ver §6.4); **nunca** derivar da inscrição de forma reversível |
| `status` | D `Status` | Planilha tem 2 valores; contrato tem 4 (`em_analise`, `a_pagar`, `pago`, `indeferido`). `RESGATADO`→`pago`? Como identificar `em_analise`/`a_pagar`? **Pendência P1** |
| `tipo` | — | **Não existe na aba.** **Pendência P2** |
| `dataEntrada` | A `Data`? | Significado não documentado. **Pendência P3** |
| `dataDocumentacaoCompleta` | A `Data` ou E `Manifestação GEJUR`? | **Não há coluna explícita.** Define prazo e competência. **Pendência P3** (bloqueante) |
| `quantidadeHerdeiros` | I `Favorecidos` | 357 vazios (267 indeferidos + 89 resgatados + 1 espaço). O contrato exige ≥ 1. **Pendência P4** |
| `valorTotal` | G `Valor` | Ok |
| `valorApropriado` | H `Valor Apropriado` | Vazio→0? **Pendência P5** |
| `valorNaoApropriado` | G − H | Derivado; nunca negativo nos dados (H ≤ G em 100% dos casos) |
| `competencia` | `YYYY-MM` da data da documentação completa | Depende de P3 |
| *(novo, opcional)* `dataResgate` | F `Data do Resgate` | Hoje não está no contrato; útil para o status `pago`. Os textos `ATÉ dd/mm` parecem previsão de pagamento (**Pendência P6**) |

Campos descartados na leitura (pessoais): B, C. A coluna J é vazia.

### 3.2 Consolidação Mensal (`ConsolidacaoMensal`)
Agregação por `competencia` dos registros de resgate: `quantidadeResgates` = contagem; `quantidadeHerdeiros` = soma de `Favorecidos`; `valorApropriado` = soma de H; `valorNaoApropriado` = soma de G − H; `valorTotal` = soma de G. Falta decidir se os indeferidos entram (pendência já existente nº 1 de `pendencias.md`).

### 3.3 Auxílio Funeral (`AuxilioFuneralItem`)

| Campo | Origem | Situação |
| :-- | :-- | :-- |
| `competencia` | A `Data` ou F `Data do Pagamento` | Pendência já existente nº 2 |
| `realizado` | Soma de E `Valor` com status `PAGO` | 62 `PAGO` sem valor; 9 `INDEFERIDO` com valor. **Pendência P7** |
| `quantidadeBeneficios` | Contagem de `PAGO` | Ok |
| `orcado` | — | **Não existe dado.** O modelo *Auxilio Funeral - Controle* prevê "Quantidade concessões orçadas" e "Valor orçado". **Pendência P8** (bloqueante para o painel e para o KPI da Visão Geral) |
| `saldo`, `percentualUtilizado` | Derivados | Dependem do orçado |

Campos descartados: B, C, G, H, I, J, K.

### 3.4 Sinistros (`SinistrosDados`)

| Campo | Origem | Situação |
| :-- | :-- | :-- |
| `tipo` | B `Tipo Sinistralidade` | `Seguro Prestamista`→`Prestamista`; `FQM`→`FQM` |
| `Sem cobertura` | G `Situação` | Na planilha é uma **situação**, não um tipo (16 FQM + 3 Prestamista). O contrato trata como tipo. **Pendência P9** |
| `RESSARCIDO` | G `Situação` | Não está previsto no contrato (20 registros FQM). **Pendência P10** |
| `avisadosQtd/Valor` | A `Data Aviso` | **Coluna vazia.** O candidato é a coluna F (recebimento da certidão/transmissão), mas isso não está confirmado. **Pendência P11** |
| `pagosQtd/Valor` | H, I com situação `Pago` | Ok |
| `competencia` | Evento (E), aviso (A/F) ou pagamento (H)? | Pendência já existente nº 2. O modelo *Sinistro Relatório* prevê os três meses |
| `distribuicaoTipo` | Agregação por tipo | Depende de P9 |

Campos descartados: C, D. Nos dados atuais não existem sinistros "avisados e ainda não pagos": todos estão pagos, ressarcidos ou sem cobertura. Assim a "taxa de liquidação" ficaria perto de 100%.

### 3.5 Valores Apropriados (`ValorApropriadoRubrica`)

| Rubrica | Saldo (restante + resgatado?) | Resgatado |
| :-- | :-- | :-- |
| Cotas | E | L |
| DAP | F | M |
| RDC | G | N |
| Sobras | H | O |
| Rendimentos | I + J (DAP + RDC)? | **Não há coluna** |

Pendências: **P12**, se `Rendimentos` = `RENDIMENTOS_DAP + RENDIMENTOS_RDC`; **P13**, se a coluna SALDO é o saldo original (total) ou o saldo restante após o resgate. Isso define se `valorTotal = saldo` ou `saldo + resgatado`. Em 110 linhas o resgatado supera o saldo da rubrica, o que sugere que, ao menos em parte, o resgatado em Cotas inclui outras rubricas. **P14**: o painel considera o estoque histórico inteiro ou filtra por `DATA_CONTABIL`/`Data Resgate`?

Campos descartados: A, B, C.

---

## 4. Transformações necessárias

1. **Leitura**: usar os valores calculados das fórmulas (cache gravado pelo Excel), restrita às colunas com cabeçalho. Remover espaços finais dos cabeçalhos (`'Status '`, `'Inscrição '`).
2. **Datas**: aceitar data nativa do Excel e texto `dd/mm/aaaa`. Datas malformadas (`//`, ano com 3 ou 5 dígitos, `ATÉ dd/mm`, duas datas numa célula) **não são corrigidas por suposição**: o registro fica com o campo nulo e um alerta (ver §6.3). Saída em ISO `YYYY-MM-DD`.
3. **Datas fora de faixa**: anos < 2014 ou datas posteriores à data de carga recebem alerta, mas o registro é mantido.
4. **Moeda**: converter textos `R$ 1.234,56` e `1234,56` (inclusive com espaço não separável) para número; arredondar para 2 casas.
5. **Status/Tipo**: `trim` + normalização de caixa; mapear para os enums do contrato só depois das decisões P1, P9 e P10.
6. **Vazios**: vazio ≠ zero. Converter vazio em 0 somente onde a regra for confirmada (P5); nos demais casos, manter nulo e alertar.
7. **Subcabeçalho embutido**: a linha 1938 da aba *Sinistro* é detectada (texto em colunas numéricas) e ignorada com registro no diagnóstico. Os 4 registros seguintes aguardam a **Pendência P15**.
8. **Anonimização na leitura**: colunas pessoais (nome, inscrição, proposta, favorecido, CPF, contatos, dados bancários, observações) não saem do módulo de leitura. A inscrição é usada só em memória, para gerar o ID sintético, e não é exposta.
9. **Derivações**: `competencia`, `valorNaoApropriado`, agregações mensais, percentuais e prazos. Os cálculos de prazo reutilizam as regras de `src/utils/calculations.ts`, sem duplicação.
10. **Duplicidades**: manter todos os registros e apenas sinalizar. Na aba de resgates há 1 linha 100% duplicada e 33 pares inscrição+data repetidos; na apropriação, 186 pares inscrição+proposta repetidos (**Pendência P16**).

---

## 5. Divergências e inconsistências

### 5.1 Divergências entre a planilha e as regras documentadas
- **D1. Critério de competência dos resgates.** A decisão confirmada usa a *data da documentação completa*, mas essa coluna não existe. O modelo *Resgates - Resumo* agrupa por **"Data resgate"**, o que contradiz a decisão (P3).
- **D2. Status.** O contrato tem 4 status; a planilha só registra processos concluídos (`RESGATADO`/`INDEFERIDO`). Com esses dados, a regra de prazo (âmbar/vermelho) nunca seria acionada, porque todos os processos estariam concluídos.
- **D3. Tipo de cobertura no resgate.** O contrato exige `tipo`, que não existe na aba de resgates.
- **D4. `Sem cobertura`.** No contrato é um tipo; na planilha é uma situação.
- **D5. `RESSARCIDO`.** A situação não está prevista no contrato.
- **D6. Orçamento do Auxílio Funeral.** Não há dados. O painel *Orçado × Realizado × Saldo* e o KPI da Visão Geral ficam sem base.
- **D7. Rendimentos.** O contrato tem 1 rubrica; a planilha tem 2 colunas de saldo e nenhuma de resgatado.
- **D8. Privacidade.** O `CLAUDE.md` (regra 1), o README e o plano dizem "dados 100% fictícios" e citam um *script Python* gerando JSON. A nova proposta (backend Node lendo dados reais) **muda essa regra** e exige atualizar `CLAUDE.md`, `README.md`, o plano e `contrato-de-dados.md` antes da implementação.
- **D9. Local do arquivo.** A planilha está dentro de `docs/`, que é versionado. Hoje ela está ignorada no `.gitignore` (regra `*.xlsx` + caminho explícito) e **não está rastreada pelo Git**. Ainda assim, recomenda-se movê-la para fora do repositório.

### 5.2 Inconsistências internas da planilha (resumo)

| # | Aba | Ocorrência | Qtd |
| :-- | :-- | :-- | --: |
| I1 | Resgates | Datas malformadas em `Data`/`GEJUR` | 18 |
| I2 | Resgates | Ano 1912/2012 em `Data` | 3 |
| I3 | Resgates | `Data do Resgate` como `ATÉ dd/mm` (sem ano) | 21 |
| I4 | Resgates | `RESGATADO` sem data de resgate | 11 |
| I5 | Resgates | `INDEFERIDO` com valor > 0 | 3 |
| I6 | Resgates | `GEJUR` ou `Resgate` anterior a `Data` | 69 / 78 |
| I7 | Resgates | `RESGATADO` sem quantidade de favorecidos | 89 |
| I8 | Auxílio | Status com caixa diferente (`Pago`/`PAGO`) | 2.162 |
| I9 | Auxílio | `PAGO` sem valor / sem data de pagamento | 62 / 33 |
| I10 | Auxílio | `INDEFERIDO` com valor | 9 |
| I11 | Auxílio | `Data` em 2027–2029 | 5 |
| I12 | Auxílio | `28/04/20203` e `ATÉ dd/mm` na data de pagamento | 21 |
| I13 | Auxílio | Pagamento anterior a `Data` | 56 |
| I14 | Auxílio | Linhas sem inscrição/nome (1476–1479) | 4 |
| I15 | Sinistro | Coluna `Data Aviso` vazia | 1.940 |
| I16 | Sinistro | Valor como texto `R$` | 22 |
| I17 | Sinistro | Subcabeçalho embutido (linha 1938) | 1 |
| I18 | Sinistro | Pagamento anterior ao evento | 3 |
| I19 | Apropriação | `DATA_CONTABIL` = `1//11/2024` | 57 |
| I20 | Apropriação | Resgatado como texto com vírgula | 64 |
| I21 | Apropriação | Resgatado > saldo da rubrica | 110 |
| I22 | Apropriação | Valor negativo (linha 10499) e fórmulas `SUM(E:K)`/`=D` | 1 / 6 |
| I23 | Apropriação | `Data Resgate` sem valor resgatado | 840 |
| I24 | Apropriação | Duas datas numa célula | 3 |

### 5.3 Cruzamento entre abas (por inscrição, só contagem)
Das 2.470 inscrições da aba de resgates, 546 aparecem na apropriação, 868 no auxílio funeral e 467 nos sinistros. A ligação entre abas é possível, mas o contrato atual não prevê nenhuma relação entre os módulos. **Não se propõe cruzamento** sem uma regra de negócio (por exemplo, para obter o `tipo` do resgate a partir do sinistro).

---

## 6. Proposta de arquitetura

### 6.1 Visão
```
Planilha .xlsx (fora do repositório, somente leitura)
        │  lida 1× no start
        ▼
server/ (Node + TypeScript + Express)
  ├─ loader/       lê abas → linhas brutas (somente colunas necessárias)
  ├─ normalize/    datas, moeda, status/tipo, vazios   ← funções puras + testes
  ├─ anonymize/    descarta colunas pessoais, gera ID sintético
  ├─ diagnostics/  registra cada alerta (aba, linha, regra) sem conteúdo pessoal
  ├─ store/        dados normalizados em memória (imutáveis)
  └─ routes/       endpoints REST no formato de docs/contrato-de-dados.md
        │  /api/* (rede interna)
        ▼
src/services/dataService.ts (troca do import JSON por fetch, na etapa seguinte)
```

### 6.2 Endpoints (espelham o `dataService` atual)

| Método | Rota | Parâmetros |
| :-- | :-- | :-- |
| GET | `/api/resgates` | `competencia`, `status` |
| GET | `/api/consolidacao` | `competencia` |
| GET | `/api/auxilio-funeral` | `competencia` |
| GET | `/api/sinistros` | `competencia`, `tipo` |
| GET | `/api/valores-apropriados` | — |
| GET | `/api/visao-geral` | `competencia` |
| GET | `/api/competencias` | — |
| GET | `/api/diagnostico` | — (contagem de alertas por regra/aba, data da carga e data de modificação do arquivo) |

### 6.3 Regras de carga
- **Nenhum registro é descartado em silêncio.** Registros com problema seguem para a resposta com `alertas[]`, ou ficam fora apenas dos agregados que dependem do campo inválido. Em ambos os casos aparecem em `/api/diagnostico`.
- **Falha crítica** (arquivo ausente, aba ou cabeçalho esperado não encontrado) impede a subida do servidor, com mensagem clara. Isso evita servir dados parciais.
- Sem recarga automática; para atualizar os dados, reinicia-se o serviço (conforme o escopo).
- O frontend continua validando o contrato em runtime com `validators.ts`.

### 6.4 Identificador sintético (decisão necessária, **P17**)
Recomendação: `HMAC-SHA256(inscrição + data, chave)`, com a chave em `.env` (já ignorado no Git), reduzido a um número de 6–7 dígitos (`#1234567`). O ID é estável entre cargas e não é reversível sem a chave. A alternativa (numeração sequencial por linha) muda sempre que a planilha é reordenada.

### 6.5 Configuração, segurança e dependências
- `PLANILHA_PATH` em `.env`; a planilha fica fora do repositório (ex.: pasta de rede da GECOR).
- Servidor ouvindo só na rede interna; sem chamadas externas; sem CORS em dev (proxy `/api` do Vite).
- Leitura do Excel: **`exceljs`** com versão fixa, ou alternativa equivalente auditada. **Evitar o pacote `xlsx` do npm**, que está desatualizado no registro e tem vulnerabilidades conhecidas (as versões corrigidas só são distribuídas fora do npm). A confirmação com `npm audit` fica para o momento da instalação.
- `express`, `tsx` e `esbuild` já estão no `package.json`.
- Logs nunca imprimem conteúdo de células, só aba, linha e regra.
- Testes (Vitest) usam **planilhas sintéticas geradas no próprio teste**, nunca a planilha real.

### 6.6 Ordem sugerida (após aprovação)
1. Decidir as pendências bloqueantes (P1, P3, P8, P9, P13, P17) e atualizar `CLAUDE.md`, o contrato e o README (D8).
2. Criar o `server/` com loader, normalização, diagnóstico e testes.
3. Criar os endpoints.
4. Em uma etapa separada, trocar o `dataService.ts` para `fetch`.

---

## 7. Pendências consolidadas

Bloqueantes: **P1, P3, P8, P13, P17** e a atualização da regra de privacidade (D8).

| ID | Pergunta |
| :-- | :-- |
| P1 | Como mapear `RESGATADO`/`INDEFERIDO` para os 4 status do contrato? De onde vêm `em_analise` e `a_pagar`? |
| P2 | De onde vem o `tipo` (Prestamista/FQM/Sem cobertura) de um resgate? |
| P3 | Qual coluna é a *data da documentação completa*: `Data` ou `Manifestação GEJUR`? E `dataEntrada`? |
| P4 | `Favorecidos` vazio em resgate concluído: tratar como desconhecido? |
| P5 | `Valor Apropriado` vazio equivale a zero? |
| P6 | O que significa `ATÉ dd/mm` em datas de resgate/pagamento? Qual ano? |
| P7 | Auxílio: `PAGO` sem valor / `INDEFERIDO` com valor, como tratar? |
| P8 | Onde está o orçamento mensal do Auxílio Funeral? |
| P9 | `Sem cobertura` é tipo (contrato) ou situação (planilha)? |
| P10 | Como exibir sinistros `RESSARCIDO`? |
| P11 | Qual coluna representa a data de aviso do sinistro (coluna F?) |
| P12 | `Rendimentos` = `RENDIMENTOS_DAP` + `RENDIMENTOS_RDC`? Existe valor resgatado de rendimentos? |
| P13 | As colunas `SALDO_*` são o saldo original ou o saldo restante? |
| P14 | Valores Apropriados: estoque total ou filtrado por período (qual data)? |
| P15 | Os 4 registros após a linha 1938 de *Sinistro* são da mesma natureza que os demais? |
| P16 | Linhas duplicadas são lançamentos legítimos (parcelas) ou erro de digitação? |
| P17 | Aprovar o modelo de identificador sintético (§6.4). |
