import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { ThemeProvider } from './contexts/ThemeContext';
import { FilterProvider } from './contexts/FilterContext';
import { AppLayout } from './components/layout/AppLayout';

import { VisaoGeralPage } from './pages/VisaoGeralPage';
import { ResgatesPage } from './pages/ResgatesPage';
import { ConsolidacaoPage } from './pages/ConsolidacaoPage';
import { AuxilioFuneralPage } from './pages/AuxilioFuneralPage';
import { SinistrosPage } from './pages/SinistrosPage';
import { ValoresApropriadosPage } from './pages/ValoresApropriadosPage';

export default function App() {
  return (
    <ThemeProvider>
      <FilterProvider>
        <BrowserRouter>
          <Routes>
            <Route element={<AppLayout />}>
              <Route path="/" element={<VisaoGeralPage />} />
              <Route path="/resgates" element={<ResgatesPage />} />
              <Route path="/consolidacao" element={<ConsolidacaoPage />} />
              <Route path="/auxilio-funeral" element={<AuxilioFuneralPage />} />
              <Route path="/sinistros" element={<SinistrosPage />} />
              <Route path="/valores-apropriados" element={<ValoresApropriadosPage />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Route>
          </Routes>
        </BrowserRouter>
      </FilterProvider>
    </ThemeProvider>
  );
}
