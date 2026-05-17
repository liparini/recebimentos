// src/components/devedores/Devedores.js
import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { escutarDevedores, adicionarDevedor, atualizarDevedor, excluirDevedor } from '../../services/firestoreService';

const EMPTY = { nome: '', telefone: '', cpf: '', endereco: '', observacoes: '' };

function Modal({ title, onClose, onSave, loading, children }) {
  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal">
        <div className="modal-header">
          <h2 className="modal-title">{title}</h2>
          <button className="btn btn-secondary btn-icon" onClick={onClose}>
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
          </button>
        </div>
        <div className="modal-body">{children}</div>
        <div className="modal-footer">
          <button className="btn btn-secondary" onClick={onClose}>Cancelar</button>
          <button className="btn btn-primary" onClick={onSave} disabled={loading}>
            {loading ? <><span className="spinner" style={{ width: '14px', height: '14px' }} /> Salvando...</> : 'Salvar'}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function Devedores() {
  const [devedores, setDevedores] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [modal, setModal] = useState(null); // 'add' | 'edit' | 'delete'
  const [form, setForm] = useState(EMPTY);
  const [selected, setSelected] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const unsub = escutarDevedores(data => {
      setDevedores(data);
      setLoading(false);
    });
    return unsub;
  }, []);

  const filtered = devedores.filter(d =>
    d.nome?.toLowerCase().includes(search.toLowerCase()) ||
    d.telefone?.includes(search) ||
    d.cpf?.includes(search)
  );

  function openAdd() { setForm(EMPTY); setError(''); setModal('add'); }
  function openEdit(d) { setSelected(d); setForm({ nome: d.nome, telefone: d.telefone, cpf: d.cpf || '', endereco: d.endereco || '', observacoes: d.observacoes || '' }); setError(''); setModal('edit'); }
  function openDelete(d) { setSelected(d); setModal('delete'); }
  function closeModal() { setModal(null); setSelected(null); }

  async function handleSave() {
    if (!form.nome.trim() || !form.telefone.trim()) { setError('Nome e telefone são obrigatórios.'); return; }
    setSaving(true); setError('');
    try {
      if (modal === 'add') await adicionarDevedor(form);
      else await atualizarDevedor(selected.id, form);
      closeModal();
    } catch (e) { setError('Erro ao salvar: ' + e.message); }
    finally { setSaving(false); }
  }

  async function handleDelete() {
    setSaving(true);
    try { await excluirDevedor(selected.id); closeModal(); }
    catch (e) { setError('Erro ao excluir: ' + e.message); }
    finally { setSaving(false); }
  }

  const formField = (label, field, type = 'text', placeholder = '') => (
    <div className="form-group">
      <label className="form-label">{label}</label>
      <input type={type} className="form-control" placeholder={placeholder}
        value={form[field]} onChange={e => setForm(f => ({ ...f, [field]: e.target.value }))} />
    </div>
  );

  return (
    <div>
      <div className="topbar">
        <div>
          <div className="topbar-title">Devedores</div>
          <div className="topbar-subtitle">{devedores.length} cadastrado(s)</div>
        </div>
        <button className="btn btn-primary" onClick={openAdd}>
          <svg xmlns="http://www.w3.org/2000/svg" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
          Novo Devedor
        </button>
      </div>

      <div className="page-content animate-fade-in">
        {/* Search */}
        <div className="card mb-6" style={{ padding: '16px' }}>
          <input className="form-control" placeholder="🔍 Buscar por nome, telefone ou CPF..."
            value={search} onChange={e => setSearch(e.target.value)} />
        </div>

        {/* Table */}
        {loading ? (
          <div className="loading-overlay"><div className="spinner" /></div>
        ) : !filtered.length ? (
          <div className="empty-state">
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/></svg>
            <h3>{search ? 'Nenhum resultado encontrado' : 'Nenhum devedor cadastrado'}</h3>
            <p>{search ? 'Tente uma busca diferente' : 'Clique em "Novo Devedor" para adicionar o primeiro'}</p>
          </div>
        ) : (
          <div className="table-container">
            <table>
              <thead>
                <tr>
                  <th>Nome</th>
                  <th>Telefone</th>
                  <th>CPF</th>
                  <th>Endereço</th>
                  <th>Observações</th>
                  <th>Ações</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map(d => (
                  <tr key={d.id}>
                    <td className="td-primary">{d.nome}</td>
                    <td>{d.telefone}</td>
                    <td className="font-mono" style={{ fontSize: '13px' }}>{d.cpf || '—'}</td>
                    <td style={{ maxWidth: '200px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{d.endereco || '—'}</td>
                    <td style={{ maxWidth: '150px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{d.observacoes || '—'}</td>
                    <td>
                      <div className="flex gap-2">
                        <Link to={`/devedores/${d.id}`} className="btn btn-secondary btn-sm">
                          <svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
                          Ver
                        </Link>
                        <button className="btn btn-secondary btn-sm" onClick={() => openEdit(d)}>
                          <svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
                          Editar
                        </button>
                        <button className="btn btn-danger btn-sm" onClick={() => openDelete(d)}>
                          <svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/></svg>
                          Excluir
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add/Edit Modal */}
      {(modal === 'add' || modal === 'edit') && (
        <Modal title={modal === 'add' ? 'Novo Devedor' : 'Editar Devedor'} onClose={closeModal} onSave={handleSave} loading={saving}>
          {error && <div className="alert alert-danger"><svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>{error}</div>}
          <div className="form-grid">
            {formField('Nome *', 'nome', 'text', 'Nome completo')}
            {formField('Telefone *', 'telefone', 'tel', '(00) 00000-0000')}
          </div>
          <div className="form-grid">
            {formField('CPF', 'cpf', 'text', '000.000.000-00')}
            {formField('Endereço', 'endereco', 'text', 'Rua, número, bairro...')}
          </div>
          <div className="form-group">
            <label className="form-label">Observações</label>
            <textarea className="form-control" rows="3" placeholder="Informações adicionais..."
              value={form.observacoes} onChange={e => setForm(f => ({ ...f, observacoes: e.target.value }))} />
          </div>
        </Modal>
      )}

      {/* Delete Modal */}
      {modal === 'delete' && (
        <div className="modal-overlay" onClick={e => e.target === e.currentTarget && closeModal()}>
          <div className="modal" style={{ maxWidth: '440px' }}>
            <div className="modal-header">
              <h2 className="modal-title">Confirmar Exclusão</h2>
            </div>
            <div className="modal-body">
              <div className="alert alert-danger">
                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>
                Atenção: Todas as dívidas e pagamentos deste devedor também serão excluídos permanentemente.
              </div>
              <p style={{ color: 'var(--text-secondary)', fontSize: '15px' }}>
                Deseja excluir o devedor <strong style={{ color: 'var(--text-primary)' }}>{selected?.nome}</strong>?
              </p>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={closeModal}>Cancelar</button>
              <button className="btn btn-danger" onClick={handleDelete} disabled={saving}>
                {saving ? <><span className="spinner" style={{ width: '14px', height: '14px' }} />Excluindo...</> : 'Confirmar Exclusão'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
