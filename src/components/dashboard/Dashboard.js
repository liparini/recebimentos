// src/components/dashboard/Dashboard.js
import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { gerarEstatisticasDashboard, calcularStatus } from '../../services/firestoreService';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';

function formatCurrency(v) {
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(v || 0);
}

function fromTimestamp(ts) {
  return ts?.toDate ? ts.toDate() : ts ? new Date(ts) : null;
}

function StatCard({ label, value, color, icon, sub }) {
  return (
    <div className="stat-card" style={{ '--accent-color': color }}>
      <div className="stat-icon" style={{ background: color + '20', color }}>
        {icon}
      </div>
      <div>
        <div className="stat-value" style={{ color }}>{value}</div>
        <div className="stat-label">{label}</div>
        {sub && <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '2px' }}>{sub}</div>}
      </div>
    </div>
  );
}

function StatusBadge({ status }) {
  return <span className={`badge badge-${status}`}>{status.charAt(0).toUpperCase() + status.slice(1)}</span>;
}

export default function Dashboard() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadStats();
  }, []);

  async function loadStats() {
    try {
      const data = await gerarEstatisticasDashboard();
      setStats(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  if (loading) return (
    <div>
      <div className="topbar">
        <div><div className="topbar-title">Dashboard</div><div className="topbar-subtitle">Visão geral do sistema</div></div>
      </div>
      <div className="page-content">
        <div className="loading-overlay"><div className="spinner" /></div>
      </div>
    </div>
  );

  const hoje = format(new Date(), "EEEE, dd 'de' MMMM 'de' yyyy", { locale: ptBR });

  return (
    <div>
      <div className="topbar">
        <div>
          <div className="topbar-title">Dashboard</div>
          <div className="topbar-subtitle">{hoje}</div>
        </div>
        <button className="btn btn-secondary btn-sm" onClick={loadStats}>
          <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="1 4 1 10 7 10"/><path d="M3.51 15a9 9 0 1 0 .49-3.54"/></svg>
          Atualizar
        </button>
      </div>

      <div className="page-content animate-fade-in">
        {/* Alertas urgentes */}
        {stats.atrasadas > 0 && (
          <div className="alert alert-danger mb-6">
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>
            <strong>{stats.atrasadas} cobrança(s) atrasada(s)</strong> — necessitam atenção imediata.
            <Link to="/dividas" style={{ color: 'inherit', marginLeft: 'auto', textDecoration: 'underline', fontSize: '13px' }}>Ver todas</Link>
          </div>
        )}
        {stats.vencendoHoje > 0 && (
          <div className="alert alert-warning mb-6">
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
            <strong>{stats.vencendoHoje} cobrança(s) vencendo hoje</strong> — acompanhe os pagamentos.
          </div>
        )}

        {/* KPIs */}
        <div className="grid-4 mb-8">
          <StatCard label="Total em Aberto" value={formatCurrency(stats.totalAberto)} color="var(--danger)" icon={
            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
          } />
          <StatCard label="Total Recebido" value={formatCurrency(stats.totalRecebido)} color="var(--success)" icon={
            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="20 6 9 17 4 12"/></svg>
          } />
          <StatCard label="Devedores" value={stats.totalDevedores} color="var(--accent)" icon={
            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/></svg>
          } sub={`${stats.atrasadas} inadimplentes`} />
          <StatCard label="Cobranças" value={stats.totalDividas} color="var(--info)" icon={
            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
          } sub={`${stats.quitadas} quitadas / ${stats.pendentes} pendentes`} />
        </div>

        <div className="grid-2 mb-8">
          {/* Vencendo Hoje */}
          <div className="card">
            <div className="flex-between mb-4">
              <div className="card-title" style={{ color: 'var(--warning)', marginBottom: 0 }}>
                ⏰ Vencendo Hoje ({stats.vencendoHojeItems?.length || 0})
              </div>
              <Link to="/dividas" className="btn btn-secondary btn-sm">Ver todas</Link>
            </div>
            {!stats.vencendoHojeItems?.length ? (
              <div style={{ textAlign: 'center', padding: '24px', color: 'var(--text-muted)', fontSize: '14px' }}>
                ✅ Nenhuma cobrança vencendo hoje
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {stats.vencendoHojeItems.slice(0, 5).map(d => (
                  <div key={d.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 12px', background: 'var(--bg-input)', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border)' }}>
                    <div>
                      <div style={{ fontSize: '14px', fontWeight: '500', color: 'var(--text-primary)' }}>{d.nomeDevedor || 'Devedor'}</div>
                      <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>{d.descricao}</div>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <div style={{ fontSize: '14px', fontWeight: '600', color: 'var(--warning)', fontFamily: 'var(--font-mono)' }}>
                        {formatCurrency(d.valorOriginal - (d.valorPago || 0))}
                      </div>
                      <StatusBadge status={d.status} />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Atrasadas */}
          <div className="card">
            <div className="flex-between mb-4">
              <div className="card-title" style={{ color: 'var(--danger)', marginBottom: 0 }}>
                🔴 Cobranças Atrasadas ({stats.ataradasItems?.length || 0})
              </div>
              <Link to="/dividas" className="btn btn-secondary btn-sm">Ver todas</Link>
            </div>
            {!stats.ataradasItems?.length ? (
              <div style={{ textAlign: 'center', padding: '24px', color: 'var(--text-muted)', fontSize: '14px' }}>
                ✅ Nenhuma cobrança atrasada
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {stats.ataradasItems.slice(0, 5).map(d => {
                  const venc = fromTimestamp(d.dataVencimento);
                  return (
                    <div key={d.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 12px', background: 'var(--danger-bg)', borderRadius: 'var(--radius-sm)', border: '1px solid rgba(239,68,68,0.2)' }}>
                      <div>
                        <div style={{ fontSize: '14px', fontWeight: '500', color: 'var(--text-primary)' }}>{d.nomeDevedor || 'Devedor'}</div>
                        <div style={{ fontSize: '12px', color: 'var(--danger)' }}>
                          Venceu em {venc ? format(venc, 'dd/MM/yyyy') : '-'}
                        </div>
                      </div>
                      <div style={{ textAlign: 'right' }}>
                        <div style={{ fontSize: '14px', fontWeight: '600', color: 'var(--danger)', fontFamily: 'var(--font-mono)' }}>
                          {formatCurrency(d.valorOriginal - (d.valorPago || 0))}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Resumo de status */}
        <div className="card">
          <div className="card-title mb-4">Resumo Geral por Status</div>
          <div style={{ display: 'flex', gap: '24px', flexWrap: 'wrap' }}>
            {[
              { label: 'Abertas',  count: stats.dividas?.filter(d => d.status === 'aberta').length || 0,   color: 'var(--info)',    badge: 'aberta' },
              { label: 'Parciais', count: stats.dividas?.filter(d => d.status === 'parcial').length || 0,  color: 'var(--warning)', badge: 'parcial' },
              { label: 'Atrasadas',count: stats.dividas?.filter(d => d.status === 'atrasada').length || 0, color: 'var(--danger)',  badge: 'atrasada' },
              { label: 'Quitadas', count: stats.dividas?.filter(d => d.status === 'quitada').length || 0,  color: 'var(--success)', badge: 'quitada' },
            ].map(item => (
              <div key={item.label} style={{ flex: '1', minWidth: '140px', padding: '16px', background: 'var(--bg-input)', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border)', textAlign: 'center' }}>
                <div style={{ fontSize: '32px', fontWeight: '700', fontFamily: 'var(--font-mono)', color: item.color, lineHeight: 1, marginBottom: '6px' }}>{item.count}</div>
                <StatusBadge status={item.badge} />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
