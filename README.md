# Portal de Gerenciamento de Associados Falecidos — GECOR/COADM Cooperforte

Portal corporativo para acompanhamento dos quatro macroprocessos de associados falecidos:
1. **Resgates a Herdeiros**
2. **Valores Apropriados**
3. **Auxílio Funeral**
4. **Sinistros** (Seguro Prestamista e FQM)

---

## 1. Visão Geral da Arquitetura

O sistema foi arquitetado em conformidade com as regras inegociáveis de segurança e rede interna da Cooperforte:
- **100% Offline e Rede Interna**: Não realiza chamadas para CDNs, fontes externas, Google Fonts ou serviços de terceiros.
- **Privacidade Absoluta**: Dados estritamente fictícios e anonimizados. Nenhum dado pessoal (nome, CPF, conta bancária) transita no front-end. Cada processo é identificado apenas pelo identificador numérico (ex: `#1042`).
- **Camada de Serviço Desacoplada**: Todo o consumo de dados da aplicação é centralizado em `src/services/dataService.ts`, que valida os esquemas em tempo de execução contra o contrato de dados (`docs/contrato-de-dados.md`).
- **Acessibilidade Mandatória (WCAG AA)**: Navegação completa por teclado, anéis de foco de alta visibilidade e tabelas equivalentes em HTML semântico para todos os gráficos (Recharts).

---

## 2. Como Trocar a Origem dos Dados (JSON Local para API Futura)

Hoje os dados são consumidos a partir de arquivos JSON locais estáticos (`src/data/mock/*.json`) que representam 6 meses de histórico.

Quando o script Python de extração de planilhas estiver concluído ou o backend for disponibilizado, **nenhuma tela ou componente visual precisará ser alterado**. Apenas o módulo `src/services/dataService.ts` deve ser apontado para a nova origem:

### Passo a Passo para Troca de Origem:

1. **Definir a URL Base da API**:
   No arquivo `src/services/dataService.ts` (ou via variável de ambiente interna `VITE_API_URL`):
   ```typescript
   const API_BASE_URL = import.meta.env.VITE_API_URL || '/api';
   ```

2. **Substituir a Leitura Local pelo Fetch/Chamada HTTP**:
   Por exemplo, no método `getResgates`:
   ```typescript
   // ANTES (Mock local):
   export async function getResgates(filtros?: Partial<FiltrosGlobais>): Promise<ProcessoResgate[]> {
     carregarEValidarTodos();
     // ...
   }

   // DEPOIS (API REST):
   export async function getResgates(filtros?: Partial<FiltrosGlobais>): Promise<ProcessoResgate[]> {
     const params = new URLSearchParams();
     if (filtros?.competencia && filtros.competencia !== 'todas') params.append('competencia', filtros.competencia);
     if (filtros?.status && filtros.status !== 'todos') params.append('status', filtros.status);
     if (filtros?.tipo && filtros.tipo !== 'todos') params.append('tipo', filtros.tipo);

     const response = await fetch(`${API_BASE_URL}/resgates?${params.toString()}`);
     if (!response.ok) throw new Error('Falha ao obter resgates da API');

     const json = await response.json();
     // Mantém a validação em tempo de execução para garantir integridade do contrato
     return validateResgates(json);
   }
   ```

3. **Validação do Contrato**:
   O módulo `src/services/validators.ts` continuará validando os dados recebidos da API contra o contrato em `docs/contrato-de-dados.md`, garantindo que eventuais inconsistências da planilha sejam detectadas imediatamente.

---

## 3. Comandos de Execução

```bash
# 1. Instalar dependências fixadas
npm install

# 2. Iniciar ambiente de desenvolvimento
npm run dev

# 3. Executar bateria de testes unitários
npm test

# 4. Validar tipos TypeScript
npm run lint

# 5. Gerar build otimizado para produção
npm run build
```

---

## 4. Regras de Negócio e Cálculos

- **Prazo Limite**: Data da documentação completa + 60 dias corridos.
  - Âmbar: Faltando até 10 dias (`0 <= dias_restantes <= 10`).
  - Vermelho: Vencido (`dias_restantes < 0`).
  - Neutro: Regular (> 10 dias) ou processos finalizados (`pago` / `indeferido`).
- **Competência Contábil**: A competência de um resgate é determinada exclusivamente pela data da documentação completa (`YYYY-MM`).
- **Siglas Padrão**: As siglas oficiais do domínio foram rigorosamente mantidas sem expansões ou suposições (`Cotas`, `DAP`, `RDC`, `Sobras`, `Rendimentos`, `Prestamista`, `FQM`, `Sem cobertura`, `CNAB`, `GECOR/COADM`).
