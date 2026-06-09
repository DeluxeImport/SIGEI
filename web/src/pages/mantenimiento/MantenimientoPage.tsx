import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Wrench, Calendar, ToggleLeft, ToggleRight, Trash2 } from 'lucide-react';
import { AxiosError } from 'axios';
import { api } from '@/lib/api';
import { fmt } from '@/lib/utils';
import type { MantenimientoProgramado, Equipo, Categoria, Paginated } from '@/types';
import toast from 'react-hot-toast';

const FRECUENCIAS = ['SEMANAL', 'MENSUAL', 'TRIMESTRAL', 'SEMESTRAL', 'ANUAL', 'PERSONALIZADA'] as const;
const FRECUENCIA_LABEL: Record<string, string> = {
  SEMANAL: 'Semanal', MENSUAL: 'Mensual', TRIMESTRAL: 'Trimestral',
  SEMESTRAL: 'Semestral', ANUAL: 'Anual', PERSONALIZADA: 'Personalizada',
};

function MantenimientoModal({ item, onClose }: Readonly<{ item?: MantenimientoProgramado; onClose: () => void }>) {
  const qc = useQueryClient();
  const isEdit = Boolean(item);

  const [form, setForm] = useState({
    nombre: item?.nombre ?? '',
    descripcion: item?.descripcion ?? '',
    frecuencia: item?.frecuencia ?? 'MENSUAL',
    intervaloDias: item?.intervaloDias?.toString() ?? '',
    proximaFecha: item?.proximaFecha?.slice(0, 10) ?? '',
    equipoId: item?.equipo?.id ?? '',
    categoriaId: item?.categoria?.id ?? '',
    generaTicketAutomatico: item?.generaTicketAutomatico ?? true,
    activo: item?.activo ?? true,
  });

  const { data: equipos } = useQuery({
    queryKey: ['equipos-select'],
    queryFn: () => api.get<{ data: Paginated<Equipo> }>('/equipos', { params: { pageSize: 200 } }).then(r => r.data.data.data),
  });

  const { data: categorias } = useQuery({
    queryKey: ['categorias'],
    queryFn: () => api.get<{ data: Categoria[] }>('/categorias').then(r => r.data.data),
  });

  const mutation = useMutation({
    mutationFn: () => {
      const body = {
        ...form,
        intervaloDias: form.intervaloDias ? Number(form.intervaloDias) : undefined,
        equipoId: form.equipoId || undefined,
        categoriaId: form.categoriaId || undefined,
      };
      return item ? api.put(`/mantenimientos/${item.id}`, body) : api.post('/mantenimientos', body);
    },
    onSuccess: () => {
      toast.success(isEdit ? 'Actualizado' : 'Programación creada');
      qc.invalidateQueries({ queryKey: ['mantenimientos'] });
      onClose();
    },
    onError: (err: AxiosError<{ message: string | string[] }>) => {
      const msg = err.response?.data?.message;
      toast.error(Array.isArray(msg) ? msg[0] : (msg ?? 'Error al guardar'));
    },
  });

  const set = (k: string, v: unknown) => setForm(prev => ({ ...prev, [k]: v }));

  return (
    <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-lg max-h-[90vh] flex flex-col">
        <div className="card-header flex items-center justify-between flex-shrink-0">
          <h2 className="font-semibold text-gray-800">{isEdit ? 'Editar programación' : 'Nueva programación'}</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-xl">&times;</button>
        </div>
        <div className="p-6 overflow-y-auto space-y-4">
          <div>
            <label htmlFor="mant-nombre" className="label">Nombre *</label>
            <input id="mant-nombre" value={form.nombre} onChange={e => set('nombre', e.target.value)} className="input" />
          </div>
          <div>
            <label htmlFor="mant-desc" className="label">Descripción</label>
            <textarea id="mant-desc" value={form.descripcion} onChange={e => set('descripcion', e.target.value)} className="input" rows={2} />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="mant-frecuencia" className="label">Frecuencia *</label>
              <select id="mant-frecuencia" value={form.frecuencia} onChange={e => set('frecuencia', e.target.value)} className="input">
                {FRECUENCIAS.map(f => <option key={f} value={f}>{FRECUENCIA_LABEL[f]}</option>)}
              </select>
            </div>
            {form.frecuencia === 'PERSONALIZADA' && (
              <div>
                <label htmlFor="mant-intervalo" className="label">Intervalo (días) *</label>
                <input id="mant-intervalo" type="number" min="1" value={form.intervaloDias} onChange={e => set('intervaloDias', e.target.value)} className="input" />
              </div>
            )}
            <div>
              <label htmlFor="mant-fecha" className="label">Próxima fecha *</label>
              <input id="mant-fecha" type="date" value={form.proximaFecha} onChange={e => set('proximaFecha', e.target.value)} className="input" />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="mant-equipo" className="label">Equipo específico</label>
              <select id="mant-equipo" value={form.equipoId} onChange={e => set('equipoId', e.target.value)} className="input">
                <option value="">— Por categoría o todos —</option>
                {(equipos ?? []).map(e => <option key={e.id} value={e.id}>{e.nombre}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor="mant-categoria" className="label">Por categoría</label>
              <select id="mant-categoria" value={form.categoriaId} onChange={e => set('categoriaId', e.target.value)} className="input">
                <option value="">— Todos —</option>
                {(categorias ?? []).map(c => <option key={c.id} value={c.id}>{c.nombre}</option>)}
              </select>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <label className="flex items-center gap-2 cursor-pointer select-none">
              <input type="checkbox" checked={form.generaTicketAutomatico} onChange={e => set('generaTicketAutomatico', e.target.checked)} className="rounded border-gray-300 text-primary" />
              <span className="text-sm text-gray-700">Generar ticket automáticamente</span>
            </label>
            {isEdit && (
              <label className="flex items-center gap-2 cursor-pointer select-none">
                <input type="checkbox" checked={form.activo} onChange={e => set('activo', e.target.checked)} className="rounded border-gray-300 text-primary" />
                <span className="text-sm text-gray-700">Activo</span>
              </label>
            )}
          </div>
        </div>
        <div className="p-6 border-t border-gray-100 flex gap-3 flex-shrink-0">
          <button onClick={onClose} className="btn-secondary flex-1">Cancelar</button>
          <button
            onClick={() => mutation.mutate()}
            disabled={mutation.isPending || !form.nombre.trim() || !form.proximaFecha}
            className="btn-primary flex-1"
          >
            {mutation.isPending ? 'Guardando...' : 'Guardar'}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function MantenimientoPage() {
  const qc = useQueryClient();
  const [modal, setModal] = useState<MantenimientoProgramado | true | null>(null);

  const { data: items, isLoading } = useQuery({
    queryKey: ['mantenimientos'],
    queryFn: () => api.get<{ data: MantenimientoProgramado[] }>('/mantenimientos').then(r => r.data.data),
  });

  const toggleActivo = useMutation({
    mutationFn: (item: MantenimientoProgramado) => api.put(`/mantenimientos/${item.id}`, { activo: !item.activo }),
    onSuccess: () => { toast.success('Estado actualizado'); qc.invalidateQueries({ queryKey: ['mantenimientos'] }); },
  });

  const remove = useMutation({
    mutationFn: (id: string) => api.delete(`/mantenimientos/${id}`),
    onSuccess: () => { toast.success('Eliminado'); qc.invalidateQueries({ queryKey: ['mantenimientos'] }); },
    onError: () => toast.error('Error al eliminar'),
  });

  const proximos = items?.filter(i => i.activo && new Date(i.proximaFecha) <= new Date(Date.now() + 7 * 86400000)) ?? [];

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Mantenimiento Preventivo</h1>
          <p className="text-sm text-gray-500">{items?.length ?? 0} programaciones configuradas</p>
        </div>
        <button onClick={() => setModal(true)} className="btn-primary"><Plus size={16} />Nueva Programación</button>
      </div>

      {proximos.length > 0 && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-4">
          <div className="flex items-center gap-2 mb-2">
            <Calendar size={16} className="text-amber-600" />
            <p className="text-sm font-semibold text-amber-800">{proximos.length} mantenimiento(s) en los próximos 7 días</p>
          </div>
          <div className="flex flex-wrap gap-2">
            {proximos.map(p => (
              <span key={p.id} className="text-xs bg-amber-100 text-amber-700 px-2 py-1 rounded-lg">
                {p.nombre} — {fmt.date(p.proximaFecha)}
              </span>
            ))}
          </div>
        </div>
      )}

      {isLoading && <div className="text-center py-20 text-gray-400">Cargando...</div>}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {(items ?? []).map(item => {
          const vence = new Date(item.proximaFecha);
          const diasRestantes = Math.ceil((vence.getTime() - Date.now()) / 86400000);
          const urgente = diasRestantes <= 7 && item.activo;
          const restanteLabel = diasRestantes <= 0 ? 'vencido' : `en ${diasRestantes}d`;

          return (
            <div key={item.id} className={`card ${urgente ? 'border-amber-300' : ''}`}>
              <div className="card-body space-y-3">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-2">
                    <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${item.activo ? 'bg-teal-50 text-teal-600' : 'bg-gray-100 text-gray-400'}`}>
                      <Wrench size={16} />
                    </div>
                    <div>
                      <p className="font-semibold text-gray-800 text-sm">{item.nombre}</p>
                      <p className="text-xs text-gray-400">{FRECUENCIA_LABEL[item.frecuencia]}</p>
                    </div>
                  </div>
                  {item.activo
                    ? <span className="badge badge-activo text-[10px]">Activo</span>
                    : <span className="badge badge-inactivo text-[10px]">Inactivo</span>}
                </div>

                {item.equipo && <p className="text-xs text-gray-500">Equipo: <span className="font-medium">{item.equipo.nombre}</span></p>}
                {item.categoria && <p className="text-xs text-gray-500">Categoría: <span className="font-medium">{item.categoria.nombre}</span></p>}
                {item.descripcion && <p className="text-xs text-gray-500">{item.descripcion}</p>}

                <div className="text-xs space-y-1">
                  <p className={`font-medium ${urgente ? 'text-amber-600' : 'text-gray-700'}`}>
                    Próxima: {fmt.date(item.proximaFecha)}
                    {urgente && ` (${restanteLabel})`}
                  </p>
                  {item.ultimaEjecucion && <p className="text-gray-400">Última: {fmt.date(item.ultimaEjecucion)}</p>}
                </div>

                {item.generaTicketAutomatico && (
                  <span className="text-[10px] bg-blue-50 text-blue-600 px-2 py-0.5 rounded">Auto-ticket</span>
                )}

                <div className="flex items-center gap-2 pt-1 border-t border-gray-100">
                  <button onClick={() => setModal(item)} className="text-xs text-primary hover:underline">Editar</button>
                  <button onClick={() => toggleActivo.mutate(item)} className="text-xs text-gray-400 hover:text-gray-700 flex items-center gap-1">
                    {item.activo ? <ToggleRight size={13} /> : <ToggleLeft size={13} />}
                    {item.activo ? 'Desactivar' : 'Activar'}
                  </button>
                  <button
                    onClick={() => globalThis.confirm('¿Eliminar esta programación?') && remove.mutate(item.id)}
                    className="ml-auto text-red-400 hover:text-red-600"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {!isLoading && items?.length === 0 && (
        <div className="text-center py-20 text-gray-400">
          <Wrench size={40} className="mx-auto mb-3 opacity-30" />
          <p>No hay programaciones de mantenimiento</p>
          <button onClick={() => setModal(true)} className="btn-primary mt-4">Crear primera programación</button>
        </div>
      )}

      {modal && <MantenimientoModal item={modal === true ? undefined : modal} onClose={() => setModal(null)} />}
    </div>
  );
}
