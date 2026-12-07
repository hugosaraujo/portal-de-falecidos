# Portal de Gerenciamento de Associados Falecidos — GECOR/COADM

O **Portal de Gerenciamento de Associados Falecidos** é o sistema corporativo da Cooperforte (GECOR/COADM) desenvolvido para substituir controles manuais em planilhas por uma plataforma segura, auditável e estruturada. 

Esta primeira fase entrega a fundação do sistema: os seis painéis gerenciais e operacionais de acompanhamento, com interface altamente acessível, navegação preparada para as futuras fases (cadastro, edição, geração de CNAB, disparos de e-mail e autenticação) e camada de serviço de dados desacoplada, pronta para integração futura com back-end próprio e banco de dados relacional.

Os seis painéis do sistema são:
1. **Visão Geral**
2. **Resgates a Herdeiros**
3. **Consolidação Mensal**
4. **Auxílio Funeral**
5. **Sinistros**
6. **Valores Apropriados**

---

## Decisões Confirmadas de Negócio

> [!IMPORTANT]
> Decisões confirmadas pela equipe. Valem como regra do sistema e devem constar na seção "Decisões confirmadas" de `docs/pendencias.md`:
> - **Contagem do prazo**: o prazo de 60 dias é contado em **dias corridos**, sem ajuste por fins de semana ou feriados.
> - **Critério de competência dos resgates**: a competência de um resgate é definida pela **data da documentação completa**. Essa data determina o mês de competência na Consolidação Mensal, na Visão Geral e no filtro de período da tela de Resgates a Herdeiros.
> - *Escopo desta decisão*: ela vale para **resgates**. O critério de data de Sinistros e de Auxílio Funeral ainda não foi definido (ver pendência (d) em `docs/pendencias.md`).

---

## Ajustes Aprovados & Diretrizes Críticas

> [!IMPORTANT]
> Diretrizes incorporadas conforme alinhamento com a equipe:
> - **Visão de Sistema Completo**: O portal não é apenas um front-end isolado; foi concebido como a camada de apresentação de um sistema corporativo completo que receberá back-end e banco de dados nas fases seguintes. Toda a arquitetura reflete essa escalabilidade.
> - **Auditoria e Limpeza Prévia (Etapa 1)**:
>   - Remoção de `@google/genai` e de qualquer dependência ou menção desnecessária a IAs ou APIs externas.
>   - Remoção / ajuste do `metadata.json` e auditoria de arquivos estáticos (`index.html`, `vite.config.ts`), garantindo zero CDNs, zero importmaps e zero chamadas externas.
>   - Versões exatas e fixas no `package.json` (sem `^` ou `~`), conferidas no npm registry, auditadas via `npm audit` e com `package-lock.json` rigorosamente versionado.
> - **Filtros Contextuais Estritos por Tela**:
>   - *Período / Competência*: presente em todas as telas. Em Resgates a Herdeiros, Consolidação Mensal e Visão Geral, a competência de um resgate é a data da documentação completa.
>   - *Status*: exibido **exclusivamente** na tela de *Resgates a Herdeiros*.
>   - *Tipo / Cobertura*: exibido **exclusivamente** na tela de *Sinistros*.
>   - Telas de Consolidação Mensal, Auxílio Funeral e Valores Apropriados exibem apenas o filtro de período pertinente.
> - **Registro de Dúvidas em `docs/pendencias.md`** (as duas primeiras dúvidas originais foram resolvidas e migraram para "Decisões confirmadas"):
>   1. *Resgates no Período* (Visão Geral): como a competência é a data da documentação completa, confirmar se o total inclui todos os status (inclusive *Indeferido*) ou apenas parte deles.
>   2. Projeções de encerramento do exercício no Auxílio Funeral: fora do escopo; registrar a dúvida.
>   3. Critério de data (competência) de Sinistros e de Auxílio Funeral: data do aviso, do pagamento ou outra?
> - **Validação em Tempo de Execução dos JSONs (Etapa 2)**:
>   - Na camada `src/services/dataService.ts`, os dados carregados serão validados estruturalmente em runtime contra os esquemas definidos no contrato de dados antes de serem entregues às páginas.
> - **Regra de Prazos (Resgates a Herdeiros)**:
>   - Prazo limite = Data da documentação completa + 60 **dias corridos**.
>   - Destaque em **âmbar**: quando faltarem até 10 dias (`0 <= dias_restantes <= 10`).
>   - Destaque em **vermelho**: quando vencido (`dias_restantes < 0`).
>   - Processos *Pago* e *Indeferido* não recebem destaque de urgência de prazo.
> - **Siglas Padrão**:
>   - Nenhuma expansão deduzida ou inventada: manutenção estrita das siglas originais (*Cotas*, *DAP*, *RDC*, *Sobras*, *Rendimentos*, *Prestamista*, *FQM*, *Sem cobertura*, *CNAB*, *GECOR/COADM*).
> - **Identidade Visual Provisória**:
>   - Design sóbrio corporativo provisório com variáveis semânticas preparadas para receber a identidade oficial da Cooperforte.
> - **Acessibilidade Mandatória**:
>   - Navegação por teclado, anéis de foco visíveis e **tabela HTML equivalente para cada gráfico** (Recharts) garantindo alternativa semântica acessível a leitores de tela.
> - **Dados Fictícios**:
>   - 100% dos dados são fictícios, sem dados pessoais (sem nomes, CPFs, contatos ou bancos). Identificação por ID `#XXXX`.

