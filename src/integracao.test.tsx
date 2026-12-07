import { render, screen, waitFor, within } from '@testing-library/react';
import React from 'react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { FilterProvider } from './contexts/FilterContext';
import { AuxilioFuneralPage } from './pages/AuxilioFuneralPage';
import { ResgatesPage } from './pages/ResgatesPage';
import { VisaoGeralPage } from './pages/VisaoGeralPage';
import { ErroServicoDados, getResgates, limparCacheDataService } from './services/dataService';
import { ContratoDadosError } from './services/validators';

// Respostas sintéticas da API (sem dados reais).
const RESPOSTAS: Record<string, unknown> = {
  '/api/competencias': [{ valor: '2026-01', rotulo: 'Jan/2026' }],
  '/api/visao-geral': {
    totalResgatesPeriodo: 12,
    valorTotalResgatado: 1500,
    resgatesPagosSemValor: 0,
    orcamentoAuxilioTotal: null,
    realizadoAuxilioTotal: 900,
    percentualAuxilioFuneralUsado: null,
    sinistrosPagosQtd: 4,
    sinistrosAvisadosQtd: null,
    sinistrosPagosSobreAvisadosPercentual: null,
    sinistrosPagosValor: 400,
    sinistrosAvisadosValor: null,
  },
  '/api/consolidacao': [],
  '/api/resgates': [
    {
      id: 'AAAA0001',
      numeroProcesso: '#TMP-AAAA0001',
      status: 'pago',
      tipo: 'FQM',
      dataEntrada: null,
      dataDocumentacaoCompleta: null,
      dataPagamento: null,
      quantidadeHerdeiros: null,
      valorTotal: 250,
      valorApropriado: null,
      valorNaoApropriado: null,
      competencia: null,
      alertas: ['dataDocumentacao:data_invalida'],
    },
  ],
  '/api/auxilio-funeral': {
    mensal: [],
    totais: { orcado: null, realizado: 900, saldo: null, percentualUtilizado: null, quantidadeBeneficios: 3, pagosSemValor: 1 },
  },
  '/api/diagnostico': {
    carregadoEm: '2026-12-07T10:00:00.000Z',
    arquivoModificadoEm: '2026-12-01T10:00:00.000Z',
    abas: [],
    limitacoes: [
      { modulo: 'visao-geral', indicador: 'Orçamento Auxílio Funeral Usado', motivo: 'Orçamento ausente.', pendencia: 'P8' },
      { modulo: 'auxilio-funeral', indicador: 'Orçado', motivo: 'Orçamento ausente.', pendencia: 'P8' },
    ],
  },
};

function respostaJson(corpo: unknown, status = 200) {
  return Promise.resolve(new Response(JSON.stringify(corpo), { status, headers: { 'Content-Type': 'application/json' } }));
}

const fetchMock = vi.fn((entrada: RequestInfo | URL) => {
  const url = String(entrada);
  const caminho = url.split('?')[0];
  return caminho in RESPOSTAS ? respostaJson(RESPOSTAS[caminho]) : respostaJson({ erro: 'não encontrado' }, 404);
});

function renderizar(elemento: React.ReactElement) {
  return render(
    <MemoryRouter>
      <FilterProvider>{elemento}</FilterProvider>
    </MemoryRouter>
  );
}

beforeEach(() => {
  limparCacheDataService();
  fetchMock.mockClear();
  vi.stubGlobal('fetch', fetchMock);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('dataService', () => {
  it('consome a API com os filtros e valida o contrato', async () => {
    const resgates = await getResgates({ competencia: '2026-01', status: 'todos' });
    expect(fetchMock).toHaveBeenCalledWith('/api/resgates?competencia=2026-01', expect.anything());
    expect(resgates[0].quantidadeHerdeiros).toBeNull();
  });

  it('sinaliza indisponibilidade do serviço e violação de contrato', async () => {
    fetchMock.mockImplementationOnce(() => Promise.reject(new TypeError('falha de rede')));
    await expect(getResgates()).rejects.toBeInstanceOf(ErroServicoDados);

    fetchMock.mockImplementationOnce(() => respostaJson({ erro: 'x' }, 500));
    await expect(getResgates()).rejects.toThrow('HTTP 500');

    fetchMock.mockImplementationOnce(() => respostaJson([{ id: 'x' }]));
    await expect(getResgates()).rejects.toBeInstanceOf(ContratoDadosError);
  });
});

describe('telas com dados da API', () => {
  it('Visão Geral exibe indicadores disponíveis e marca os indisponíveis', async () => {
    renderizar(<VisaoGeralPage />);
    expect(await screen.findByText('12')).toBeInTheDocument();
    expect(screen.getByText('Não disponível: orçamento ausente na fonte')).toBeInTheDocument();
    expect(screen.getAllByText('Não disponível').length).toBeGreaterThanOrEqual(2);
    expect(await screen.findByText(/Limitações dos dados nesta tela \(1\)/)).toBeInTheDocument();
  });

  it('Resgates exibe "—" para herdeiros e prazo desconhecidos, sem convertê-los em zero', async () => {
    renderizar(<ResgatesPage />);
    const linha = (await screen.findByText('#TMP-AAAA0001')).closest('tr')!;
    expect(within(linha).getByText('Sem data de documentação')).toBeInTheDocument();
    expect(within(linha).getAllByText('—').length).toBeGreaterThanOrEqual(2);
    expect(within(linha).queryByText('0')).toBeNull();
  });

  it('Auxílio Funeral mostra o realizado e o orçamento indisponível', async () => {
    renderizar(<AuxilioFuneralPage />);
    expect(await screen.findByText(/3 benefícios pagos \(soma parcial: 1 sem valor\)/)).toBeInTheDocument();
    expect(screen.getAllByText('Não disponível: orçamento ausente na fonte').length).toBe(1);
  });

  it('exibe estado de erro quando o serviço de dados está indisponível', async () => {
    fetchMock.mockImplementation(() => Promise.reject(new TypeError('falha de rede')));
    renderizar(<VisaoGeralPage />);
    await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent('Não foi possível carregar os dados'));
  });
});
