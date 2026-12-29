import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import App from './App';

describe('Portal de Gerenciamento de Associados Falecidos', () => {
  it('renderiza o layout institucional e a navegação principal', async () => {
    render(<App />);

    const cabecalho = within(screen.getByRole('banner'));
    expect(cabecalho.getByText('Cooperforte')).toBeInTheDocument();
    expect(cabecalho.getByText('Portal de Gerenciamento de Associados Falecidos')).toBeInTheDocument();
    expect(screen.getByText('GECOR/COADM')).toBeInTheDocument();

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

  it('aplica o tema salvo na montagem e persiste a alternância', () => {
    localStorage.setItem('cooperforte_theme', 'dark');
    try {
      const app = render(<App />);
      expect(document.documentElement).toHaveClass('dark');
      fireEvent.click(screen.getByRole('button', { name: 'Alternar para tema claro' }));
      expect(document.documentElement).not.toHaveClass('dark');
      expect(localStorage.getItem('cooperforte_theme')).toBe('light');
      app.unmount();
      render(<App />);
      expect(screen.getByRole('button', { name: 'Alternar para tema escuro' })).toBeInTheDocument();
    } finally {
      localStorage.removeItem('cooperforte_theme');
      document.documentElement.classList.remove('dark');
    }
  });
});
