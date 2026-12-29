import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import App from './App';

describe('Portal de Gerenciamento de Associados Falecidos', () => {
  it('renderiza o layout institucional e a navegação principal', () => {
    render(<App />);

    const cabecalho = within(screen.getByRole('banner'));
    expect(cabecalho.getByRole('img', { name: 'Cooperforte' })).toBeInTheDocument();
    expect(cabecalho.getByText('Portal de Gerenciamento de Associados Falecidos')).toBeInTheDocument();
    expect(screen.getByText('GECOR/COADM')).toBeInTheDocument();

    const controleMenu = cabecalho.getByRole('button', { name: 'Expandir menu lateral' });
    fireEvent.click(controleMenu);
    expect(controleMenu).toHaveAttribute('aria-expanded', 'true');

    const paineis = screen.getByRole('navigation', { name: 'Painéis analíticos' });
    const links = within(paineis).getAllByRole('link');
    expect(links.map((link) => link.textContent)).toEqual([
      'Visão Geral',
      'Resgates a Herdeiros',
      'Consolidação Resgate',
      'Auxílio Funeral',
      'Sinistros',
      'Valores Apropriados',
    ]);

    // Verifica presença de módulos futuros desabilitados
    expect(screen.getByText('Novo Cadastro')).toBeInTheDocument();
    expect(screen.getByText('Remessa CNAB')).toBeInTheDocument();

    fireEvent.click(controleMenu);
    expect(controleMenu).toHaveAttribute('aria-expanded', 'false');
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
