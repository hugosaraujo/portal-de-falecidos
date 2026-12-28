# AGENTS.md

Estas instruções se aplicam a todo o repositório do Portal de Gerenciamento de Associados Falecidos da GECOR/COADM Cooperforte. Consulte o [README.md](README.md) para configuração, o [contrato de dados](docs/contrato-de-dados.md) para mudanças na API e as [pendências de negócio](docs/pendencias.md) antes de alterar indicadores.

---

## 1. Regras Inegociáveis

1. **Privacidade e Tratamento de Dados Reais**:
   - A fonte de dados é a planilha real de controle, lida **localmente e somente para leitura** pelo backend (`server/`), a partir do caminho em `PLANILHA_PATH` (arquivo `.env`, não versionado). Usar a planilha apenas em ambiente autorizado pelas políticas corporativas.
   - Dados pessoais (nome, CPF, inscrição, proposta, favorecidos, contatos, dados bancários, observações) **nunca saem do backend**: não aparecem em respostas da API, logs, mensagens de erro, arquivos JSON gerados, testes, documentação ou exemplos.
   - A inscrição é usada **exclusivamente em memória**, para os cruzamentos autorizados (cobertura — decisão P2) e para a detecção de duplicidades.
   - Os identificadores expostos são **opacos e temporários** (`#TMP-XXXXXXXX`), únicos apenas dentro da carga atual e **não** são números oficiais de processo (pendência P17).
   - Testes automatizados usam **exclusivamente planilhas sintéticas** geradas em `server/test/`.
   - Não usar dados fictícios como fallback de dados reais indisponíveis nem misturá-los em uma mesma visualização.
   - Nunca enviar dados reais a serviços externos. A planilha, o `.env` e qualquer extração de dados devem permanecer fora do Git (ver `.gitignore`); manter a planilha preferencialmente fora do repositório.

2. **Operação 100% Offline e em Rede Interna**:
   - Zero dependências de CDNs públicas em runtime (sem Google Fonts externos, sem scripts de analytics/telemetria, sem imagens externas).
   - Backend e frontend de desenvolvimento escutam apenas em `127.0.0.1` por padrão. Liberar acesso pela rede exige validação prévia de controles de acesso e infraestrutura.
   - Tipografia baseada em fontes do sistema operacional nativo (`system-ui`, `-apple-system`, `Segoe UI`, `Roboto`, `Helvetica Neue`) com numerais tabulares (`tabular-nums` / `font-mono`).

3. **Dependências Estritamente Fixas**:
   - Todas as versões no `package.json` devem ser fixadas de forma exata (sem `^` ou `~`).
   - O arquivo `package-lock.json` deve ser sempre versionado e mantido auditado (`npm audit` sem vulnerabilidades).
   - Nenhuma biblioteca de IA (`@google/genai`) ou chave de API externa deve ser incluída.
   - A leitura do Excel usa o leitor próprio `server/loader/xlsx.ts` (apenas `node:zlib`). A ExcelJS foi avaliada e reprovada no `npm audit`; o pacote `xlsx` do npm está desatualizado e vulnerável.

4. **Nomenclaturas e Siglas Padrão**:
   - Manter rigorosamente as siglas oficiais do domínio sem criar expansões não autorizadas:
     - Rubricas contábeis: `Cotas`, `DAP`, `RDC`, `Sobras`, `Rendimentos`.
     - Coberturas de sinistro: `Prestamista`, `FQM`, `Sem cobertura`.
     - Outros: `CNAB`, `GECOR/COADM`.

5. **Regra de Prazos de Resgate**:
   - Prazo limite = Data da documentação completa (coluna `Data` da aba *Resgates Falecidos Geral* — decisão P3) + 60 dias corridos.
   - **Âmbar** (`0 <= dias_restantes <= 10`): faltando até 10 dias.
   - **Vermelho** (`dias_restantes < 0`): vencido.
   - **Neutro**: regular (> 10 dias) ou processo concluído (`pago` / `indeferido`).

