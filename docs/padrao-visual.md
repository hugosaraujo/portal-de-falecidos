# Padrão visual do Portal de Falecidos

A identidade em amarelo e grafite atende aos seis painéis do portal. O cabeçalho tem duas faixas amarelas em ambos os temas. O menu lateral acompanha o tema e marca o painel ativo em amarelo. Os cartões usam uma borda lateral amarela, ícones sobre fundo suave e numerais tabulares. As tabelas usam cabeçalhos cinza, linhas discretas, rolagem horizontal em telas estreitas e alinhamento à direita para valores monetários.

## Referências consultadas

- [Protótipo do modo claro](prototipos-de-tela/Dashboard-Cooperforte-modo-claro.png)
- [Protótipo do modo escuro](prototipos-de-tela/Dashboard-de-Falecidos-modo-escuro.png)
- [Referência do sistema institucional](prototipos-de-tela/referencia-institucional-visual.png)

A comparação com os arquivos orientou as faixas do cabeçalho, a cor de seleção do menu, os cartões com destaque lateral e as superfícies neutras. A marca é apresentada em texto porque o repositório não contém um arquivo oficial do logotipo ou um manual de marca. A Visão Geral usa os indicadores existentes e conserva a barra proporcional de status e a evolução mensal em linhas. O filtro de período fica em uma faixa compartilhada com os demais painéis. A composição dos protótipos foi usada como referência visual para a navegação, os componentes e a hierarquia.

## Paleta

| Elemento | Claro | Escuro |
| --- | --- | --- |
| Amarelo institucional e faixa secundária | `#FFCC00` e `#FFE36E` | `#FFCC00` e `#FFE36E` |
| Texto sobre amarelo | `#171717` | `#171717` |
| Fundo principal | `#F8F9FA` | `#121418` |
| Superfície principal | `#FFFFFF` | `#1C1F24` |
| Menu lateral | `#F3F4F6` | `#15171C` |
| Superfície secundária | `#F5F5F5` | `#272A30` |
| Texto principal e secundário | `#171717` e `#525252` | `#F5F5F5` e `#B3B6BD` |
| Bordas de painéis e controles | `#E5E7EB` e `#8B8D92` | `#3A3D44` e `#777C86` |
| Cabeçalho das tabelas | `#EFEFEF` | `#2C3036` |
| Fundo e ícone dos cartões | `#FFF5CC` e `#785900` | `#393118` e `#FFCC00` |
| Pago e indeferido na Visão Geral | `#363636` e `#FFCC00` | `#666A73` e `#FFCC00` |
| Sucesso | `#166534` | `#86DCA1` |
| Atenção | `#8A4600` | `#FFC36E` |
| Erro e vencimento | `#A31820` | `#FFA5A7` |

Nos gráficos, os tons amarelos e grafite distinguem as séries. O cinza do status Pago no tema escuro foi clareado em relação ao protótipo para alcançar contraste de 3:1 com a superfície do painel. A Consolidação Mensal usa amarelo suave no histórico da série de valores apropriados e amarelo institucional para a competência selecionada. Rótulos, valores, legendas interativas e a tabela equivalente permitem identificar o conteúdo além da cor.

## Manutenção

- [src/index.css](../src/index.css) centraliza os tokens CSS, os nomes semânticos expostos ao Tailwind CSS 4.3, os estados de foco e os estilos de painéis, campos e botões. As fontes são as disponíveis no sistema.
- [index.html](../index.html) aplica a classe `dark` antes da primeira renderização. [ThemeContext.tsx](../src/contexts/ThemeContext.tsx) sincroniza a classe com a preferência `cooperforte_theme` no armazenamento local. Na ausência de preferência salva, vale a configuração do sistema. Se o armazenamento estiver bloqueado, é possível alternar o tema durante a visita.
- [src/components/layout](../src/components/layout) reúne o cabeçalho, a navegação e o layout compartilhado. [src/components/common](../src/components/common) reúne os cartões, filtros, avisos, etiquetas de status, alternância gráfico/tabela e estilos comuns do Recharts em `chartTheme.tsx`.
- [src/pages](../src/pages) reúne a aplicação dos tokens aos seis painéis.

## Verificação

- A tipagem passou e os 104 testes passaram, incluindo persistência e restauração do tema.
- O build de produção passou. O Vite sinalizou que o pacote principal supera 500 kB antes da compressão.
- Uma instância separada com a [planilha sintética](../server/test/fixture.ts) retornou HTTP 200 nas seis rotas do frontend e nos oito endpoints da API.
- A ferramenta de controle interrompeu a navegação no Firefox deste ambiente. A inspeção visual dos painéis, a verificação em telas estreitas e a navegação manual por teclado permanecem pendentes.
