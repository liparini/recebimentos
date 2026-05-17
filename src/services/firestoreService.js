// src/services/firestoreService.js
import {
  collection, doc, addDoc, updateDoc, deleteDoc,
  getDocs, getDoc, query, where, orderBy, Timestamp,
  onSnapshot, writeBatch
} from 'firebase/firestore';
import { db } from './firebase';
import { isAfter, startOfDay } from 'date-fns';

// ─── COLEÇÕES ────────────────────────────────────────────────────────────────
const DEVEDORES = 'devedores';
const DIVIDAS   = 'dividas';
const PAGAMENTOS = 'pagamentos';

// ─── HELPERS ─────────────────────────────────────────────────────────────────
const toTimestamp = (date) => date instanceof Date ? Timestamp.fromDate(date) : date;
const fromTimestamp = (ts) => ts?.toDate ? ts.toDate() : ts;

export function calcularStatus(divida) {
  const hoje = startOfDay(new Date());
  const vencimento = fromTimestamp(divida.dataVencimento);
  const pago = divida.valorPago || 0;
  if (pago >= divida.valorOriginal) return 'quitada';
  if (pago > 0) {
    if (vencimento && isAfter(hoje, startOfDay(vencimento))) return 'atrasada';
    return 'parcial';
  }
  if (vencimento && isAfter(hoje, startOfDay(vencimento))) return 'atrasada';
  return 'aberta';
}

// ─── DEVEDORES ────────────────────────────────────────────────────────────────
export async function adicionarDevedor(dados) {
  return addDoc(collection(db, DEVEDORES), {
    ...dados,
    criadoEm: Timestamp.now(),
    atualizadoEm: Timestamp.now()
  });
}

export async function atualizarDevedor(id, dados) {
  return updateDoc(doc(db, DEVEDORES, id), {
    ...dados,
    atualizadoEm: Timestamp.now()
  });
}

export async function excluirDevedor(id) {
  // Exclui todas as dívidas e pagamentos do devedor
  const batch = writeBatch(db);
  const dividasSnap = await getDocs(query(collection(db, DIVIDAS), where('devedorId', '==', id)));
  for (const d of dividasSnap.docs) {
    const pagSnap = await getDocs(query(collection(db, PAGAMENTOS), where('dividaId', '==', d.id)));
    pagSnap.docs.forEach(p => batch.delete(doc(db, PAGAMENTOS, p.id)));
    batch.delete(doc(db, DIVIDAS, d.id));
  }
  batch.delete(doc(db, DEVEDORES, id));
  return batch.commit();
}

export async function listarDevedores() {
  const snap = await getDocs(query(collection(db, DEVEDORES), orderBy('nome')));
  return snap.docs.map(d => ({ id: d.id, ...d.data() }));
}

export function escutarDevedores(callback) {
  return onSnapshot(
    query(collection(db, DEVEDORES), orderBy('nome')),
    (snap) => callback(snap.docs.map(d => ({ id: d.id, ...d.data() })))
  );
}

// ─── DÍVIDAS ──────────────────────────────────────────────────────────────────
export async function adicionarDivida(dados) {
  const divida = {
    ...dados,
    dataVencimento: toTimestamp(dados.dataVencimento),
    dataCriacao: Timestamp.now(),
    valorPago: 0,
    status: 'aberta',
    atualizadoEm: Timestamp.now()
  };
  return addDoc(collection(db, DIVIDAS), divida);
}

export async function atualizarDivida(id, dados) {
  return updateDoc(doc(db, DIVIDAS, id), {
    ...dados,
    atualizadoEm: Timestamp.now()
  });
}

export async function excluirDivida(id) {
  const batch = writeBatch(db);
  const pagSnap = await getDocs(query(collection(db, PAGAMENTOS), where('dividaId', '==', id)));
  pagSnap.docs.forEach(p => batch.delete(doc(db, PAGAMENTOS, p.id)));
  batch.delete(doc(db, DIVIDAS, id));
  return batch.commit();
}

export async function listarDividasPorDevedor(devedorId) {
  const snap = await getDocs(
    query(collection(db, DIVIDAS), where('devedorId', '==', devedorId), orderBy('dataCriacao', 'desc'))
  );
  return snap.docs.map(d => {
    const data = { id: d.id, ...d.data() };
    data.status = calcularStatus(data);
    return data;
  });
}

