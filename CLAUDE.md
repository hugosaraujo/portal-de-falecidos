# Portal de Gerenciamento de Associados Falecidos — GECOR/COADM Cooperforte

Guia de convenções, comandos e regras inegociáveis para desenvolvimento e manutenção do projeto.

---

## 1. Regras Inegociáveis

1. **Privacidade e Dados Estritamente Fictícios**:
   - NUNCA solicitar, gerar, persistir ou commitar dados reais ou pessoais (sem nomes, CPFs, e-mails, telefones, números de conta ou dados bancários).
   - Identificação exclusiva de processos por identificador sintético numérico (ex.: `#1001`, `#1042`).
   - Pastas com dados reais (`dados-reais/`, `planilhas/`, etc.) devem estar rigorosamente no `.gitignore`.

2. **Operação 100% Offline e em Rede Interna**:
   - Zero dependências de CDNs públicas em runtime (sem Google Fonts externos, sem scripts de analytics/telemetria, sem imagens externas).
   - Tipografia baseada em fontes do sistema operacional nativo (`system-ui`, `-apple-system`, `Segoe UI`, `Roboto`, `Helvetica Neue`) com numerais tabulares (`tabular-nums` / `font-mono`).

3. **Dependências Estritamente Fixas**:
   - Todas as versões no `package.json` devem ser fixadas de forma exata (sem `^` ou `~`).
   - O arquivo `package-lock.json` deve ser sempre versionado e mantido auditado (`npm audit` sem vulnerabilidades).
   - Nenhuma biblioteca de IA (`@google/genai`) ou chave de API externa deve ser incluída.

4. **Nomenclaturas e Siglas Padrão**:
   - Manter rigorosamente as siglas oficiais do domínio sem criar expansões não autorizadas:
     - Rubricas contábeis: `Cotas`, `DAP`, `RDC`, `Sobras`, `Rendimentos`.
     - Coberturas de sinistro: `Prestamista`, `FQM`, `Sem cobertura`.
     - Outros: `CNAB`, `GECOR/COADM`.

5. **Regra de Prazos de Resgate**:
   - Prazo limite = Data da documentação completa + 60 dias corridos.
   - **Âmbar** (`0 <= dias_restantes <= 10`): faltando até 10 dias.
   - **Vermelho** (`dias_restantes < 0`): vencido.
   - **Neutro**: regular (> 10 dias) ou processo concluído (`pago` / `indeferido`).

6. **Acessibilidade Mandatória (WCAG AA)**:
   - Navegação completa por teclado e anéis de foco visíveis (`focus-visible:ring-2 focus-visible:ring-offset-2`).
   - Todo gráfico (Recharts) deve possuir um botão para alternar para uma tabela HTML semântica equivalente (`<table>`, `<caption>`, `<th>` com `scope="col"` e `scope="row"`).

7. **Filtros Contextuais por Tela**:
   - Cada tela deve exibir somente os filtros aplicáveis a ela:
     - *Período / Competência*: em todas as telas.
     - *Status*: exclusivamente na tela de *Resgates a Herdeiros*.
     - *Tipo / Cobertura*: exclusivamente na tela de *Sinistros*.

8. **Identidade Visual Provisória**:
   - A paleta corporativa neutra é provisória e utiliza classes semânticas estruturadas para fácil substituição futura pelo manual de marca oficial da Cooperforte.

9. **Dúvidas de Negócio**:
   - Se faltar informação de negócio, registrar imediatamente em `docs/pendencias.md`.

---

## 2. Comandos do Projeto

```bash
# Instalar dependências exatas a partir do lockfile
npm install

# Iniciar ambiente de desenvolvimento (porta 3000)
npm run dev

# Executar bateria de testes unitários (Vitest)
npm test

# Validação estática de tipos TypeScript
npm run lint

# Gerar build de produção
npm run build

# Auditoria de segurança de dependências
npm audit
```

---

## 3. Convenções de Arquitetura

- **Camada de Serviço Única**: Todo acesso a dados deve passar por `src/services/dataService.ts`, que hoje lê JSONs locais e amanhã poderá ler uma API REST sem modificar os componentes de tela.
- **Validação em Tempo de Execução**: Validar os esquemas dos JSONs ao carregá-los em runtime para garantir conformidade com o contrato de dados.
- **Cálculos Puros**: Fórmulas de prazo, saldos e percentuais devem residir exclusivamente em `src/utils/calculations.ts` com testes unitários cobrindo casos de borda.
