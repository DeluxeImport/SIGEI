import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { Monitor, Ticket, Wrench, AlertTriangle, CheckCircle, Clock, TrendingUp } from 'lucide-react';
import { fmt } from '@/lib/utils';
import {
  PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, LineChart, Line, Legend,
} from 'recharts';

const COLORS = ['#1F4E79', '#0F8B7E', '#1F9D57', '#D08114', '#D24B4B'];

function StatCard({ icon: Icon, label, value, sub, color = 'blue' }: Readonly<{
  icon: React.ElementType; label: string; value: string | number; sub?: string; color?: string;
}>) {
  const colorMap: Record<string, string> = {
    blue: 'bg-blue-50 text-blue-600', green: 'bg-green-50 text-green-600',
    amber: 'bg-amber-50 text-amber-600', red: 'bg-red-50 text-red-600',
    teal: 'bg-teal-50 text-teal-600', gray: 'bg-gray-100 text-gray-600',
  };
  return (
    <div className="stat-card">
      <div className={`stat-icon ${colorMap[color] || colorMap.blue}`}><Icon size={20} /></div>
      <div>
        <p className="stat-value text-gray-800">{value}</p>
        <p className="stat-label">{label}</p>
        {sub && <p className="text-xs text-gray-400 mt-0.5">{sub}</p>}
      </div>
    </div>
  );
}

export default function DashboardPage() {
  const { data: kpiEq } = useQuery({
    queryKey: ['kpis', 'equipos'],
    queryFn: () => api.get('/kpis/equipos').then(r => r.data.data),
  });

  const { data: kpiMant } = useQuery({
    queryKey: ['kpis', 'mantenimiento'],
    queryFn: () => api.get('/kpis/mantenimiento').then(r => r.data.data),
  });

  const estadosEquipo = kpiEq ? [
    { name: 'Activos', value: kpiEq.activos, color: '#1F9D57' },
    { name: 'En Reparación', value: kpiEq.enReparacion, color: '#D08114' },
    { name: 'Inactivos', value: kpiEq.inactivos, color: '#8A98A6' },
  ] : [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
        <p className="text-sm text-gray-500">Resumen general del sistema</p>
      </div>

      {/* KPIs Equipos */}
      <section>
        <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wide mb-3">Inventario de Equipos</h2>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard icon={Monitor} label="Total Equipos" value={kpiEq?.total ?? '—'} color="blue" />
          <StatCard icon={CheckCircle} label="Activos" value={kpiEq?.activos ?? '—'} sub={`${kpiEq?.disponibilidadOperativa ?? 0}% disponibilidad`} color="green" />
          <StatCard icon={Wrench} label="En Reparación" value={kpiEq?.enReparacion ?? '—'} color="amber" />
          <StatCard icon={AlertTriangle} label="Garantías por Vencer" value={kpiEq?.garantiasPorVencer ?? '—'} sub="próximos 90 días" color="red" />
        </div>
      </section>

      {/* KPIs Mantenimiento */}
      <section>
        <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wide mb-3">Mesa de Ayuda</h2>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard icon={Ticket} label="Tickets Abiertos" value={kpiMant?.abiertos ?? '—'} color="blue" />
          <StatCard icon={Clock} label="En Proceso" value={kpiMant?.enProceso ?? '—'} color="amber" />
          <StatCard icon={CheckCircle} label="Resueltos (mes)" value={kpiMant?.resueltosMes ?? '—'} color="green" />
          <StatCard icon={TrendingUp} label="Cumplimiento SLA" value={kpiMant ? `${kpiMant.cumplimientoSLA}%` : '—'} color={Number(kpiMant?.cumplimientoSLA) >= 90 ? 'green' : 'red'} />
        </div>
      </section>

      {/* Gráficos */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Donut estados equipo */}
        <div className="card card-body">
          <h3 className="font-semibold text-gray-800 mb-4">Estado de Equipos</h3>
          <ResponsiveContainer width="100%" height={200}>
            <PieChart>
              <Pie data={estadosEquipo} cx="50%" cy="50%" innerRadius={50} outerRadius={80} dataKey="value" label={({ name, value }) => `${name}: ${value}`} labelLine={false}>
                {estadosEquipo.map((e) => <Cell key={e.name} fill={e.color} />)}
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
        </div>

        {/* Por categoría */}
        <div className="card card-body">
          <h3 className="font-semibold text-gray-800 mb-4">Equipos por Categoría</h3>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={kpiEq?.porCategoria ?? []} margin={{ top: 0, right: 0, bottom: 0, left: -20 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#F3F4F6" />
              <XAxis dataKey="categoria" tick={{ fontSize: 10 }} />
              <YAxis tick={{ fontSize: 10 }} />
              <Tooltip />
              <Bar dataKey="cantidad" fill="#1F4E79" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Por prioridad */}
        <div className="card card-body">
          <h3 className="font-semibold text-gray-800 mb-4">Tickets por Prioridad</h3>
          <ResponsiveContainer width="100%" height={200}>
            <PieChart>
              <Pie data={kpiMant?.porPrioridad?.map((p: { prioridad: string; cantidad: number }) => ({ name: p.prioridad, value: p.cantidad })) ?? []} cx="50%" cy="50%" outerRadius={80} dataKey="value" label>
                {(kpiMant?.porPrioridad ?? []).map((p: { prioridad: string }, i: number) => <Cell key={p.prioridad} fill={COLORS[i % COLORS.length]} />)}
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Tendencia 6 meses */}
      {kpiMant?.tendencia && (
        <div className="card card-body">
          <h3 className="font-semibold text-gray-800 mb-4">Tendencia de Tickets (6 meses)</h3>
          <ResponsiveContainer width="100%" height={220}>
            <LineChart data={kpiMant.tendencia}>
              <CartesianGrid strokeDasharray="3 3" stroke="#F3F4F6" />
              <XAxis dataKey="mes" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} />
              <Tooltip />
              <Legend />
              <Line type="monotone" dataKey="abiertos" stroke="#1F4E79" strokeWidth={2} name="Abiertos" />
              <Line type="monotone" dataKey="cerrados" stroke="#1F9D57" strokeWidth={2} name="Cerrados" />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* Info adicional */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="card p-4 text-center">
          <p className="text-2xl font-bold text-primary">{fmt.currency(kpiEq?.valorInventario)}</p>
          <p className="text-xs text-gray-500 mt-1">Valor del Inventario</p>
        </div>
        <div className="card p-4 text-center">
          <p className="text-2xl font-bold text-amber-600">{kpiMant?.mttr ?? '—'}h</p>
          <p className="text-xs text-gray-500 mt-1">MTTR Promedio</p>
        </div>
        <div className="card p-4 text-center">
          <p className="text-2xl font-bold text-red-600">{kpiMant?.ticketsFueraSlaMes ?? '—'}</p>
          <p className="text-xs text-gray-500 mt-1">Fuera de SLA (mes)</p>
        </div>
        <div className="card p-4 text-center">
          <p className="text-2xl font-bold text-teal-600">{kpiMant?.preventivosPendientes ?? '—'}</p>
          <p className="text-xs text-gray-500 mt-1">Preventivos (7 días)</p>
        </div>
      </div>
    </div>
  );
}