6. **Informação Indisponível Nunca Vira Zero**:
   - `null` representa informação ausente, desconhecida ou cuja regra de negócio não foi validada; a interface exibe `—` ("Não disponível").
   - Não inventar dados, valores ou regras; não presumir anos, não corrigir datas malformadas, não converter vazio em zero.
   - Somas com registros sem informação são sinalizadas como parciais; indicadores sem regra validada não são calculados.
   - Nenhum registro é descartado silenciosamente: toda exclusão ou inconsistência é registrada em `/api/diagnostico`.

7. **Acessibilidade Mandatória (WCAG AA)**:
   - Navegação completa por teclado e anéis de foco visíveis (`focus-visible:ring-2 focus-visible:ring-offset-2`).
   - Todo gráfico (Recharts) deve possuir um botão para alternar para uma tabela HTML semântica equivalente (`<table>`, `<caption>`, `<th>` com `scope="col"` e `scope="row"`).

8. **Filtros Contextuais por Tela**:
   - Cada tela deve exibir somente os filtros aplicáveis a ela:
     - *Período / Competência*: em todas as telas.
     - *Status*: exclusivamente na tela de *Resgates a Herdeiros*.
     - *Tipo / Cobertura*: exclusivamente na tela de *Sinistros*.

9. **Identidade Visual Provisória**:
   - A paleta corporativa neutra é provisória e utiliza classes semânticas estruturadas para fácil substituição futura pelo manual de marca oficial da Cooperforte.

10. **Dúvidas de Negócio**:
    - Se faltar informação de negócio, registrar imediatamente em `docs/pendencias.md`.

---

## 2. Comandos do Projeto

```bash
# Instalar dependências exatas a partir do lockfile
npm ci

# Configurar a fonte de dados (uma vez): copiar .env.example para .env e definir PLANILHA_PATH

# Desenvolvimento: em dois terminais
npm run dev:api   # backend (porta 3001), lê a planilha na inicialização
npm run dev       # frontend Vite (porta 3000), com proxy de /api para o backend

# Executar bateria de testes (Vitest; frontend em jsdom, backend em node)
npm test

# Validação estática de tipos TypeScript (frontend e backend)
npm run lint

# Gerar build de produção (frontend em dist/ e backend em dist-server/)
npm run build

# Executar o build de produção (serve a API e o frontend na porta API_PORT)
npm start

# Auditoria de segurança de dependências
npm audit
```

---

## 3. Convenções de Arquitetura

- **Backend (`server/`)**: Node.js + TypeScript + Express. Carrega a planilha uma única vez na inicialização e mantém os dados normalizados em memória; para recarregar, reiniciar o serviço. Sem banco de dados nesta etapa.
  - `loader/`: leitura do `.xlsx` e validação estrutural (abas e cabeçalhos esperados). Colunas pessoais não são extraídas.
  - `normalize/`: datas, valores monetários, inteiros e categorias (funções puras).
  - `anonymize/`: cruzamento de cobertura, duplicidades e identificadores temporários.
  - `diagnostics/`: registro de inconsistências (aba, linha, coluna e regra — sem conteúdo de células).
  - `store/`: construção dos dados em memória, limitações por indicador e agregações (ponto único das regras de agregação).
  - `routes/`: endpoints REST somente leitura, com validação de parâmetros.
- **Camada de Serviço Única no Frontend**: todo acesso a dados passa por `src/services/dataService.ts`, que consome a API (`/api/*`) via `fetch`.
- **Validação em Tempo de Execução**: as respostas da API são validadas contra o contrato (`src/services/validators.ts`, `docs/contrato-de-dados.md`).
- **Tipos e Cálculos Compartilhados**: `src/types/domain.ts` e `src/utils/calculations.ts` são usados pelo backend e pelo frontend. Fórmulas de prazo, saldos e percentuais residem exclusivamente em `calculations.ts`, com testes unitários cobrindo casos de borda.