---

## 1. Arquitetura e Estrutura de Pastas

```
/
├── docs/
│   ├── contrato-de-dados.md      # Especificação dos formatos JSON, campos, tipos e datas
│   └── pendencias.md             # Decisões confirmadas e dúvidas de negócio registradas
├── src/
│   ├── components/
│   │   ├── layout/               # Sidebar (com links futuros desabilitados), Header, Breadcrumbs, ThemeToggle
│   │   ├── common/               # KpiCard, StatusBadge, AccessibleChartWrapper, FilterBar
│   │   └── tables/               # ProcessTable, AccessibleDataTable
│   ├── contexts/
│   │   └── FilterContext.tsx     # Estado global de filtros aplicados contextualmente
│   ├── data/
│   │   └── mock/                 # Arquivos JSON isolados com 6 meses de dados fictícios
│   │       ├── resgates.json
│   │       ├── consolidacao.json
│   │       ├── auxilio-funeral.json
│   │       ├── sinistros.json
│   │       └── valores-apropriados.json
│   ├── pages/
│   │   ├── VisaoGeralPage.tsx
│   │   ├── ResgatesPage.tsx
│   │   ├── ConsolidacaoPage.tsx
│   │   ├── AuxilioFuneralPage.tsx
│   │   ├── SinistrosPage.tsx
│   │   └── ValoresApropriadosPage.tsx
│   ├── services/
│   │   ├── dataService.ts        # Ponto único de acesso a dados com validação em runtime
│   │   └── validators.ts         # Validador de esquemas JSON em tempo de execução
│   ├── types/
│   │   └── domain.ts             # Tipos TypeScript do domínio
│   ├── utils/
│   │   ├── calculations.ts       # Cálculos puros (+60 dias corridos, <=10d âmbar, <0d vermelho, competência, saldos)
│   │   ├── formatters.ts         # Formatadores pt-BR (R$, dd/mm/aaaa, percentuais)
│   │   └── calculations.test.ts  # Testes com casos de borda no Vitest
│   ├── App.tsx
│   ├── main.tsx
│   └── index.css
├── CLAUDE.md                     # Convenções, comandos de build/teste e regras inegociáveis
├── README.md                     # Instruções de troca de origem de dados para backend futuro
├── vitest.config.ts              # Configuração do Vitest e ambiente JSDOM
├── package.json                  # Dependências com versões estritamente fixas
└── package-lock.json             # Árvore de resolução de dependências travada
```

---

## 2. Dependências com Versões Estritamente Fixas

Todas as versões auditadas e fixadas (sem prefixos `^` ou `~`):

| Pacote | Versão Fixa | Justificativa |
| :--- | :--- | :--- |
| `react` | `19.0.0` | Biblioteca de componentes base. |
| `react-dom` | `19.0.0` | Renderizador web do React. |
| `react-router-dom` | `7.1.5` | Roteamento declarativo no cliente sem recarregamento de página. |
| `recharts` | `2.15.1` | Renderização vetorial SVG offline de gráficos, leve e sem chamadas externas. |
| `lucide-react` | `0.546.0` | Conjunto sóbrio de ícones SVG estáticos para sinalização e navegação. |
| `tailwindcss` | `4.3.3` | Framework de estilos utilitários sem runtime, com suporte a tema claro e escuro. |
| `@tailwindcss/vite` | `4.3.3` | Integração de build do Tailwind v4 no pipeline Vite. |
| `vitest` | `3.0.5` | Executor nativo de testes unitários para as funções puras de regras de negócio. |
| `@testing-library/react` | `16.2.0` | Testes de integração de componentes com foco em acessibilidade. |
| `@testing-library/jest-dom` | `6.6.3` | Matchers semânticos para asserções de DOM. |
| `jsdom` | `26.0.0` | Ambiente headless de DOM para testes sem dependência de navegador. |

