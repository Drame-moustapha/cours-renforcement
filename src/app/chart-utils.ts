import { Chart, ChartConfiguration, ScriptableContext } from 'chart.js';

export const C = { g: '#2e9e6b', o: '#e8a317', r: '#d64545', p: '#0f5c43', m: '#c9d8cf', b: '#3b82c4', y: '#e8b13d' };
export const PAL = [C.p, C.g, C.b, C.y, C.o, C.r, '#7c6bc4', '#8aa39a'];
export const kf = (n: number) => n >= 1000 ? Math.round(n / 1000) + 'k' : String(n);
export const GRID = { color: '#8aa39a22' };
export const grad = (c: string) => (ctx: ScriptableContext<'bar'>) => {
  const a = ctx.chart.chartArea; if (!a) return c;
  const g = ctx.chart.ctx.createLinearGradient(0, a.top, 0, a.bottom); g.addColorStop(0, c); g.addColorStop(1, c + '66'); return g;
};
/** Texte centré dans un graphique en anneau. */
export const center = (get: () => string, dy = 0) => ({
  id: 'center',
  afterDraw(ch: Chart) {
    const a = ch.chartArea, x = ch.ctx; x.save(); x.font = "700 26px 'Bricolage Grotesque', sans-serif"; x.fillStyle = getComputedStyle(document.body).color;
    x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(get(), (a.left + a.right) / 2, (a.top + a.bottom) / 2 + dy); x.restore();
  },
});
const cast = (c: unknown) => c as ChartConfiguration;

export function monthlyBar(labels: string[], paid: number[], due: number[], fmt: (n: number) => string): ChartConfiguration {
  return cast({ type: 'bar', data: { labels, datasets: [
    { label: 'Attendu', data: due, backgroundColor: C.m, borderRadius: 8, borderSkipped: false },
    { label: 'Encaissé', data: paid, backgroundColor: grad(C.p), borderRadius: 8, borderSkipped: false }] },
    options: { responsive: true, maintainAspectRatio: false, interaction: { mode: 'index', intersect: false },
      plugins: { tooltip: { callbacks: { label: (c: { dataset: { label?: string }; parsed: { y: number | null } }) => ` ${c.dataset.label}: ${fmt(c.parsed.y ?? 0)}` } } },
      scales: { y: { ticks: { callback: (v: string | number) => kf(Number(v)) }, grid: GRID, border: { display: false } }, x: { grid: { display: false } } } } });
}
/** counts[mois] = [payés, partiels, impayés] */
export function statusStack(labels: string[], counts: number[][]): ChartConfiguration {
  const ds = (l: string, j: number, col: string) => ({ label: l, data: counts.map(a => a[j]), backgroundColor: col, borderRadius: 4 });
  return cast({ type: 'bar', data: { labels, datasets: [ds('Payés', 0, C.g), ds('Partiels', 1, C.o), ds('Impayés', 2, C.r)] },
    options: { responsive: true, maintainAspectRatio: false, scales: { x: { stacked: true, grid: { display: false } }, y: { stacked: true, grid: GRID, border: { display: false } } } } });
}
export function donut(labels: string[], data: number[], colors: string[], total?: () => string): ChartConfiguration {
  return cast({ type: 'doughnut', data: { labels, datasets: [{ data, backgroundColor: colors, borderWidth: 2, borderColor: '#ffffff', hoverOffset: 8 }] },
    options: { responsive: true, maintainAspectRatio: false, cutout: '64%', plugins: { legend: { position: 'right' } } }, plugins: total ? [center(total)] : [] });
}
