// src/App.js
import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import PrivateRoute from './components/shared/PrivateRoute';
import Layout from './components/shared/Layout';
import Login from './components/auth/Login';
import Dashboard from './components/dashboard/Dashboard';
import Devedores from './components/devedores/Devedores';
import DevedorDetalhes from './components/devedores/DevedorDetalhes';
import Dividas from './components/dividas/Dividas';
import Pagamentos from './components/pagamentos/Pagamentos';
import Relatorios from './components/relatorios/Relatorios';
import './styles/global.css';

function PrivatePage({ children }) {
  return (
    <PrivateRoute>
      <Layout>{children}</Layout>
    </PrivateRoute>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/" element={<Navigate to="/dashboard" replace />} />
          <Route path="/dashboard"           element={<PrivatePage><Dashboard /></PrivatePage>} />
          <Route path="/devedores"           element={<PrivatePage><Devedores /></PrivatePage>} />
          <Route path="/devedores/:id"       element={<PrivatePage><DevedorDetalhes /></PrivatePage>} />
          <Route path="/dividas"             element={<PrivatePage><Dividas /></PrivatePage>} />
          <Route path="/pagamentos"          element={<PrivatePage><Pagamentos /></PrivatePage>} />
          <Route path="/relatorios"          element={<PrivatePage><Relatorios /></PrivatePage>} />
          <Route path="*"                    element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
