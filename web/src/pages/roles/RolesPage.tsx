import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Shield } from 'lucide-react';
import { AxiosError } from 'axios';
import { api } from '@/lib/api';
import type { Rol, Permiso } from '@/types';
import toast from 'react-hot-toast';

function RolModal({ rol, permisos, onClose }: Readonly<{ rol?: Rol; permisos: Permiso[]; onClose: () => void }>) {
  const qc = useQueryClient();
  const isEdit = Boolean(rol);
  const [nombre, setNombre] = useState(rol?.nombre ?? '');
  const [descripcion, setDescripcion] = useState(rol?.descripcion ?? '');
  const [selected, setSelected] = useState<Set<string>>(
    new Set(rol?.permisos.map(p => p.permiso.id) ?? [])
  );

  const toggle = (id: string) => setSelected(prev => {
    const next = new Set(prev);
    next.has(id) ? next.delete(id) : next.add(id);
    return next;
  });

  const mutation = useMutation({
    mutationFn: () => rol
      ? api.put(`/roles/${rol.id}/permisos`, { permisoIds: [...selected] })
      : api.post('/roles', { nombre, descripcion, permisoIds: [...selected] }),
    onSuccess: () => {
      toast.success(isEdit ? 'Rol actualizado' : 'Rol creado');
      qc.invalidateQueries({ queryKey: ['roles'] });
      onClose();
    },
    onError: (err: AxiosError<{ message: string | string[] }>) => {
      const msg = err.response?.data?.message;
      toast.error(Array.isArray(msg) ? msg[0] : (msg ?? 'Error al guardar'));
    },
  });

  const grupos = permisos.reduce((acc, p) => {
    const modulo = p.codigo.split('.')[0];
    if (!acc[modulo]) acc[modulo] = [];
    acc[modulo].push(p);
    return acc;
  }, {} as Record<string, Permiso[]>);

  return (
    <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-xl max-h-[90vh] flex flex-col">
        <div className="card-header flex items-center justify-between flex-shrink-0">
          <h2 className="font-semibold text-gray-800">{rol ? `Editar permisos: ${rol.nombre}` : 'Nuevo Rol'}</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-xl leading-none">&times;</button>
        </div>
        <div className="p-6 overflow-y-auto space-y-4">
          {!isEdit && (
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="rol-nombre" className="label">Nombre *</label>
                <input id="rol-nombre" value={nombre} onChange={e => setNombre(e.target.value)} className="input" />
              </div>
              <div>
                <label htmlFor="rol-descripcion" className="label">Descripción</label>
                <input id="rol-descripcion" value={descripcion} onChange={e => setDescripcion(e.target.value)} className="input" />
              </div>
            </div>
          )}

          <div>
            <p className="text-sm font-semibold text-gray-700 mb-3">Permisos</p>
            <div className="space-y-3">
              {Object.entries(grupos).map(([modulo, ps]) => (
                <div key={modulo}>
                  <p className="text-xs text-gray-400 uppercase tracking-wide font-semibold mb-1.5">
                    {modulo.replace(/_/g, ' ')}
                  </p>
                  <div className="grid grid-cols-2 gap-1.5">
                    {ps.map(p => (
                      <label key={p.id} className="flex items-center gap-2 text-sm cursor-pointer group">
                        <input
                          type="checkbox"
                          checked={selected.has(p.id)}
                          onChange={() => toggle(p.id)}
                          className="rounded border-gray-300 text-primary focus:ring-primary"
                        />
                        <span className="text-gray-700 group-hover:text-gray-900">{p.codigo.split('.')[1]}</span>
                      </label>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
        <div className="p-6 border-t border-gray-100 flex gap-3 flex-shrink-0">
          <button onClick={onClose} className="btn-secondary flex-1">Cancelar</button>
          <button onClick={() => mutation.mutate()} disabled={mutation.isPending || (!isEdit && !nombre.trim())} className="btn-primary flex-1">
            {mutation.isPending ? 'Guardando...' : 'Guardar'}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function RolesPage() {
  const [modal, setModal] = useState<Rol | true | null>(null);

  const { data: roles } = useQuery({
    queryKey: ['roles'],
    queryFn: () => api.get<{ data: Rol[] }>('/roles').then(r => r.data.data),
  });

  const { data: permisos } = useQuery({
    queryKey: ['permisos'],
    queryFn: () => api.get<{ data: Permiso[] }>('/roles/permisos').then(r => r.data.data),
  });

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Roles y Permisos</h1>
          <p className="text-sm text-gray-500">Gestiona los roles y su matriz de permisos</p>
        </div>
        <button onClick={() => setModal(true)} className="btn-primary"><Plus size={16} />Nuevo Rol</button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {(roles ?? []).map(rol => (
          <div key={rol.id} className="card card-body">
            <div className="flex items-start justify-between mb-3">
              <div className="flex items-center gap-2">
                <div className="w-9 h-9 bg-primary/10 rounded-lg flex items-center justify-center">
                  <Shield size={18} className="text-primary" />
                </div>
                <div>
                  <p className="font-semibold text-gray-800">{rol.nombre}</p>
                  <p className="text-xs text-gray-400">{rol.permisos.length} permisos</p>
                </div>
              </div>
              <button onClick={() => setModal(rol)} className="text-xs text-primary hover:underline">Editar</button>
            </div>
            {rol.descripcion && <p className="text-xs text-gray-500 mb-3">{rol.descripcion}</p>}
            <div className="flex flex-wrap gap-1">
              {rol.permisos.slice(0, 6).map(p => (
                <span key={p.permiso.id} className="text-[10px] bg-gray-100 text-gray-600 px-1.5 py-0.5 rounded">
                  {p.permiso.codigo}
                </span>
              ))}
              {rol.permisos.length > 6 && (
                <span className="text-[10px] bg-gray-100 text-gray-400 px-1.5 py-0.5 rounded">+{rol.permisos.length - 6} más</span>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Tabla completa de permisos */}
      {permisos && permisos.length > 0 && roles && roles.length > 0 && (
        <div className="card">
          <div className="card-header">
            <h2 className="font-semibold text-gray-800">Matriz de Permisos</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="table">
              <thead>
                <tr>
                  <th className="min-w-[180px]">Permiso</th>
                  {roles.map(r => <th key={r.id} className="text-center">{r.nombre}</th>)}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {permisos.map(p => (
                  <tr key={p.id}>
                    <td>
                      <span className="font-mono text-xs text-gray-600">{p.codigo}</span>
                      {p.descripcion && <p className="text-xs text-gray-400">{p.descripcion}</p>}
                    </td>
                    {roles.map(r => (
                      <td key={r.id} className="text-center">
                        {r.permisos.some(rp => rp.permiso.id === p.id)
                          ? <span className="text-green-600 font-bold text-base">✓</span>
                          : <span className="text-gray-200 text-base">—</span>}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {modal && (
        <RolModal
          rol={modal === true ? undefined : modal}
          permisos={permisos ?? []}
          onClose={() => setModal(null)}
        />
      )}
    </div>
  );
}