*Nota: Pacotes de IA (`@google/genai`) e bibliotecas não utilizadas serão removidos na auditoria da Etapa 1.*

---

## 3. Roteiro de Entrega em Etapas

### Etapa 1: Auditoria, Limpeza, Base do Projeto e Versões Fixas *(Entrega Imediata)*
- Auditoria e remoção de `@google/genai` e outros itens não autorizados do `package.json`.
- Auditoria do `index.html` e `vite.config.ts`: garantia de zero CDNs, zero importmaps e zero scripts externos.
- Ajuste e tratamento do `metadata.json`.
- Fixação exata de versões no `package.json` e geração do `package-lock.json`.
- Criação de `CLAUDE.md` com convenções, regras inegociáveis e comandos (`install`, `dev`, `test`, `build`).
- Criação de `docs/pendencias.md` com duas seções:
  - **Decisões confirmadas**: (a) prazo de 60 dias em dias corridos; (b) competência de um resgate definida pela data da documentação completa.
  - **Dúvidas em aberto**: (c) definição de "Resgates no Período" na Visão Geral (todos os status, inclusive *Indeferido*, ou apenas parte); (d) critério de data (competência) de Sinistros e de Auxílio Funeral; (e) projeções de encerramento do exercício de Auxílio Funeral (fora do escopo).
- Configuração do `.gitignore` bloqueando pastas e arquivos de dados reais (`/dados_reais/`, `*.xlsx`, `*.csv`).
- **Pausa obrigatória para revisão da Etapa 1.**

### Etapa 2: Camada de Dados, Mocks Fictícios de 6 Meses e Validação em Runtime
- Definição dos tipos em `src/types/domain.ts`.
- Geração de 6 meses de dados fictícios em `src/data/mock/*.json`. Em `resgates.json`, a data da documentação completa é o campo que define a competência (mês) de cada resgate.
- Criação do módulo `src/services/validators.ts` para validação dos dados em tempo de execução.
- Implementação de `src/services/dataService.ts` com validação de esquema.
- Criação de `docs/contrato-de-dados.md` detalhado, registrando que a competência de resgates é derivada da data da documentação completa.

### Etapa 3: Funções Puras de Cálculo e Testes Unitários com Casos de Borda
- Implementação de `src/utils/calculations.ts`:
  - cálculo de prazo (data da documentação completa + 60 dias corridos), com destaque âmbar para `0 <= dias_restantes <= 10` e vermelho para `< 0`;
  - derivação da competência (mês/ano) de um resgate a partir da data da documentação completa;
  - saldos e percentuais.
- Implementação de `src/utils/formatters.ts` (formatação `pt-BR`: R$, dd/mm/aaaa, percentuais).
- Testes unitários completos em `src/utils/calculations.test.ts` cobrindo casos de borda: vencimento hoje (`dias_restantes = 0`), vencimento em exatamente 10 dias, vencido há 1 dia, virada de mês, virada de ano, ano bissexto, contagem em dias corridos atravessando fins de semana e feriados sem ajuste, e documentação no último e no primeiro dia do mês (competência).
- Execução com 100% de sucesso no Vitest.

### Etapa 4: Shell Institucional, Filtros Contextuais e Acessibilidade
- Implementação do `FilterContext.tsx` aplicando filtros estritamente contextuais (apenas os filtros válidos por tela).
- Sidebar institucional retrátil, Header com breadcrumbs, alternador de tema claro/escuro (`ThemeToggle`).
- Componente `AccessibleChartWrapper` permitindo alternar qualquer gráfico para tabela HTML semântica correspondente.

### Etapa 5: Implementação dos Seis Painéis
- **Visão Geral**: Faixa de KPIs (Resgates no Período, com a competência definida pela data da documentação completa; Total Resgatado; % Auxílio Funeral; Sinistros pagos sobre avisados) e gráficos com tabela alternativa.
- **Resgates a Herdeiros**: Filtro contextual de status, tabela com identificadores `#XXXX` e destaque cromático exato da data limite (60 dias corridos).
- **Consolidação Mensal**: Matriz contábil (apropriado, não apropriado, total, herdeiros) e evolução temporal, agrupadas pela competência (data da documentação completa).
- **Auxílio Funeral**: Painel comparativo Orçado x Realizado x Saldo.
- **Sinistros**: Filtro contextual de tipo (Prestamista, FQM, Sem cobertura), avisos x pagamentos e distribuição.
- **Valores Apropriados**: Análise por rubricas contábeis (Cotas, DAP, RDC, Sobras, Rendimentos).

### Etapa 6: Documentação Final, Validação e README
- Criação do `README.md` explicando a arquitetura e como integrar a API futura do script Python.
- Validação completa de `npm test`, `npm run build` e conformidade WCAG AA.
