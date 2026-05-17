// src/components/devedores/DevedorDetalhes.js
import React, { useState, useEffect, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '../../services/firebase';
import {
  listarDividasPorDevedor, adicionarDivida, excluirDivida,
  listarPagamentosPorDivida, registrarPagamento
} from '../../services/firestoreService';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';

const fmt = v => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(v || 0);
const fmtDate = ts => { try { const d = ts?.toDate ? ts.toDate() : new Date(ts); return format(d, 'dd/MM/yyyy'); } catch { return '—'; } };
const FORMAS = ['PIX', 'Dinheiro', 'Transferência', 'Cartão', 'Outros'];
const STATUS_LABELS = { aberta: 'Aberta', parcial: 'Parcial', quitada: 'Quitada', atrasada: 'Atrasada' };

function StatusBadge({ status }) {
  return <span className={`badge badge-${status}`}>{STATUS_LABELS[status] || status}</span>;
}

function Modal({ title, onClose, children, footer }) {
  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal modal-lg">
        <div className="modal-header">
          <h2 className="modal-title">{title}</h2>
          <button className="btn btn-secondary btn-icon" onClick={onClose}>
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
          </button>
        </div>
        <div className="modal-body">{children}</div>
        {footer && <div className="modal-footer">{footer}</div>}
      </div>
    </div>
  );
}