export async function listarTodasDividas() {
  const snap = await getDocs(query(collection(db, DIVIDAS), orderBy('dataCriacao', 'desc')));
  return snap.docs.map(d => {
    const data = { id: d.id, ...d.data() };
    data.status = calcularStatus(data);
    return data;
  });
}

export function escutarDividas(callback) {
  return onSnapshot(
    query(collection(db, DIVIDAS), orderBy('dataCriacao', 'desc')),
    (snap) => {
      const dividas = snap.docs.map(d => {
        const data = { id: d.id, ...d.data() };
        data.status = calcularStatus(data);
        return data;
      });
      callback(dividas);
    }
  );
}

// ─── PAGAMENTOS ───────────────────────────────────────────────────────────────
export async function registrarPagamento(dividaId, dados) {
  const dividaRef = doc(db, DIVIDAS, dividaId);
  const dividaSnap = await getDoc(dividaRef);
  if (!dividaSnap.exists()) throw new Error('Dívida não encontrada.');

  const divida = dividaSnap.data();
  const valorPagoAtual = divida.valorPago || 0;
  const novoValorPago = valorPagoAtual + dados.valor;
  const novoStatus = novoValorPago >= divida.valorOriginal ? 'quitada' :
                     novoValorPago > 0 ? 'parcial' : 'aberta';

  // Registra o pagamento
  await addDoc(collection(db, PAGAMENTOS), {
    dividaId,
    devedorId: divida.devedorId,
    valor: dados.valor,
    formaPagamento: dados.formaPagamento,
    observacao: dados.observacao || '',
    dataPagamento: toTimestamp(dados.dataPagamento || new Date()),
    criadoEm: Timestamp.now()
  });

  // Atualiza a dívida
  await updateDoc(dividaRef, {
    valorPago: novoValorPago,
    status: novoStatus,
    atualizadoEm: Timestamp.now()
  });

  return { novoValorPago, novoStatus };
}

export async function listarPagamentosPorDivida(dividaId) {
  const snap = await getDocs(
    query(collection(db, PAGAMENTOS), where('dividaId', '==', dividaId), orderBy('dataPagamento', 'desc'))
  );
  return snap.docs.map(d => ({ id: d.id, ...d.data() }));
}

export async function listarPagamentosPorPeriodo(inicio, fim) {
  const snap = await getDocs(
    query(
      collection(db, PAGAMENTOS),
      where('dataPagamento', '>=', toTimestamp(inicio)),
      where('dataPagamento', '<=', toTimestamp(fim)),
      orderBy('dataPagamento', 'desc')
    )
  );
  return snap.docs.map(d => ({ id: d.id, ...d.data() }));
}

// ─── DASHBOARD ────────────────────────────────────────────────────────────────
export async function gerarEstatisticasDashboard() {
  const [devedores, dividas] = await Promise.all([
    listarDevedores(),
    listarTodasDividas()
  ]);

  const hoje = startOfDay(new Date());
  const amanha = new Date(hoje); amanha.setDate(amanha.getDate() + 1);

  const totalAberto = dividas
    .filter(d => d.status !== 'quitada')
    .reduce((acc, d) => acc + (d.valorOriginal - (d.valorPago || 0)), 0);

  const totalRecebido = dividas.reduce((acc, d) => acc + (d.valorPago || 0), 0);

  const vencendoHoje = dividas.filter(d => {
    const venc = fromTimestamp(d.dataVencimento);
    return d.status !== 'quitada' && venc &&
      startOfDay(venc).getTime() === hoje.getTime();
  });

  const atrasadas = dividas.filter(d => d.status === 'atrasada');
  const quitadas  = dividas.filter(d => d.status === 'quitada');
  const pendentes = dividas.filter(d => d.status !== 'quitada');

  return {
    totalAberto,
    totalRecebido,
    totalDevedores: devedores.length,
    totalDividas: dividas.length,
    quitadas: quitadas.length,
    pendentes: pendentes.length,
    atrasadas: atrasadas.length,
    vencendoHoje: vencendoHoje.length,
    vencendoHojeItems: vencendoHoje,
    ataradasItems: atrasadas,
    devedores,
    dividas
  };
}
