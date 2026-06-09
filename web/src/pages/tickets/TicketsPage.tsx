import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Plus, Search, LayoutList, Columns } from 'lucide-react';
import { api } from '@/lib/api';
import { fmt, estadoTicketBadge, estadoTicketLabel, prioridadBadge, prioridadLabel } from '@/lib/utils';
import type { Ticket, EstadoTicket, Paginated } from '@/types';

const ESTADOS: EstadoTicket[] = ['ABIERTO', 'ASIGNADO', 'EN_PROCESO', 'EN_ESPERA', 'RESUELTO', 'CERRADO', 'RECHAZADO'];

function KanbanView({ tickets }: Readonly<{ tickets: Record<EstadoTicket, Ticket[]> }>) {
  const navigate = useNavigate();
  const cols: EstadoTicket[] = ['ABIERTO', 'ASIGNADO', 'EN_PROCESO', 'EN_ESPERA', 'RESUELTO'];
  return (
    <div className="flex gap-4 overflow-x-auto pb-4">
      {cols.map(estado => (
        <div key={estado} className="flex-shrink-0 w-64">
          <div className="flex items-center justify-between mb-3">
            <span className={`${estadoTicketBadge[estado]} text-xs`}>{estadoTicketLabel[estado]}</span>
            <span className="text-xs text-gray-400">{(tickets[estado] ?? []).length}</span>
          </div>
          <div className="space-y-2">
            {(tickets[estado] ?? []).map(t => (
              <button key={t.id} type="button" onClick={() => navigate(`/tickets/${t.id}`)}
                className="card p-3 cursor-pointer hover:shadow-md transition-shadow w-full text-left">
                <p className="font-mono text-xs text-primary font-semibold">{t.codigo}</p>
                <p className="text-sm font-medium text-gray-800 mt-1 line-clamp-2">{t.titulo}</p>
                <div className="flex items-center justify-between mt-2">
                  <span className={`${prioridadBadge[t.prioridad]} text-[10px]`}>{prioridadLabel[t.prioridad]}</span>
                  <span className="text-xs text-gray-400">{t.equipo.nombre}</span>
                </div>
                {t.fechaLimite && (
                  <p className={`text-[10px] mt-1 ${new Date(t.fechaLimite) < new Date() ? 'text-red-500 font-semibold' : 'text-gray-400'}`}>
                    Límite: {fmt.datetime(t.fechaLimite)}
                  </p>
                )}
              </button>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

export default function TicketsPage() {
  const navigate = useNavigate();
  const [q, setQ] = useState('');
  const [estado, setEstado] = useState('');
  const [prioridad, setPrioridad] = useState('');
  const [view, setView] = useState<'list' | 'kanban'>('list');
  const [page, setPage] = useState(1);

  const { data, isLoading } = useQuery({
    queryKey: ['tickets', { q, estado, prioridad, page }],
    queryFn: () => api.get<{ data: Paginated<Ticket> }>('/tickets', { params: { q, estado, prioridad, page, pageSize: 20 } }).then(r => r.data.data),
    enabled: view === 'list',
  });

  const { data: kanbanData } = useQuery({
    queryKey: ['tickets-kanban'],
    queryFn: () => api.get<{ data: Record<EstadoTicket, Ticket[]> }>('/tickets/kanban').then(r => r.data.data),
    enabled: view === 'kanban',
  });

  const kanbanContent = kanbanData
    ? <KanbanView tickets={kanbanData} />
    : <p className="text-gray-400">Cargando...</p>;

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Mesa de Ayuda</h1>
          <p className="text-sm text-gray-500">{data?.meta.total ?? 0} tickets</p>
        </div>
        <div className="flex gap-2">
          <div className="flex border border-gray-200 rounded-lg overflow-hidden">
            <button onClick={() => setView('list')} className={`px-3 py-1.5 text-sm ${view === 'list' ? 'bg-primary text-white' : 'bg-white text-gray-500'}`}><LayoutList size={15} /></button>
            <button onClick={() => setView('kanban')} className={`px-3 py-1.5 text-sm ${view === 'kanban' ? 'bg-primary text-white' : 'bg-white text-gray-500'}`}><Columns size={15} /></button>
          </div>
          <button onClick={() => navigate('/tickets/nuevo')} className="btn-primary"><Plus size={16} />Nuevo Ticket</button>
        </div>
      </div>

      {view === 'kanban' ? (
        kanbanContent
      ) : (
        <>
          <div className="flex gap-3">
            <div className="relative flex-1 max-w-sm">
              <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input type="text" placeholder="Buscar por título, código..." className="input pl-9" value={q} onChange={e => { setQ(e.target.value); setPage(1); }} />
            </div>
            <select className="input w-36" value={estado} onChange={e => { setEstado(e.target.value); setPage(1); }}>
              <option value="">Todos estados</option>
              {ESTADOS.map(e => <option key={e} value={e}>{estadoTicketLabel[e]}</option>)}
            </select>
            <select className="input w-32" value={prioridad} onChange={e => { setPrioridad(e.target.value); setPage(1); }}>
              <option value="">Todas</option>
              {['CRITICA', 'ALTA', 'MEDIA', 'BAJA'].map(p => <option key={p} value={p}>{prioridadLabel[p as keyof typeof prioridadLabel]}</option>)}
            </select>
          </div>

          <div className="table-wrapper">
            <table className="table">
              <thead>
                <tr>
                  <th>Código</th><th>Equipo</th><th>Tipo</th><th>Título</th>
                  <th>Prioridad</th><th>Estado</th><th>Técnico</th><th>Fecha Límite</th><th></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {isLoading && <tr><td colSpan={9} className="text-center py-12 text-gray-400">Cargando...</td></tr>}
                {!isLoading && data?.data.length === 0 && <tr><td colSpan={9} className="text-center py-12 text-gray-400">No hay tickets</td></tr>}
                {data?.data.map(t => (
                  <tr key={t.id}>
                    <td className="font-mono text-xs font-semibold text-primary">{t.codigo}</td>
                    <td className="text-gray-500 text-xs">{t.equipo.nombre}</td>
                    <td className="text-gray-500 text-xs">{t.tipo.replace('_', ' ')}</td>
                    <td className="font-medium max-w-xs truncate">{t.titulo}</td>
                    <td><span className={prioridadBadge[t.prioridad]}>{prioridadLabel[t.prioridad]}</span></td>
                    <td><span className={estadoTicketBadge[t.estado]}>{estadoTicketLabel[t.estado]}</span></td>
                    <td className="text-gray-500 text-xs">{t.tecnico ? `${t.tecnico.nombres} ${t.tecnico.apellidos}` : '—'}</td>
                    <td className={`text-xs ${t.fechaLimite && new Date(t.fechaLimite) < new Date() ? 'text-red-600 font-semibold' : 'text-gray-500'}`}>
                      {fmt.datetime(t.fechaLimite)}
                    </td>
                    <td><button onClick={() => navigate(`/tickets/${t.id}`)} className="text-primary text-xs hover:underline">Ver</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {data && data.meta.totalPages > 1 && (
            <div className="flex items-center justify-between text-sm text-gray-500">
              <span>Página {page} de {data.meta.totalPages}</span>
              <div className="flex gap-2">
                <button disabled={page === 1} onClick={() => setPage(p => p - 1)} className="btn-secondary btn-sm disabled:opacity-40">Anterior</button>
                <button disabled={page >= data.meta.totalPages} onClick={() => setPage(p => p + 1)} className="btn-secondary btn-sm disabled:opacity-40">Siguiente</button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
