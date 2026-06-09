import { useState, Fragment } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ShieldAlert } from 'lucide-react';
import { api } from '@/lib/api';
import { fmt } from '@/lib/utils';
import type { User, Paginated } from '@/types';

interface AuditLog {
  id: string;
  accion: string;
  entidad: string;
  entidadId?: string;
  datosAntes?: Record<string, unknown>;
  datosDespues?: Record<string, unknown>;
  ip?: string;
  userAgent?: string;
  createdAt: string;
  usuario?: { id: string; nombres: string; apellidos: string; email: string };
}

export default function AuditoriaPage() {
  const [filtros, setFiltros] = useState({ usuarioId: '', entidad: '', desde: '', hasta: '' });
  const [page, setPage] = useState(1);
  const [expanded, setExpanded] = useState<string | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ['auditoria', { ...filtros, page }],
    queryFn: () => api.get<{ data: Paginated<AuditLog> }>('/auditoria', {
      params: { ...filtros, page, pageSize: 30, usuarioId: filtros.usuarioId || undefined, entidad: filtros.entidad || undefined },
    }).then(r => r.data.data),
  });

  const { data: usuarios } = useQuery({
    queryKey: ['usuarios-select'],
    queryFn: () => api.get<{ data: Paginated<User> }>('/usuarios', { params: { pageSize: 200 } }).then(r => r.data.data.data),
  });

  const setF = (k: string, v: string) => { setFiltros(f => ({ ...f, [k]: v })); setPage(1); };

  const ENTIDADES = ['Equipo', 'Ticket', 'Usuario', 'Rol', 'Categoria', 'Ubicacion', 'Proveedor', 'MantenimientoProgramado'];

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 bg-primary/10 rounded-xl flex items-center justify-center">
          <ShieldAlert size={20} className="text-primary" />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Auditoría</h1>
          <p className="text-sm text-gray-500">Registro inmutable de acciones en el sistema</p>
        </div>
      </div>

      {/* Filtros */}
      <div className="card card-body">
        <div className="flex flex-wrap gap-3">
          <div>
            <label htmlFor="aud-usuario" className="label text-xs">Usuario</label>
            <select id="aud-usuario" className="input w-44" value={filtros.usuarioId} onChange={e => setF('usuarioId', e.target.value)}>
              <option value="">Todos</option>
              {(usuarios ?? []).map(u => <option key={u.id} value={u.id}>{u.nombres} {u.apellidos}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="aud-entidad" className="label text-xs">Entidad</label>
            <select id="aud-entidad" className="input w-40" value={filtros.entidad} onChange={e => setF('entidad', e.target.value)}>
              <option value="">Todas</option>
              {ENTIDADES.map(e => <option key={e} value={e}>{e}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="aud-desde" className="label text-xs">Desde</label>
            <input id="aud-desde" type="date" className="input w-36" value={filtros.desde} onChange={e => setF('desde', e.target.value)} />
          </div>
          <div>
            <label htmlFor="aud-hasta" className="label text-xs">Hasta</label>
            <input id="aud-hasta" type="date" className="input w-36" value={filtros.hasta} onChange={e => setF('hasta', e.target.value)} />
          </div>
          <div className="flex items-end">
            <button onClick={() => { setFiltros({ usuarioId: '', entidad: '', desde: '', hasta: '' }); setPage(1); }} className="btn-ghost btn-sm">Limpiar</button>
          </div>
        </div>
      </div>

      <div className="text-xs text-gray-400">{data?.meta.total ?? 0} registros encontrados</div>

      <div className="table-wrapper">
        <table className="table">
          <thead>
            <tr><th>Fecha</th><th>Usuario</th><th>Acción</th><th>Entidad</th><th>IP</th><th></th></tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {isLoading && <tr><td colSpan={6} className="text-center py-12 text-gray-400">Cargando...</td></tr>}
            {!isLoading && data?.data.length === 0 && (
              <tr><td colSpan={6} className="text-center py-12 text-gray-400">Sin registros</td></tr>
            )}
            {data?.data.map(log => (
              <Fragment key={log.id}>
                <tr className="cursor-pointer" onClick={() => setExpanded(expanded === log.id ? null : log.id)}>
                  <td className="font-mono text-xs whitespace-nowrap">{fmt.datetime(log.createdAt)}</td>
                  <td className="text-xs">
                    {log.usuario ? (
                      <div>
                        <p className="font-medium text-gray-800">{log.usuario.nombres} {log.usuario.apellidos}</p>
                        <p className="text-gray-400">{log.usuario.email}</p>
                      </div>
                    ) : <span className="text-gray-400">Sistema</span>}
                  </td>
                  <td>
                    <span className="text-xs font-mono bg-gray-100 text-gray-700 px-2 py-0.5 rounded">{log.accion}</span>
                  </td>
                  <td className="text-xs text-gray-600">
                    <span className="font-medium">{log.entidad}</span>
                    {log.entidadId && <span className="text-gray-400 ml-1 font-mono">{log.entidadId.slice(0, 8)}...</span>}
                  </td>
                  <td className="font-mono text-xs text-gray-400">{log.ip ?? '—'}</td>
                  <td className="text-xs text-primary">{expanded === log.id ? '▲' : '▼'}</td>
                </tr>
                {expanded === log.id && (
                  <tr className="bg-gray-50">
                    <td colSpan={6} className="px-6 py-4">
                      <div className="grid grid-cols-2 gap-4 text-xs">
                        {log.datosAntes && (
                          <div>
                            <p className="font-semibold text-red-600 mb-1">Antes</p>
                            <pre className="bg-red-50 rounded-lg p-3 text-gray-700 overflow-x-auto text-[10px] whitespace-pre-wrap">
                              {JSON.stringify(log.datosAntes, null, 2)}
                            </pre>
                          </div>
                        )}
                        {log.datosDespues && (
                          <div>
                            <p className="font-semibold text-green-600 mb-1">Después</p>
                            <pre className="bg-green-50 rounded-lg p-3 text-gray-700 overflow-x-auto text-[10px] whitespace-pre-wrap">
                              {JSON.stringify(log.datosDespues, null, 2)}
                            </pre>
                          </div>
                        )}
                        {log.userAgent && (
                          <div className="col-span-2">
                            <p className="text-gray-400">User Agent: <span className="text-gray-600">{log.userAgent}</span></p>
                          </div>
                        )}
                      </div>
                    </td>
                  </tr>
                )}
              </Fragment>
            ))}
          </tbody>
        </table>
      </div>

      {data && data.meta.totalPages > 1 && (
        <div className="flex items-center justify-between text-sm text-gray-500">
          <span>Página {page} de {data.meta.totalPages} ({data.meta.total} registros)</span>
          <div className="flex gap-2">
            <button disabled={page === 1} onClick={() => setPage(p => p - 1)} className="btn-secondary btn-sm disabled:opacity-40">Anterior</button>
            <button disabled={page >= data.meta.totalPages} onClick={() => setPage(p => p + 1)} className="btn-secondary btn-sm disabled:opacity-40">Siguiente</button>
          </div>
        </div>
      )}
    </div>
  );
}
