// src/components/dividas/Dividas.js
import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { escutarDividas } from '../../services/firestoreService';
import { format } from 'date-fns';

const fmt = v => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(v || 0);
const fmtDate = ts => { try { const d = ts?.toDate ? ts.toDate() : new Date(ts); return format(d, 'dd/MM/yyyy'); } catch { return '—'; } };
const STATUS_LABELS = { aberta: 'Aberta', parcial: 'Parcial', quitada: 'Quitada', atrasada: 'Atrasada' };

function StatusBadge({ status }) {
  return <span className={`badge badge-${status}`}>{STATUS_LABELS[status] || status}</span>;
}

export default function Dividas() {
  const [dividas, setDividas] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filtroStatus, setFiltroStatus] = useState('todos');

  useEffect(() => {
    const unsub = escutarDividas(data => { setDividas(data); setLoading(false); });
    return unsub;
  }, []);

  const filtered = dividas.filter(d => {
    const matchSearch = d.nomeDevedor?.toLowerCase().includes(search.toLowerCase()) || d.descricao?.toLowerCase().includes(search.toLowerCase());
    const matchStatus = filtroStatus === 'todos' || d.status === filtroStatus;
    return matchSearch && matchStatus;
  });

  const totalAberto = filtered.filter(d => d.status !== 'quitada').reduce((a, d) => a + (d.valorOriginal - (d.valorPago || 0)), 0);
  const totalRecebido = filtered.reduce((a, d) => a + (d.valorPago || 0), 0);

  return (
    <div>
      <div className="topbar">
        <div>
          <div className="topbar-title">Dívidas</div>
          <div className="topbar-subtitle">{dividas.length} cobrança(s) no total</div>
        </div>
      </div>

      <div className="page-content animate-fade-in">
        {/* Filtros */}
        <div className="card mb-6" style={{ padding: '16px' }}>
          <div className="form-grid">
            <input className="form-control" placeholder="🔍 Buscar por devedor ou descrição..."
              value={search} onChange={e => setSearch(e.target.value)} />
            <select className="form-control" value={filtroStatus} onChange={e => setFiltroStatus(e.target.value)}>
              <option value="todos">Todos os status</option>
              <option value="aberta">Abertas</option>
              <option value="parcial">Parciais</option>
              <option value="atrasada">Atrasadas</option>
              <option value="quitada">Quitadas</option>
            </select>
          </div>
        </div>

        {/* Resumo */}
        <div className="grid-2 mb-6">
          <div className="card" style={{ padding: '16px 20px' }}>
            <div className="text-xs text-muted" style={{ marginBottom: '4px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Total em Aberto (filtrado)</div>
            <div className="font-mono" style={{ fontSize: '20px', fontWeight: '700', color: 'var(--danger)' }}>{fmt(totalAberto)}</div>
          </div>
          <div className="card" style={{ padding: '16px 20px' }}>
            <div className="text-xs text-muted" style={{ marginBottom: '4px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Total Recebido (filtrado)</div>
            <div className="font-mono" style={{ fontSize: '20px', fontWeight: '700', color: 'var(--success)' }}>{fmt(totalRecebido)}</div>
          </div>
        </div>

        {/* Tabela */}
        {loading ? (
          <div className="loading-overlay"><div className="spinner" /></div>
        ) : !filtered.length ? (
          <div className="empty-state">
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
            <h3>Nenhuma dívida encontrada</h3>
            <p>Cadastre devedores e adicione dívidas para começar</p>
          </div>
        ) : (
          <div className="table-container">
            <table>
              <thead>
                <tr>
                  <th>Devedor</th>
                  <th>Descrição</th>
                  <th>Valor Original</th>
                  <th>Pago</th>
                  <th>Saldo</th>
                  <th>Vencimento</th>
                  <th>Status</th>
                  <th>Ações</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map(d => {
                  const saldo = d.valorOriginal - (d.valorPago || 0);
                  return (
                    <tr key={d.id}>
                      <td className="td-primary">{d.nomeDevedor || '—'}</td>
                      <td style={{ maxWidth: '180px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{d.descricao}</td>
                      <td className="font-mono">{fmt(d.valorOriginal)}</td>
                      <td className="font-mono text-success">{fmt(d.valorPago)}</td>
                      <td className="font-mono" style={{ color: saldo > 0.01 ? 'var(--danger)' : 'var(--success)', fontWeight: '600' }}>{fmt(saldo)}</td>
                      <td style={{ whiteSpace: 'nowrap' }}>{fmtDate(d.dataVencimento)}</td>
                      <td><StatusBadge status={d.status} /></td>
                      <td>
                        <Link to={`/devedores/${d.devedorId}`} className="btn btn-secondary btn-sm">
                          <svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
                          Detalhes
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
