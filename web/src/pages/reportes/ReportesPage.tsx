import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Download, FileText } from 'lucide-react';
import { api } from '@/lib/api';
import { fmt } from '@/lib/utils';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend,
} from 'recharts';
import type { Categoria, Ubicacion } from '@/types';

export default function ReportesPage() {
  const [tab, setTab] = useState<'equipos' | 'tickets'>('equipos');
  const [filtros, setFiltros] = useState({ categoriaId: '', ubicacionId: '', estado: '', desde: '', hasta: '' });

  const { data: kpiEq } = useQuery({
    queryKey: ['kpis', 'equipos'],
    queryFn: () => api.get('/kpis/equipos').then(r => r.data.data),
  });

  const { data: kpiMant } = useQuery({
    queryKey: ['kpis', 'mantenimiento'],
    queryFn: () => api.get('/kpis/mantenimiento').then(r => r.data.data),
  });

  const { data: categorias } = useQuery({
    queryKey: ['categorias'],
    queryFn: () => api.get<{ data: Categoria[] }>('/categorias').then(r => r.data.data),
  });

  const { data: ubicaciones } = useQuery({
    queryKey: ['ubicaciones'],
    queryFn: () => api.get<{ data: Ubicacion[] }>('/ubicaciones').then(r => r.data.data),
  });

  const descargar = (url: string, params: Record<string, string>) => {
    const qs = Object.entries(params).filter(([, v]) => v).map(([k, v]) => `${k}=${encodeURIComponent(v)}`).join('&');
    const token = localStorage.getItem('accessToken');
    const link = document.createElement('a');
    link.href = `${(api.defaults.baseURL ?? '')}${url}${qs ? '?' + qs : ''}`;
    link.setAttribute('download', '');
    const xhr = new XMLHttpRequest();
    xhr.open('GET', link.href);
    xhr.setRequestHeader('Authorization', `Bearer ${token}`);
    xhr.responseType = 'blob';
    xhr.onload = () => {
      const blob = new Blob([xhr.response]);
      const blobUrl = URL.createObjectURL(blob);
      link.href = blobUrl;
      link.click();
      URL.revokeObjectURL(blobUrl);
    };
    xhr.send();
  };

  const estadosDonut = kpiEq ? [
    { name: 'Activos', value: kpiEq.activos, color: '#1F9D57' },
    { name: 'En Reparación', value: kpiEq.enReparacion, color: '#D08114' },
    { name: 'Inactivos', value: kpiEq.inactivos, color: '#8A98A6' },
  ] : [];

  const prioridadColors: Record<string, string> = {
    CRITICA: '#D24B4B', ALTA: '#E08534', MEDIA: '#3F87C4', BAJA: '#7B8EA0',
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Reportes</h1>
        <p className="text-sm text-gray-500">Análisis y exportación de datos del sistema</p>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 border-b border-gray-200">
        {([['equipos', 'Inventario de Equipos'], ['tickets', 'Mesa de Ayuda']] as const).map(([k, l]) => (
          <button key={k} onClick={() => setTab(k)}
            className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${tab === k ? 'border-primary text-primary' : 'border-transparent text-gray-500 hover:text-gray-700'}`}>
            {l}
          </button>
        ))}
      </div>

      {tab === 'equipos' && (
        <div className="space-y-5">
          {/* Filtros + export */}
          <div className="card card-body">
            <div className="flex flex-wrap items-end gap-3">
              <div>
                <label htmlFor="rep-categoria" className="label text-xs">Categoría</label>
                <select id="rep-categoria" className="input w-40" value={filtros.categoriaId} onChange={e => setFiltros(f => ({ ...f, categoriaId: e.target.value }))}>
                  <option value="">Todas</option>
                  {(categorias ?? []).map(c => <option key={c.id} value={c.id}>{c.nombre}</option>)}
                </select>
              </div>
              <div>
                <label htmlFor="rep-ubicacion" className="label text-xs">Ubicación</label>
                <select id="rep-ubicacion" className="input w-40" value={filtros.ubicacionId} onChange={e => setFiltros(f => ({ ...f, ubicacionId: e.target.value }))}>
                  <option value="">Todas</option>
                  {(ubicaciones ?? []).map(u => <option key={u.id} value={u.id}>{u.nombre}</option>)}
                </select>
              </div>
              <div>
                <label htmlFor="rep-estado-eq" className="label text-xs">Estado</label>
                <select id="rep-estado-eq" className="input w-36" value={filtros.estado} onChange={e => setFiltros(f => ({ ...f, estado: e.target.value }))}>
                  <option value="">Todos</option>
                  <option value="ACTIVO">Activo</option>
                  <option value="INACTIVO">Inactivo</option>
                  <option value="EN_REPARACION">En Reparación</option>
                </select>
              </div>
              <div className="flex gap-2 ml-auto">
                <button
                  onClick={() => descargar('/reportes/equipos/excel', { categoriaId: filtros.categoriaId, ubicacionId: filtros.ubicacionId, estado: filtros.estado })}
                  className="btn-secondary btn-sm"
                >
                  <Download size={14} />Excel
                </button>
                <button
                  onClick={() => descargar('/reportes/equipos/pdf', { categoriaId: filtros.categoriaId, ubicacionId: filtros.ubicacionId, estado: filtros.estado })}
                  className="btn-secondary btn-sm"
                >
                  <FileText size={14} />PDF
                </button>
              </div>
            </div>
          </div>

          {/* KPIs resumen */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { label: 'Total Equipos', value: kpiEq?.total ?? '—', color: 'text-primary' },
              { label: 'Disponibilidad Operativa', value: kpiEq ? `${kpiEq.disponibilidadOperativa}%` : '—', color: 'text-green-600' },
              { label: 'Valor Inventario', value: fmt.currency(kpiEq?.valorInventario), color: 'text-blue-600' },
              { label: 'Garantías por Vencer', value: kpiEq?.garantiasPorVencer ?? '—', color: 'text-red-500' },
            ].map(item => (
              <div key={item.label} className="card p-5 text-center">
                <p className={`text-2xl font-bold ${item.color}`}>{item.value}</p>
                <p className="text-xs text-gray-500 mt-1">{item.label}</p>
              </div>
            ))}
          </div>

          {/* Gráficos */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="card card-body">
              <h3 className="font-semibold text-gray-800 mb-4">Distribución por Estado</h3>
              <ResponsiveContainer width="100%" height={220}>
                <PieChart>
                  <Pie data={estadosDonut} cx="50%" cy="50%" innerRadius={55} outerRadius={90} dataKey="value" label={({ name, value }) => `${name}: ${value}`} labelLine={false}>
                    {estadosDonut.map((e) => <Cell key={e.name} fill={e.color} />)}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="card card-body">
              <h3 className="font-semibold text-gray-800 mb-4">Equipos por Categoría</h3>
              <ResponsiveContainer width="100%" height={220}>
                <BarChart data={kpiEq?.porCategoria ?? []} margin={{ left: -20 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#F3F4F6" />
                  <XAxis dataKey="categoria" tick={{ fontSize: 10 }} />
                  <YAxis tick={{ fontSize: 10 }} />
                  <Tooltip />
                  <Bar dataKey="cantidad" fill="#1F4E79" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}

      {tab === 'tickets' && (
        <div className="space-y-5">
          {/* Filtros + export */}
          <div className="card card-body">
            <div className="flex flex-wrap items-end gap-3">
              <div>
                <label htmlFor="rep-desde" className="label text-xs">Desde</label>
                <input id="rep-desde" type="date" className="input w-36" value={filtros.desde} onChange={e => setFiltros(f => ({ ...f, desde: e.target.value }))} />
              </div>
              <div>
                <label htmlFor="rep-hasta" className="label text-xs">Hasta</label>
                <input id="rep-hasta" type="date" className="input w-36" value={filtros.hasta} onChange={e => setFiltros(f => ({ ...f, hasta: e.target.value }))} />
              </div>
              <div>
                <label htmlFor="rep-estado-tk" className="label text-xs">Estado</label>
                <select id="rep-estado-tk" className="input w-36" value={filtros.estado} onChange={e => setFiltros(f => ({ ...f, estado: e.target.value }))}>
                  <option value="">Todos</option>
                  {['ABIERTO', 'ASIGNADO', 'EN_PROCESO', 'EN_ESPERA', 'RESUELTO', 'CERRADO', 'RECHAZADO'].map(s => (
                    <option key={s} value={s}>{s.replace(/_/g, ' ')}</option>
                  ))}
                </select>
              </div>
              <button
                onClick={() => descargar('/reportes/tickets/excel', { desde: filtros.desde, hasta: filtros.hasta, estado: filtros.estado })}
                className="btn-secondary btn-sm ml-auto"
              >
                <Download size={14} />Exportar Excel
              </button>
            </div>
          </div>

          {/* KPIs mantenimiento */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { label: 'Tickets Abiertos', value: kpiMant?.abiertos ?? '—', color: 'text-blue-600' },
              { label: 'MTTR (horas)', value: kpiMant ? `${kpiMant.mttr}h` : '—', color: 'text-amber-600' },
              { label: 'Cumplimiento SLA', value: kpiMant ? `${kpiMant.cumplimientoSLA}%` : '—', color: Number(kpiMant?.cumplimientoSLA) >= 90 ? 'text-green-600' : 'text-red-500' },
              { label: 'Costo del Período', value: fmt.currency(kpiMant?.costoMes), color: 'text-primary' },
            ].map(item => (
              <div key={item.label} className="card p-5 text-center">
                <p className={`text-2xl font-bold ${item.color}`}>{item.value}</p>
                <p className="text-xs text-gray-500 mt-1">{item.label}</p>
              </div>
            ))}
          </div>

          {/* Gráficos tickets */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="card card-body">
              <h3 className="font-semibold text-gray-800 mb-4">Tickets por Prioridad</h3>
              <ResponsiveContainer width="100%" height={220}>
                <PieChart>
                  <Pie
                    data={(kpiMant?.porPrioridad ?? []).map((p: { prioridad: string; cantidad: number }) => ({ name: p.prioridad, value: p.cantidad }))}
                    cx="50%" cy="50%" outerRadius={85} dataKey="value" label
                  >
                    {(kpiMant?.porPrioridad ?? []).map((p: { prioridad: string }) => (
                      <Cell key={p.prioridad} fill={prioridadColors[p.prioridad as keyof typeof prioridadColors] ?? '#8A98A6'} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </div>

            {kpiMant?.tendencia && (
              <div className="card card-body">
                <h3 className="font-semibold text-gray-800 mb-4">Tendencia (6 meses)</h3>
                <ResponsiveContainer width="100%" height={220}>
                  <BarChart data={kpiMant.tendencia} margin={{ left: -20 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#F3F4F6" />
                    <XAxis dataKey="mes" tick={{ fontSize: 10 }} />
                    <YAxis tick={{ fontSize: 10 }} />
                    <Tooltip />
                    <Legend />
                    <Bar dataKey="abiertos" fill="#1F4E79" radius={[3, 3, 0, 0]} name="Abiertos" />
                    <Bar dataKey="cerrados" fill="#1F9D57" radius={[3, 3, 0, 0]} name="Cerrados" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
