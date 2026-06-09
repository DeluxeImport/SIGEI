import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, MapPin, Edit, ChevronRight } from 'lucide-react';
import { AxiosError } from 'axios';
import { api } from '@/lib/api';
import type { Ubicacion, TipoUbicacion } from '@/types';
import toast from 'react-hot-toast';

const TIPO_LABEL: Record<TipoUbicacion, string> = { SEDE: 'Sede', PISO: 'Piso', AREA: 'Área' };
const TIPO_COLOR: Record<TipoUbicacion, string> = {
  SEDE: 'bg-blue-100 text-blue-700',
  PISO: 'bg-purple-100 text-purple-700',
  AREA: 'bg-teal-100 text-teal-700',
};

function UbicacionModal({ ub, todas, onClose }: Readonly<{ ub?: Ubicacion; todas: Ubicacion[]; onClose: () => void }>) {
  const qc = useQueryClient();
  const isEdit = Boolean(ub);
  const [nombre, setNombre] = useState(ub?.nombre ?? '');
  const [tipo, setTipo] = useState<TipoUbicacion>(ub?.tipo ?? 'AREA');
  const [parentId, setParentId] = useState(ub?.parentId ?? '');
  const [direccion, setDireccion] = useState(ub?.direccion ?? '');

  const mutation = useMutation({
    mutationFn: () => {
      const body = { nombre, tipo, parentId: parentId || undefined, direccion: direccion || undefined };
      return ub ? api.put(`/ubicaciones/${ub.id}`, body) : api.post('/ubicaciones', body);
    },
    onSuccess: () => {
      toast.success(isEdit ? 'Ubicación actualizada' : 'Ubicación creada');
      qc.invalidateQueries({ queryKey: ['ubicaciones'] });
      onClose();
    },
    onError: (err: AxiosError<{ message: string | string[] }>) => {
      const msg = err.response?.data?.message;
      toast.error(Array.isArray(msg) ? msg[0] : (msg ?? 'Error al guardar'));
    },
  });

  return (
    <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-md">
        <div className="card-header flex items-center justify-between">
          <h2 className="font-semibold text-gray-800">{isEdit ? 'Editar Ubicación' : 'Nueva Ubicación'}</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-xl">&times;</button>
        </div>
        <div className="p-6 space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="ub-nombre" className="label">Nombre *</label>
              <input id="ub-nombre" value={nombre} onChange={e => setNombre(e.target.value)} className="input" autoFocus />
            </div>
            <div>
              <label htmlFor="ub-tipo" className="label">Tipo *</label>
              <select id="ub-tipo" value={tipo} onChange={e => setTipo(e.target.value as TipoUbicacion)} className="input">
                {(['SEDE', 'PISO', 'AREA'] as TipoUbicacion[]).map(t => <option key={t} value={t}>{TIPO_LABEL[t]}</option>)}
              </select>
            </div>
          </div>
          <div>
            <label htmlFor="ub-parent" className="label">Ubicación padre (opcional)</label>
            <select id="ub-parent" value={parentId} onChange={e => setParentId(e.target.value)} className="input">
              <option value="">— Nivel raíz —</option>
              {todas.filter(u => u.id !== ub?.id).map(u => (
                <option key={u.id} value={u.id}>{u.nombre} ({TIPO_LABEL[u.tipo]})</option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="ub-direccion" className="label">Dirección</label>
            <input id="ub-direccion" value={direccion} onChange={e => setDireccion(e.target.value)} className="input" placeholder="Dirección física..." />
          </div>
          <div className="flex gap-3 pt-2">
            <button onClick={onClose} className="btn-secondary flex-1">Cancelar</button>
            <button onClick={() => mutation.mutate()} disabled={!nombre.trim() || mutation.isPending} className="btn-primary flex-1">
              {mutation.isPending ? 'Guardando...' : 'Guardar'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function UbicacionRow({ ub, nivel, onEdit }: Readonly<{ ub: Ubicacion; nivel: number; onEdit: (u: Ubicacion) => void }>) {
  return (
    <>
      <tr>
        <td>
          <div className="flex items-center gap-1" style={{ paddingLeft: nivel * 20 }}>
            {nivel > 0 && <ChevronRight size={13} className="text-gray-300 flex-shrink-0" />}
            <MapPin size={14} className="text-gray-400 flex-shrink-0" />
            <span className="font-medium text-gray-800 ml-1">{ub.nombre}</span>
          </div>
        </td>
        <td><span className={`badge text-[10px] ${TIPO_COLOR[ub.tipo]}`}>{TIPO_LABEL[ub.tipo]}</span></td>
        <td className="text-gray-400 text-xs">{ub.direccion ?? '—'}</td>
        <td>
          <button onClick={() => onEdit(ub)} className="text-primary text-xs hover:underline flex items-center gap-1">
            <Edit size={12} />Editar
          </button>
        </td>
      </tr>
      {ub.hijos?.map(h => <UbicacionRow key={h.id} ub={h} nivel={nivel + 1} onEdit={onEdit} />)}
    </>
  );
}

export default function UbicacionesPage() {
  const [modal, setModal] = useState<Ubicacion | true | null>(null);

  const { data: ubicaciones, isLoading } = useQuery({
    queryKey: ['ubicaciones'],
    queryFn: () => api.get<{ data: Ubicacion[] }>('/ubicaciones').then(r => r.data.data),
  });

  const raices = (ubicaciones ?? []).filter(u => !u.parentId);

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Ubicaciones / Sedes</h1>
          <p className="text-sm text-gray-500">{ubicaciones?.length ?? 0} ubicaciones configuradas</p>
        </div>
        <button onClick={() => setModal(true)} className="btn-primary"><Plus size={16} />Nueva Ubicación</button>
      </div>

      <div className="table-wrapper">
        <table className="table">
          <thead>
            <tr><th>Nombre</th><th>Tipo</th><th>Dirección</th><th></th></tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {isLoading && <tr><td colSpan={4} className="text-center py-12 text-gray-400">Cargando...</td></tr>}
            {!isLoading && raices.length === 0 && <tr><td colSpan={4} className="text-center py-12 text-gray-400">Sin ubicaciones</td></tr>}
            {raices.map(u => <UbicacionRow key={u.id} ub={u} nivel={0} onEdit={setModal} />)}
          </tbody>
        </table>
      </div>

      {modal && <UbicacionModal ub={modal === true ? undefined : modal} todas={ubicaciones ?? []} onClose={() => setModal(null)} />}
    </div>
  );
}
