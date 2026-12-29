# Portal de Gerenciamento de Associados Falecidos — GECOR/COADM Cooperforte

Portal corporativo para acompanhamento dos quatro macroprocessos de associados falecidos:
1. **Resgates a Herdeiros**
2. **Valores Apropriados**
3. **Auxílio Funeral**
4. **Sinistros** (Seguro Prestamista e FQM)

---

## 1. Arquitetura

```
Planilha .xlsx (local, somente leitura, fora do Git)
        │  lida 1× na inicialização (PLANILHA_PATH)
        ▼
server/  Node.js + TypeScript + Express
  loader → normalize → anonymize → diagnostics → store (memória) → routes (/api/*)
        │  JSON sem dados pessoais
        ▼
src/services/dataService.ts  (fetch + validação de contrato em runtime)
        ▼
Seis painéis React (Visão Geral, Resgates, Consolidação, Auxílio Funeral, Sinistros, Valores Apropriados)
```

- **Fonte de dados**: a planilha real de controle, lida localmente pelo backend. Não há banco de dados nesta etapa; para atualizar os dados, reinicie o backend.
- **Privacidade**: nomes, CPFs, inscrições, propostas, favorecidos, contatos, dados bancários e observações **não saem do backend**. A inscrição é usada apenas em memória para cruzamentos autorizados. Cada processo recebe um identificador opaco e temporário (`#TMP-XXXXXXXX`), que muda a cada carga e não é número oficial.
- **Qualidade de dados**: nada é corrigido por suposição. Informações ausentes ou ainda sem regra de negócio validada aparecem como `—`; somas parciais são sinalizadas; inconsistências ficam em `GET /api/diagnostico` e cada tela mostra suas limitações.
- **100% offline e rede interna**: sem CDNs, fontes externas ou serviços de terceiros. Por padrão, backend e frontend escutam apenas em `127.0.0.1`.
- **Acessibilidade (WCAG AA)**: navegação por teclado, foco visível e tabela HTML equivalente para todos os gráficos.

Detalhes: [`docs/contrato-de-dados.md`](docs/contrato-de-dados.md) (API e campos), [`docs/pendencias.md`](docs/pendencias.md) (decisões e pendências) e [`docs/analise-planilha-fonte-de-dados.md`](docs/analise-planilha-fonte-de-dados.md) (análise da planilha).

O [padrão visual do portal](docs/padrao-visual.md) reúne a paleta, as referências e os pontos de manutenção dos temas claro e escuro.

---

## 2. Configuração

1. Instale as dependências fixadas: `npm install`.
2. Copie `.env.example` para `.env` (não versionado) e informe em `PLANILHA_PATH` o caminho local da planilha. Mantenha a planilha fora do repositório, em pasta com acesso restrito.
3. O backend valida o arquivo, as quatro abas de dados (*Resgates Falecidos Geral*, *Auxilio Funeral Geral*, *Sinistro*, *Apropriação de Valores*) e os cabeçalhos esperados. Em caso de falha estrutural, não inicia e informa o problema sem expor conteúdo da planilha.

| Variável | Padrão | Descrição |
| :-- | :-- | :-- |
| `PLANILHA_PATH` | — (obrigatória) | Caminho local da planilha `.xlsx` |
| `API_HOST` | `127.0.0.1` | Endereço de escuta do backend |
| `API_PORT` | `3001` | Porta do backend (e do proxy do Vite) |

---

## 3. Comandos

```bash
# Desenvolvimento (dois terminais)
npm run dev:api     # backend em http://127.0.0.1:3001/api
npm run dev         # frontend em http://127.0.0.1:3000 (proxy de /api)

# Qualidade
npm test            # testes (somente dados sintéticos)
npm run lint        # tipagem TypeScript (frontend + backend)
npm audit           # auditoria de dependências

# Produção
npm run build       # frontend (dist/) + backend (dist-server/)
npm start           # serve API e frontend em http://127.0.0.1:API_PORT
```

---

## 4. API REST (somente leitura)

| Método | Endpoint | Parâmetros |
| :-- | :-- | :-- |
| GET | `/api/resgates` | `competencia` (`YYYY-MM`), `status` |
| GET | `/api/consolidacao` | `competencia` |
| GET | `/api/auxilio-funeral` | `competencia` |
| GET | `/api/sinistros` | `competencia`, `tipo` |
| GET | `/api/valores-apropriados` | `competencia` |
| GET | `/api/visao-geral` | `competencia` |
| GET | `/api/competencias` | — |
| GET | `/api/diagnostico` | — |

Parâmetros inválidos ou desconhecidos retornam `400`. O formato de cada resposta está em `docs/contrato-de-dados.md`.

---

## 5. Regras de Negócio

- **Status dos resgates (P1)**. A coluna `Status` aceita `RESGATADO` → `pago`, `INDEFERIDO` → `indeferido`, `Em análise` → `em_analise` e `A pagar` → `a_pagar`. Os cartões Em análise e A pagar exibem `—` se o status estiver ausente da carga completa e `0` se o status existir na carga e os filtros não encontrarem registros.
- **Cobertura dos resgates (P2)**: cruzamento por inscrição com a aba *Sinistro*: só Prestamista → Prestamista; só FQM → FQM; ambas → indeterminada; nenhuma → não identificada (diferente de *Sem cobertura*).
- **Documentação completa (P3)**: coluna `Data` da aba *Resgates Falecidos Geral*. Define a competência, a Consolidação de Resgates e o prazo.
- **Prazo limite**: data da documentação completa + 60 dias corridos. Âmbar: faltando até 10 dias (`0 <= dias_restantes <= 10`). Vermelho: vencido (`dias_restantes < 0`). Neutro: regular (> 10 dias) ou processo concluído (`pago` / `indeferido`).
- **Siglas padrão**: mantidas sem expansões (`Cotas`, `DAP`, `RDC`, `Sobras`, `Rendimentos`, `Prestamista`, `FQM`, `Sem cobertura`, `CNAB`, `GECOR/COADM`).