export default function DevedorDetalhes() {
  const { id } = useParams();
  const [devedor, setDevedor] = useState(null);
  const [dividas, setDividas] = useState([]);
  const [loading, setLoading] = useState(true);

  // Modals
  const [modalDivida, setModalDivida] = useState(false);
  const [modalPagamento, setModalPagamento] = useState(null); // dividaId
  const [modalHistorico, setModalHistorico] = useState(null);
  const [historico, setHistorico] = useState([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  // Forms
  const [formDivida, setFormDivida] = useState({ descricao: '', valorOriginal: '', dataVencimento: '' });
  const [formPag, setFormPag] = useState({ valor: '', formaPagamento: 'PIX', observacao: '', dataPagamento: format(new Date(), 'yyyy-MM-dd') });

  const load = useCallback(async () => {
    const snap = await getDoc(doc(db, 'devedores', id));
    if (snap.exists()) setDevedor({ id: snap.id, ...snap.data() });
    const divs = await listarDividasPorDevedor(id);
    // Enriquecer com nome devedor
    setDividas(divs.map(d => ({ ...d, nomeDevedor: snap.data()?.nome })));
    setLoading(false);
  }, [id]);

  useEffect(() => { load(); }, [load]);

  // Stats do devedor
  const totalDivido = dividas.reduce((a, d) => a + d.valorOriginal, 0);
  const totalPago = dividas.reduce((a, d) => a + (d.valorPago || 0), 0);
  const totalAberto = totalDivido - totalPago;

  async function handleAddDivida() {
    if (!formDivida.descricao || !formDivida.valorOriginal) { setError('Descrição e valor são obrigatórios.'); return; }
    setSaving(true); setError('');
    try {
      await adicionarDivida({
        devedorId: id,
        nomeDevedor: devedor?.nome,
        descricao: formDivida.descricao,
        valorOriginal: parseFloat(formDivida.valorOriginal),
        dataVencimento: formDivida.dataVencimento ? new Date(formDivida.dataVencimento + 'T12:00:00') : null
      });
      setModalDivida(false);
      setFormDivida({ descricao: '', valorOriginal: '', dataVencimento: '' });
      await load();
    } catch (e) { setError(e.message); }
    finally { setSaving(false); }
  }

  async function handlePagamento() {
    const valor = parseFloat(formPag.valor);
    const divida = dividas.find(d => d.id === modalPagamento);
    const saldo = divida.valorOriginal - (divida.valorPago || 0);
    if (!valor || valor <= 0) { setError('Informe um valor válido.'); return; }
    if (valor > saldo + 0.01) { setError(`Valor maior que o saldo devedor (${fmt(saldo)}).`); return; }
    setSaving(true); setError('');
    try {
      await registrarPagamento(modalPagamento, {
        valor,
        formaPagamento: formPag.formaPagamento,
        observacao: formPag.observacao,
        dataPagamento: new Date(formPag.dataPagamento + 'T12:00:00')
      });
      setModalPagamento(null);
      setFormPag({ valor: '', formaPagamento: 'PIX', observacao: '', dataPagamento: format(new Date(), 'yyyy-MM-dd') });
      await load();
    } catch (e) { setError(e.message); }
    finally { setSaving(false); }
  }

  async function verHistorico(dividaId) {
    const pags = await listarPagamentosPorDivida(dividaId);
    setHistorico(pags);
    setModalHistorico(dividaId);
  }

  if (loading) return <div className="loading-overlay"><div className="spinner" /></div>;
  if (!devedor) return <div className="page-content"><p>Devedor não encontrado.</p></div>;

  return (
    <div>
      <div className="topbar">
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <Link to="/devedores" className="btn btn-secondary btn-sm">
            <svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/></svg>
          </Link>
          <div>
            <div className="topbar-title">{devedor.nome}</div>
            <div className="topbar-subtitle">Detalhes e cobranças</div>
          </div>
        </div>
        <button className="btn btn-primary" onClick={() => { setFormDivida({ descricao: '', valorOriginal: '', dataVencimento: '' }); setError(''); setModalDivida(true); }}>
          <svg xmlns="http://www.w3.org/2000/svg" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
          Nova Dívida
        </button>
      </div>

      <div className="page-content animate-fade-in">
        {/* Cards do devedor */}
        <div className="grid-4 mb-8">
          <div className="stat-card" style={{ '--accent-color': 'var(--accent)' }}>
            <div className="stat-icon" style={{ background: 'var(--accent-glow)', color: 'var(--accent)' }}>
              <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
            </div>
            <div>
              <div className="stat-value" style={{ color: 'var(--accent)', fontSize: '16px' }}>{devedor.telefone}</div>
              <div className="stat-label">Telefone</div>
              {devedor.cpf && <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>CPF: {devedor.cpf}</div>}
            </div>
          </div>
          <div className="stat-card" style={{ '--accent-color': 'var(--danger)' }}>
            <div className="stat-icon" style={{ background: 'var(--danger-bg)', color: 'var(--danger)' }}>
              <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
            </div>
            <div>
              <div className="stat-value" style={{ color: 'var(--danger)' }}>{fmt(totalAberto)}</div>
              <div className="stat-label">Total em Aberto</div>
            </div>
          </div>
          <div className="stat-card" style={{ '--accent-color': 'var(--success)' }}>
            <div className="stat-icon" style={{ background: 'var(--success-bg)', color: 'var(--success)' }}>
              <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="20 6 9 17 4 12"/></svg>
            </div>
            <div>
              <div className="stat-value" style={{ color: 'var(--success)' }}>{fmt(totalPago)}</div>
              <div className="stat-label">Total Pago</div>
            </div>
          </div>
          <div className="stat-card" style={{ '--accent-color': 'var(--info)' }}>
            <div className="stat-icon" style={{ background: 'var(--info-bg)', color: 'var(--info)' }}>
              <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
            </div>
            <div>
              <div className="stat-value" style={{ color: 'var(--info)' }}>{dividas.length}</div>
              <div className="stat-label">Dívidas</div>
            </div>
          </div>
        </div>

        {/* Lista de dívidas */}
        <div className="card">
          <div className="card-title mb-4">Cobranças</div>
          {!dividas.length ? (
            <div className="empty-state" style={{ padding: '40px' }}>
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
              <h3>Nenhuma dívida cadastrada</h3>
              <p>Clique em "Nova Dívida" para adicionar</p>
            </div>
          ) : (
            <div className="table-container">
              <table>
                <thead>
                  <tr>
                    <th>Descrição</th>
                    <th>Valor Original</th>
                    <th>Valor Pago</th>
                    <th>Saldo</th>
                    <th>Vencimento</th>
                    <th>Status</th>
                    <th>Ações</th>
                  </tr>
                </thead>
                <tbody>
                  {dividas.map(d => {
                    const saldo = d.valorOriginal - (d.valorPago || 0);
                    return (
                      <tr key={d.id}>
                        <td className="td-primary">{d.descricao}</td>
                        <td className="font-mono">{fmt(d.valorOriginal)}</td>
                        <td className="font-mono text-success">{fmt(d.valorPago)}</td>
                        <td className="font-mono" style={{ color: saldo > 0 ? 'var(--danger)' : 'var(--success)', fontWeight: '600' }}>
                          {fmt(saldo)}
                        </td>
                        <td>{fmtDate(d.dataVencimento)}</td>
                        <td><StatusBadge status={d.status} /></td>
                        <td>
                          <div className="flex gap-2">
                            {d.status !== 'quitada' && (
                              <button className="btn btn-success btn-sm" onClick={() => { setModalPagamento(d.id); setError(''); setFormPag({ valor: '', formaPagamento: 'PIX', observacao: '', dataPagamento: format(new Date(), 'yyyy-MM-dd') }); }}>
                                <svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="1" y="4" width="22" height="16" rx="2" ry="2"/><line x1="1" y1="10" x2="23" y2="10"/></svg>
                                Pagar
                              </button>
                            )}
                            <button className="btn btn-secondary btn-sm" onClick={() => verHistorico(d.id)}>
                              <svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
                              Histórico
                            </button>
                            <button className="btn btn-danger btn-sm" onClick={async () => { if (window.confirm('Excluir esta dívida?')) { await excluirDivida(d.id); load(); } }}>
                              <svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/></svg>
                            </button>
                          </div>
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

      {/* Modal Nova Dívida */}
      {modalDivida && (
        <Modal title="Nova Dívida" onClose={() => setModalDivida(false)} footer={
          <>
            <button className="btn btn-secondary" onClick={() => setModalDivida(false)}>Cancelar</button>
            <button className="btn btn-primary" onClick={handleAddDivida} disabled={saving}>
              {saving ? <><span className="spinner" style={{ width: '14px', height: '14px' }} />Salvando...</> : 'Salvar Dívida'}
            </button>
          </>
        }>
          {error && <div className="alert alert-danger"><svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>{error}</div>}
          <div className="form-group">
            <label className="form-label">Descrição *</label>
            <input className="form-control" placeholder="Ex: Empréstimo pessoal, compra a prazo..." value={formDivida.descricao} onChange={e => setFormDivida(f => ({ ...f, descricao: e.target.value }))} />
          </div>
          <div className="form-grid">
            <div className="form-group">
              <label className="form-label">Valor Original (R$) *</label>
              <input type="number" step="0.01" min="0" className="form-control" placeholder="0,00" value={formDivida.valorOriginal} onChange={e => setFormDivida(f => ({ ...f, valorOriginal: e.target.value }))} />
            </div>
            <div className="form-group">
              <label className="form-label">Data de Vencimento</label>
              <input type="date" className="form-control" value={formDivida.dataVencimento} onChange={e => setFormDivida(f => ({ ...f, dataVencimento: e.target.value }))} />
            </div>
          </div>
        </Modal>
      )}

      {/* Modal Pagamento */}
      {modalPagamento && (
        <Modal title="Registrar Pagamento" onClose={() => setModalPagamento(null)} footer={
          <>
            <button className="btn btn-secondary" onClick={() => setModalPagamento(null)}>Cancelar</button>
            <button className="btn btn-success" onClick={handlePagamento} disabled={saving}>
              {saving ? <><span className="spinner" style={{ width: '14px', height: '14px' }} />Registrando...</> : 'Confirmar Pagamento'}
            </button>
          </>
        }>
          {error && <div className="alert alert-danger"><svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>{error}</div>}
          {(() => {
            const d = dividas.find(x => x.id === modalPagamento);
            const saldo = d ? d.valorOriginal - (d.valorPago || 0) : 0;
            return (
              <div className="alert alert-info mb-4">
                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
                Saldo devedor: <strong>{fmt(saldo)}</strong> — Pago até agora: <strong>{fmt(d?.valorPago)}</strong>
              </div>
            );
          })()}
          <div className="form-grid">
            <div className="form-group">
              <label className="form-label">Valor do Pagamento (R$) *</label>
              <input type="number" step="0.01" min="0" className="form-control" placeholder="0,00" value={formPag.valor} onChange={e => setFormPag(f => ({ ...f, valor: e.target.value }))} autoFocus />
            </div>
            <div className="form-group">
              <label className="form-label">Data do Pagamento</label>
              <input type="date" className="form-control" value={formPag.dataPagamento} onChange={e => setFormPag(f => ({ ...f, dataPagamento: e.target.value }))} />
            </div>
          </div>
          <div className="form-grid">
            <div className="form-group">
              <label className="form-label">Forma de Pagamento</label>
              <select className="form-control" value={formPag.formaPagamento} onChange={e => setFormPag(f => ({ ...f, formaPagamento: e.target.value }))}>
                {FORMAS.map(f => <option key={f}>{f}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Observação</label>
              <input className="form-control" placeholder="Opcional..." value={formPag.observacao} onChange={e => setFormPag(f => ({ ...f, observacao: e.target.value }))} />
            </div>
          </div>
        </Modal>
      )}

      {/* Modal Histórico */}
      {modalHistorico && (
        <Modal title="Histórico de Pagamentos" onClose={() => setModalHistorico(null)}>
          {!historico.length ? (
            <div style={{ textAlign: 'center', padding: '24px', color: 'var(--text-muted)' }}>Nenhum pagamento registrado.</div>
          ) : (
            <div className="table-container">
              <table>
                <thead>
                  <tr><th>Data</th><th>Valor</th><th>Forma</th><th>Observação</th></tr>
                </thead>
                <tbody>
                  {historico.map(p => (
                    <tr key={p.id}>
                      <td>{fmtDate(p.dataPagamento)}</td>
                      <td className="font-mono text-success">{fmt(p.valor)}</td>
                      <td><span className="badge badge-quitada">{p.formaPagamento}</span></td>
                      <td>{p.observacao || '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Modal>
      )}
    </div>
  );
}
