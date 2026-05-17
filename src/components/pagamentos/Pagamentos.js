// src/components/pagamentos/Pagamentos.js
import React, { useState, useEffect } from 'react';
import { getDocs, collection, query, orderBy } from 'firebase/firestore';
import { db } from '../../services/firebase';
import { format, startOfMonth, endOfMonth } from 'date-fns';
import { ptBR } from 'date-fns/locale';

const fmt = v => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(v || 0);
const fmtDate = ts => { try { const d = ts?.toDate ? ts.toDate() : new Date(ts); return format(d, 'dd/MM/yyyy'); } catch { return '—'; } };

const FORMA_COLORS = { PIX: 'var(--accent)', Dinheiro: 'var(--success)', 'Transferência': 'var(--info)', Cartão: 'var(--warning)', Outros: 'var(--text-muted)' };

export default function Pagamentos() {
  const [pagamentos, setPagamentos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filtroForma, setFiltroForma] = useState('todas');
  const [dataInicio, setDataInicio] = useState(format(startOfMonth(new Date()), 'yyyy-MM-dd'));
  const [dataFim, setDataFim] = useState(format(endOfMonth(new Date()), 'yyyy-MM-dd'));

  useEffect(() => { load(); }, []);

  async function load() {
    setLoading(true);
    try {
      const snap = await getDocs(query(collection(db, 'pagamentos'), orderBy('dataPagamento', 'desc')));
      setPagamentos(snap.docs.map(d => ({ id: d.id, ...d.data() })));
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  }

  const filtered = pagamentos.filter(p => {
    const data = p.dataPagamento?.toDate ? p.dataPagamento.toDate() : new Date(p.dataPagamento);
    const inicio = new Date(dataInicio + 'T00:00:00');
    const fim    = new Date(dataFim    + 'T23:59:59');
    const matchData = data >= inicio && data <= fim;
    const matchForma = filtroForma === 'todas' || p.formaPagamento === filtroForma;
    return matchData && matchForma;
  });

  const totalFiltrado = filtered.reduce((a, p) => a + (p.valor || 0), 0);
  const porForma = filtered.reduce((acc, p) => { acc[p.formaPagamento] = (acc[p.formaPagamento] || 0) + p.valor; return acc; }, {});

  return (
    <div>
      <div className="topbar">
        <div>
          <div className="topbar-title">Pagamentos</div>
          <div className="topbar-subtitle">Histórico completo de recebimentos</div>
        </div>
        <button className="btn btn-secondary btn-sm" onClick={load}>
          <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="1 4 1 10 7 10"/><path d="M3.51 15a9 9 0 1 0 .49-3.54"/></svg>
          Atualizar
        </button>
      </div>

      <div className="page-content animate-fade-in">
        {/* Filtros */}
        <div className="card mb-6" style={{ padding: '16px' }}>
          <div className="form-grid-3">
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label">Data Início</label>
              <input type="date" className="form-control" value={dataInicio} onChange={e => setDataInicio(e.target.value)} />
            </div>
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label">Data Fim</label>
              <input type="date" className="form-control" value={dataFim} onChange={e => setDataFim(e.target.value)} />
            </div>
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label">Forma de Pagamento</label>
              <select className="form-control" value={filtroForma} onChange={e => setFiltroForma(e.target.value)}>
                <option value="todas">Todas</option>
                {['PIX', 'Dinheiro', 'Transferência', 'Cartão', 'Outros'].map(f => <option key={f}>{f}</option>)}
              </select>
            </div>
          </div>
        </div>

        {/* Resumo */}
        <div className="grid-4 mb-6">
          <div className="stat-card" style={{ '--accent-color': 'var(--success)' }}>
            <div className="stat-icon" style={{ background: 'var(--success-bg)', color: 'var(--success)' }}>
              <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="20 6 9 17 4 12"/></svg>
            </div>
            <div>
              <div className="stat-value" style={{ color: 'var(--success)' }}>{fmt(totalFiltrado)}</div>
              <div className="stat-label">Total Recebido</div>
            </div>
          </div>
          {Object.entries(porForma).slice(0, 3).map(([forma, valor]) => (
            <div key={forma} className="stat-card" style={{ '--accent-color': FORMA_COLORS[forma] || 'var(--text-muted)' }}>
              <div className="stat-icon" style={{ background: (FORMA_COLORS[forma] || 'var(--text-muted)') + '20', color: FORMA_COLORS[forma] || 'var(--text-muted)' }}>
                <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="1" y="4" width="22" height="16" rx="2" ry="2"/><line x1="1" y1="10" x2="23" y2="10"/></svg>
              </div>
              <div>
                <div className="stat-value" style={{ color: FORMA_COLORS[forma] || 'var(--text-muted)' }}>{fmt(valor)}</div>
                <div className="stat-label">{forma}</div>
              </div>
            </div>
          ))}
        </div>

        {/* Tabela */}
        {loading ? (
          <div className="loading-overlay"><div className="spinner" /></div>
        ) : !filtered.length ? (
          <div className="empty-state">
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><rect x="1" y="4" width="22" height="16" rx="2" ry="2"/><line x1="1" y1="10" x2="23" y2="10"/></svg>
            <h3>Nenhum pagamento no período</h3>
            <p>Ajuste os filtros ou registre pagamentos nas dívidas</p>
          </div>
        ) : (
          <div className="table-container">
            <table>
              <thead>
                <tr>
                  <th>Data</th>
                  <th>Devedor</th>
                  <th>Valor</th>
                  <th>Forma</th>
                  <th>Observação</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map(p => (
                  <tr key={p.id}>
                    <td style={{ whiteSpace: 'nowrap' }}>{fmtDate(p.dataPagamento)}</td>
                    <td className="td-primary">{p.nomeDevedor || '—'}</td>
                    <td className="font-mono text-success" style={{ fontWeight: '600' }}>{fmt(p.valor)}</td>
                    <td>
                      <span style={{ color: FORMA_COLORS[p.formaPagamento] || 'var(--text-muted)', fontWeight: '500', fontSize: '13px' }}>
                        {p.formaPagamento}
                      </span>
                    </td>
                    <td style={{ color: 'var(--text-muted)', fontSize: '13px' }}>{p.observacao || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
