// Dinheiro é guardado em centavos (número inteiro) para não ter erro de arredondamento.
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

export function brl(centavos) {
  const v = (centavos || 0) / 100;
  return (v < 0 ? '− ' : '') + 'R$ ' + Math.abs(v).toLocaleString('pt-BR', {minimumFractionDigits: 2, maximumFractionDigits: 2});
}

// "3.200,50" -> 320050 | "6.19" -> 619 | "120" -> 12000
export function lerDinheiro(texto) {
  let t = String(texto ?? '').replace(/R\$|\s/g, '');
  if (!t) return 0;
  if (t.includes(',')) t = t.replace(/\./g, '').replace(',', '.');
  else if (!/^\d+\.\d{1,2}$/.test(t)) t = t.replace(/\./g, '');
  const n = parseFloat(t);
  return Number.isFinite(n) && n >= 0 ? Math.round(n * 100) : 0;
}

export function lerNumero(texto) {
  const n = parseFloat(String(texto ?? '').replace(',', '.'));
  return Number.isFinite(n) && n >= 0 ? n : 0;
}

export const centavosParaCampo = c => c ? (c / 100).toFixed(2).replace('.', ',') : '';
export const numeroParaCampo = n => n ? String(n).replace('.', ',') : '';

const MESES = ['janeiro','fevereiro','março','abril','maio','junho','julho','agosto','setembro','outubro','novembro','dezembro'];
export const nomeMes = chave => { const [a, m] = chave.split('-'); return MESES[+m - 1] + ' ' + a; };
export const nomeMesCurto = chave => MESES[+chave.split('-')[1] - 1];
export const hoje = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
export const mesDe = data => data.slice(0, 7);
const MESES_CURTOS = ['jan','fev','mar','abr','mai','jun','jul','ago','set','out','nov','dez'];
export const diaMes = data => ({dia: data.slice(8, 10), mes: MESES_CURTOS[+data.slice(5, 7) - 1]});
export const dataBR = data => data.slice(8, 10) + '/' + data.slice(5, 7) + '/' + data.slice(0, 4);
export function mudarMes(chave, delta) {
  const [a, m] = chave.split('-').map(Number);
  const d = new Date(a, m - 1 + delta, 1);
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0');
}
