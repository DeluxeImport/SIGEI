import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, ChevronRight, Edit } from 'lucide-react';
import { AxiosError } from 'axios';
import { api } from '@/lib/api';
import type { Categoria } from '@/types';
import toast from 'react-hot-toast';

function CategoriaModal({ cat, todas, onClose }: Readonly<{ cat?: Categoria; todas: Categoria[]; onClose: () => void }>) {
  const qc = useQueryClient();
  const isEdit = Boolean(cat);
  const [nombre, setNombre] = useState(cat?.nombre ?? '');
  const [descripcion, setDescripcion] = useState(cat?.descripcion ?? '');
  const [parentId, setParentId] = useState(cat?.parentId ?? '');

  const mutation = useMutation({
    mutationFn: () => {
      const body = { nombre, descripcion, parentId: parentId || undefined };
      return cat ? api.put(`/categorias/${cat.id}`, body) : api.post('/categorias', body);
    },
    onSuccess: () => {
      toast.success(isEdit ? 'Categoría actualizada' : 'Categoría creada');
      qc.invalidateQueries({ queryKey: ['categorias'] });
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
          <h2 className="font-semibold text-gray-800">{isEdit ? 'Editar Categoría' : 'Nueva Categoría'}</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-xl">&times;</button>
        </div>
        <div className="p-6 space-y-4">
          <div>
            <label htmlFor="cat-nombre" className="label">Nombre *</label>
            <input id="cat-nombre" value={nombre} onChange={e => setNombre(e.target.value)} className="input" autoFocus />
          </div>
          <div>
            <label htmlFor="cat-descripcion" className="label">Descripción</label>
            <input id="cat-descripcion" value={descripcion} onChange={e => setDescripcion(e.target.value)} className="input" />
          </div>
          <div>
            <label htmlFor="cat-parent" className="label">Categoría padre (opcional)</label>
            <select id="cat-parent" value={parentId} onChange={e => setParentId(e.target.value)} className="input">
              <option value="">— Nivel raíz —</option>
              {todas.filter(c => c.id !== cat?.id).map(c => <option key={c.id} value={c.id}>{c.nombre}</option>)}
            </select>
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

function CategoriaRow({ cat, nivel, onEdit }: Readonly<{ cat: Categoria; nivel: number; onEdit: (c: Categoria) => void }>) {
  return (
    <>
      <tr>
        <td>
          <div className="flex items-center gap-1" style={{ paddingLeft: nivel * 20 }}>
            {nivel > 0 && <ChevronRight size={13} className="text-gray-300 flex-shrink-0" />}
            <span className="font-medium text-gray-800">{cat.nombre}</span>
          </div>
        </td>
        <td className="text-gray-500 text-xs">{cat.descripcion ?? '—'}</td>
        <td className="text-gray-400 text-xs">{cat.hijos?.length ?? 0} subcategorías</td>
        <td>
          <button onClick={() => onEdit(cat)} className="text-primary text-xs hover:underline flex items-center gap-1">
            <Edit size={12} />Editar
          </button>
        </td>
      </tr>
      {cat.hijos?.map(h => <CategoriaRow key={h.id} cat={h} nivel={nivel + 1} onEdit={onEdit} />)}
    </>
  );
}

export default function CategoriasPage() {
  const [modal, setModal] = useState<Categoria | true | null>(null);

  const { data: categorias, isLoading } = useQuery({
    queryKey: ['categorias'],
    queryFn: () => api.get<{ data: Categoria[] }>('/categorias').then(r => r.data.data),
  });

  const raices = (categorias ?? []).filter(c => !c.parentId);
  const todas = categorias ?? [];

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Categorías</h1>
          <p className="text-sm text-gray-500">{todas.length} categorías configuradas</p>
        </div>
        <button onClick={() => setModal(true)} className="btn-primary"><Plus size={16} />Nueva Categoría</button>
      </div>

      <div className="table-wrapper">
        <table className="table">
          <thead>
            <tr><th>Nombre</th><th>Descripción</th><th>Subcategorías</th><th></th></tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {isLoading && <tr><td colSpan={4} className="text-center py-12 text-gray-400">Cargando...</td></tr>}
            {!isLoading && raices.length === 0 && <tr><td colSpan={4} className="text-center py-12 text-gray-400">Sin categorías</td></tr>}
            {raices.map(c => <CategoriaRow key={c.id} cat={c} nivel={0} onEdit={setModal} />)}
          </tbody>
        </table>
      </div>

      {modal && <CategoriaModal cat={modal === true ? undefined : modal} todas={todas} onClose={() => setModal(null)} />}
    </div>
  );
}
