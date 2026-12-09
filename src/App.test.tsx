import { render, screen } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import App from './App';

describe('Portal de Gerenciamento de Associados Falecidos', () => {
  it('renderiza o layout institucional e a navegação principal', async () => {
    render(<App />);

    // Verifica a marca institucional no Sidebar
    expect(screen.getByText('COOPERFORTE')).toBeInTheDocument();
    expect(screen.getAllByText(/GECOR \/ COADM/i).length).toBeGreaterThan(0);

    // Verifica a presença dos 6 painéis de navegação
    expect(await screen.findByRole('link', { name: /Visão Geral/i })).toBeInTheDocument();
    expect(await screen.findByRole('link', { name: /Resgates a Herdeiros/i })).toBeInTheDocument();
    expect(await screen.findByRole('link', { name: /Consolidação Resgate/i })).toBeInTheDocument();
    expect(await screen.findByRole('link', { name: /Auxílio Funeral/i })).toBeInTheDocument();
    expect(await screen.findByRole('link', { name: /Sinistros/i })).toBeInTheDocument();
    expect(await screen.findByRole('link', { name: /Valores Apropriados/i })).toBeInTheDocument();

    // Verifica presença de módulos futuros desabilitados
    expect(screen.getByText('Novo Cadastro')).toBeInTheDocument();
    expect(screen.getByText('Remessa CNAB')).toBeInTheDocument();
  });
});
