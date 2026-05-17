// src/components/relatorios/Relatorios.js
import React, { useState } from 'react';
import { listarTodasDividas, listarDevedores, listarPagamentosPorPeriodo } from '../../services/firestoreService';
import { format, startOfMonth, endOfMonth } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import * as XLSX from 'xlsx';

const fmt = v => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(v || 0);
const fmtDate = ts => { try { const d = ts?.toDate ? ts.toDate() : new Date(ts); return format(d, 'dd/MM/yyyy'); } catch { return '—'; } };

export default function Relatorios() {
  const [dataInicio, setDataInicio] = useState(format(startOfMonth(new Date()), 'yyyy-MM-dd'));
  const [dataFim, setDataFim] = useState(format(endOfMonth(new Date()), 'yyyy-MM-dd'));
  const [relatorio, setRelatorio] = useState(null);
  const [loading, setLoading] = useState(false);

  async function gerarRelatorio() {
    setLoading(true);
    try {
      const inicio = new Date(dataInicio + 'T00:00:00');
      const fim    = new Date(dataFim + 'T23:59:59');

      const [dividas, devedores, pagamentos] = await Promise.all([
        listarTodasDividas(),
        listarDevedores(),
        listarPagamentosPorPeriodo(inicio, fim)
      ]);

      const totalRecebido = pagamentos.reduce((a, p) => a + (p.valor || 0), 0);
      const totalAberto = dividas.filter(d => d.status !== 'quitada').reduce((a, d) => a + (d.valorOriginal - (d.valorPago || 0)), 0);
      const quitadas = dividas.filter(d => d.status === 'quitada');
      const pendentes = dividas.filter(d => d.status !== 'quitada');
      const atrasadas = dividas.filter(d => d.status === 'atrasada');
      const parciais  = dividas.filter(d => d.status === 'parcial');

      // Inadimplentes: devedores com dívidas atrasadas
      const inadimplentesIds = new Set(atrasadas.map(d => d.devedorId));
      const inadimplentes = devedores.filter(d => inadimplentesIds.has(d.id));

      setRelatorio({ totalRecebido, totalAberto, quitadas, pendentes, atrasadas, parciais, inadimplentes, devedores, dividas, pagamentos, inicio, fim });
    } catch (e) { alert('Erro ao gerar relatório: ' + e.message); }
    finally { setLoading(false); }
  }

  function exportarPDF() {
    if (!relatorio) return;
    const doc = new jsPDF('p', 'mm', 'a4');
    const r = relatorio;
    const periodo = `${format(r.inicio, 'dd/MM/yyyy')} a ${format(r.fim, 'dd/MM/yyyy')}`;

    // Header
    doc.setFillColor(10, 14, 26);
    doc.rect(0, 0, 210, 45, 'F');
    doc.setTextColor(232, 237, 245);
    doc.setFontSize(20); doc.setFont('helvetica', 'bold');
    doc.text('CobranControl', 20, 20);
    doc.setFontSize(11); doc.setFont('helvetica', 'normal');
    doc.text('Relatório de Cobranças — ' + periodo, 20, 30);
    doc.setFontSize(9); doc.setTextColor(143, 163, 191);
    doc.text(`Gerado em: ${format(new Date(), 'dd/MM/yyyy HH:mm')}`, 20, 38);

    let y = 55;
    doc.setTextColor(10, 14, 26);

    // Resumo
    doc.setFontSize(13); doc.setFont('helvetica', 'bold');
    doc.text('Resumo Financeiro', 20, y); y += 8;

    autoTable(doc, {
      startY: y,
      head: [['Indicador', 'Valor']],
      body: [
        ['Total Recebido no Período', fmt(r.totalRecebido)],
        ['Total em Aberto', fmt(r.totalAberto)],
        ['Cobranças Quitadas', r.quitadas.length.toString()],
        ['Cobranças Pendentes', r.pendentes.length.toString()],
        ['Cobranças Atrasadas', r.atrasadas.length.toString()],
        ['Cobranças Parciais', r.parciais.length.toString()],
        ['Total de Devedores', r.devedores.length.toString()],
        ['Inadimplentes', r.inadimplentes.length.toString()],
      ],
      theme: 'striped',
      headStyles: { fillColor: [59, 130, 246], textColor: 255 },
      styles: { fontSize: 10 },
    });

    y = doc.lastAutoTable.finalY + 12;

    // Pagamentos do período
    if (r.pagamentos.length) {
      doc.setFontSize(13); doc.setFont('helvetica', 'bold');
      doc.text('Pagamentos Recebidos no Período', 20, y); y += 6;
      autoTable(doc, {
        startY: y,
        head: [['Data', 'Devedor', 'Valor', 'Forma', 'Observação']],
        body: r.pagamentos.map(p => [
          fmtDate(p.dataPagamento),
          p.nomeDevedor || '—',
          fmt(p.valor),
          p.formaPagamento,
          p.observacao || '—'
        ]),
        theme: 'striped',
        headStyles: { fillColor: [16, 185, 129], textColor: 255 },
        styles: { fontSize: 9 },
      });
      y = doc.lastAutoTable.finalY + 12;
    }

    // Inadimplentes
    if (r.inadimplentes.length) {
      if (y > 230) { doc.addPage(); y = 20; }
      doc.setFontSize(13); doc.setFont('helvetica', 'bold');
      doc.text('Inadimplentes (Cobranças Atrasadas)', 20, y); y += 6;
      autoTable(doc, {
        startY: y,
        head: [['Devedor', 'Telefone', 'Dívida', 'Valor em Aberto', 'Vencimento']],
        body: r.atrasadas.map(d => [
          d.nomeDevedor || '—',
          r.devedores.find(dev => dev.id === d.devedorId)?.telefone || '—',
          d.descricao,
          fmt(d.valorOriginal - (d.valorPago || 0)),
          fmtDate(d.dataVencimento)
        ]),
        theme: 'striped',
        headStyles: { fillColor: [239, 68, 68], textColor: 255 },
        styles: { fontSize: 9 },
      });
    }

    doc.save(`relatorio-cobranças-${format(new Date(), 'yyyy-MM-dd')}.pdf`);
  }

  function exportarExcel() {
    if (!relatorio) return;
    const r = relatorio;
    const wb = XLSX.utils.book_new();

    // Resumo
    const resumo = XLSX.utils.aoa_to_sheet([
      ['CobranControl — Relatório de Cobranças'],
      ['Período:', `${format(r.inicio, 'dd/MM/yyyy')} a ${format(r.fim, 'dd/MM/yyyy')}`],
      [],
      ['Indicador', 'Valor'],
      ['Total Recebido no Período', r.totalRecebido],
      ['Total em Aberto', r.totalAberto],
      ['Cobranças Quitadas', r.quitadas.length],
      ['Cobranças Pendentes', r.pendentes.length],
      ['Cobranças Atrasadas', r.atrasadas.length],
      ['Total de Devedores', r.devedores.length],
      ['Inadimplentes', r.inadimplentes.length],
    ]);
    XLSX.utils.book_append_sheet(wb, resumo, 'Resumo');

    // Pagamentos
    const pagSheet = XLSX.utils.json_to_sheet(r.pagamentos.map(p => ({
      Data: fmtDate(p.dataPagamento),
      Devedor: p.nomeDevedor || '—',
      Valor: p.valor,
      Forma: p.formaPagamento,
      Observação: p.observacao || ''
    })));
    XLSX.utils.book_append_sheet(wb, pagSheet, 'Pagamentos');

    // Dívidas
    const divSheet = XLSX.utils.json_to_sheet(r.dividas.map(d => ({
      Devedor: d.nomeDevedor || '—',
      Descrição: d.descricao,
      'Valor Original': d.valorOriginal,
      'Valor Pago': d.valorPago || 0,
      'Saldo Devedor': d.valorOriginal - (d.valorPago || 0),
      Vencimento: fmtDate(d.dataVencimento),
      Status: d.status
    })));
    XLSX.utils.book_append_sheet(wb, divSheet, 'Dívidas');

    // Inadimplentes
    const inadSheet = XLSX.utils.json_to_sheet(r.inadimplentes.map(dev => {
      const divs = r.atrasadas.filter(d => d.devedorId === dev.id);
      return {
        Nome: dev.nome,
        Telefone: dev.telefone,
        CPF: dev.cpf || '',
        'Qtd Dívidas Atrasadas': divs.length,
        'Total em Aberto': divs.reduce((a, d) => a + (d.valorOriginal - (d.valorPago || 0)), 0)
      };
    }));
    XLSX.utils.book_append_sheet(wb, inadSheet, 'Inadimplentes');

    XLSX.writeFile(wb, `relatorio-cobranças-${format(new Date(), 'yyyy-MM-dd')}.xlsx`);
  }

  return (
    <div>
      <div className="topbar">
        <div>
          <div className="topbar-title">Relatórios</div>
          <div className="topbar-subtitle">Análise financeira por período</div>
        </div>
        {relatorio && (
          <div className="flex gap-2">
            <button className="btn btn-danger" onClick={exportarPDF}>
              <svg xmlns="http://www.w3.org/2000/svg" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
              Exportar PDF
            </button>
            <button className="btn btn-success" onClick={exportarExcel}>
              <svg xmlns="http://www.w3.org/2000/svg" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M3 15h18M9 3v18"/></svg>
              Exportar Excel
            </button>
          </div>
        )}
      </div>

      <div className="page-content animate-fade-in">
        {/* Filtro de período */}
        <div className="card mb-6">
          <div className="card-title mb-4">Selecione o Período</div>
          <div className="form-grid" style={{ alignItems: 'flex-end' }}>
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label">Data Início</label>
              <input type="date" className="form-control" value={dataInicio} onChange={e => setDataInicio(e.target.value)} />
            </div>
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label">Data Fim</label>
              <input type="date" className="form-control" value={dataFim} onChange={e => setDataFim(e.target.value)} />
            </div>
          </div>
          <div style={{ marginTop: '16px' }}>
            <button className="btn btn-primary" onClick={gerarRelatorio} disabled={loading}>
              {loading ? <><span className="spinner" style={{ width: '14px', height: '14px' }} />Gerando...</> : (
                <><svg xmlns="http://www.w3.org/2000/svg" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></svg>Gerar Relatório</>
              )}
            </button>
          </div>
        </div>

        {!relatorio && !loading && (
          <div className="empty-state">
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></svg>
            <h3>Nenhum relatório gerado</h3>
            <p>Selecione o período e clique em "Gerar Relatório"</p>
          </div>
        )}

        {relatorio && (
          <div className="animate-fade-in">
            <div className="alert alert-info mb-6">
              <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
              Relatório de <strong>{format(relatorio.inicio, 'dd/MM/yyyy')}</strong> a <strong>{format(relatorio.fim, 'dd/MM/yyyy')}</strong>
            </div>

            {/* KPIs */}
            <div className="grid-4 mb-6">
              {[
                { label: 'Recebido no Período', value: fmt(relatorio.totalRecebido), color: 'var(--success)' },
                { label: 'Total em Aberto', value: fmt(relatorio.totalAberto), color: 'var(--danger)' },
                { label: 'Inadimplentes', value: relatorio.inadimplentes.length, color: 'var(--warning)' },
                { label: 'Cobranças Quitadas', value: relatorio.quitadas.length, color: 'var(--info)' },
              ].map(k => (
                <div key={k.label} className="card" style={{ textAlign: 'center', padding: '20px' }}>
                  <div className="font-mono" style={{ fontSize: '22px', fontWeight: '700', color: k.color, marginBottom: '4px' }}>{k.value}</div>
                  <div className="text-sm text-muted">{k.label}</div>
                </div>
              ))}
            </div>

            {/* Pagamentos do período */}
            <div className="card mb-6">
              <div className="card-title mb-4">Pagamentos Recebidos no Período ({relatorio.pagamentos.length})</div>
              {!relatorio.pagamentos.length ? (
                <div style={{ textAlign: 'center', padding: '20px', color: 'var(--text-muted)', fontSize: '14px' }}>Nenhum pagamento no período selecionado.</div>
              ) : (
                <div className="table-container">
                  <table>
                    <thead><tr><th>Data</th><th>Devedor</th><th>Valor</th><th>Forma</th><th>Observação</th></tr></thead>
                    <tbody>
                      {relatorio.pagamentos.map(p => (
                        <tr key={p.id}>
                          <td style={{ whiteSpace: 'nowrap' }}>{fmtDate(p.dataPagamento)}</td>
                          <td className="td-primary">{p.nomeDevedor || '—'}</td>
                          <td className="font-mono text-success">{fmt(p.valor)}</td>
                          <td>{p.formaPagamento}</td>
                          <td className="text-muted text-sm">{p.observacao || '—'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* Inadimplentes */}
            <div className="card">
              <div className="card-title mb-4" style={{ color: 'var(--danger)' }}>
                Inadimplentes — Cobranças Atrasadas ({relatorio.atrasadas.length})
              </div>
              {!relatorio.atrasadas.length ? (
                <div style={{ textAlign: 'center', padding: '20px', color: 'var(--text-muted)', fontSize: '14px' }}>✅ Nenhuma cobrança atrasada!</div>
              ) : (
                <div className="table-container">
                  <table>
                    <thead><tr><th>Devedor</th><th>Telefone</th><th>Dívida</th><th>Valor em Aberto</th><th>Vencimento</th></tr></thead>
                    <tbody>
                      {relatorio.atrasadas.map(d => (
                        <tr key={d.id}>
                          <td className="td-primary">{d.nomeDevedor || '—'}</td>
                          <td>{relatorio.devedores.find(dev => dev.id === d.devedorId)?.telefone || '—'}</td>
                          <td>{d.descricao}</td>
                          <td className="font-mono" style={{ color: 'var(--danger)', fontWeight: '600' }}>{fmt(d.valorOriginal - (d.valorPago || 0))}</td>
                          <td style={{ color: 'var(--danger)' }}>{fmtDate(d.dataVencimento)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
