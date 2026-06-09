import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Edit, Building2 } from 'lucide-react';
import { AxiosError } from 'axios';
import { api } from '@/lib/api';
import type { Proveedor } from '@/types';
import toast from 'react-hot-toast';

function ProveedorModal({ prov, onClose }: Readonly<{ prov?: Proveedor; onClose: () => void }>) {
  const qc = useQueryClient();
  const isEdit = Boolean(prov);
  const [form, setForm] = useState({
    nombre: prov?.nombre ?? '',
    ruc: prov?.ruc ?? '',
    contacto: prov?.contacto ?? '',
    telefono: prov?.telefono ?? '',
    email: prov?.email ?? '',
  });

  const mutation = useMutation({
    mutationFn: () => {
      const body = { ...form, ruc: form.ruc || undefined, email: form.email || undefined };
      return prov ? api.put(`/proveedores/${prov.id}`, body) : api.post('/proveedores', body);
    },
    onSuccess: () => {
      toast.success(isEdit ? 'Proveedor actualizado' : 'Proveedor creado');
      qc.invalidateQueries({ queryKey: ['proveedores'] });
      onClose();
    },
    onError: (err: AxiosError<{ message: string | string[] }>) => {
      const msg = err.response?.data?.message;
      toast.error(Array.isArray(msg) ? msg[0] : (msg ?? 'Error al guardar'));
    },
  });

  const set = (k: string, v: string) => setForm(prev => ({ ...prev, [k]: v }));

  return (
    <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-md">
        <div className="card-header flex items-center justify-between">
          <h2 className="font-semibold text-gray-800">{isEdit ? 'Editar Proveedor' : 'Nuevo Proveedor'}</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-xl">&times;</button>
        </div>
        <div className="p-6 space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="col-span-2">
              <label htmlFor="prov-nombre" className="label">Nombre / Razón Social *</label>
              <input id="prov-nombre" value={form.nombre} onChange={e => set('nombre', e.target.value)} className="input" autoFocus />
            </div>
            <div>
              <label htmlFor="prov-ruc" className="label">RUC</label>
              <input id="prov-ruc" value={form.ruc} onChange={e => set('ruc', e.target.value)} className="input" maxLength={11} />
            </div>
            <div>
              <label htmlFor="prov-contacto" className="label">Contacto</label>
              <input id="prov-contacto" value={form.contacto} onChange={e => set('contacto', e.target.value)} className="input" />
            </div>
            <div>
              <label htmlFor="prov-telefono" className="label">Teléfono</label>
              <input id="prov-telefono" value={form.telefono} onChange={e => set('telefono', e.target.value)} className="input" />
            </div>
            <div>
              <label htmlFor="prov-email" className="label">Email</label>
              <input id="prov-email" type="email" value={form.email} onChange={e => set('email', e.target.value)} className="input" />
            </div>
          </div>
          <div className="flex gap-3 pt-2">
            <button onClick={onClose} className="btn-secondary flex-1">Cancelar</button>
            <button onClick={() => mutation.mutate()} disabled={!form.nombre.trim() || mutation.isPending} className="btn-primary flex-1">
              {mutation.isPending ? 'Guardando...' : 'Guardar'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function ProveedoresPage() {
  const [modal, setModal] = useState<Proveedor | true | null>(null);

  const { data: proveedores, isLoading } = useQuery({
    queryKey: ['proveedores'],
    queryFn: () => api.get<{ data: Proveedor[] }>('/proveedores').then(r => r.data.data),
  });

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Proveedores</h1>
          <p className="text-sm text-gray-500">{proveedores?.length ?? 0} proveedores registrados</p>
        </div>
        <button onClick={() => setModal(true)} className="btn-primary"><Plus size={16} />Nuevo Proveedor</button>
      </div>

      <div className="table-wrapper">
        <table className="table">
          <thead>
            <tr><th>Nombre</th><th>RUC</th><th>Contacto</th><th>Teléfono</th><th>Email</th><th></th></tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {isLoading && <tr><td colSpan={6} className="text-center py-12 text-gray-400">Cargando...</td></tr>}
            {!isLoading && (proveedores ?? []).length === 0 && (
              <tr><td colSpan={6} className="text-center py-12 text-gray-400">Sin proveedores</td></tr>
            )}
            {(proveedores ?? []).map(p => (
              <tr key={p.id}>
                <td>
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 bg-gray-100 rounded-lg flex items-center justify-center flex-shrink-0">
                      <Building2 size={15} className="text-gray-500" />
                    </div>
                    <span className="font-medium text-gray-800">{p.nombre}</span>
                  </div>
                </td>
                <td className="font-mono text-xs text-gray-500">{p.ruc ?? '—'}</td>
                <td className="text-gray-500 text-xs">{p.contacto ?? '—'}</td>
                <td className="text-gray-500 text-xs">{p.telefono ?? '—'}</td>
                <td className="text-gray-500 text-xs">{p.email ?? '—'}</td>
                <td>
                  <button onClick={() => setModal(p)} className="text-primary text-xs hover:underline flex items-center gap-1">
                    <Edit size={12} />Editar
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {modal && <ProveedorModal prov={modal === true ? undefined : modal} onClose={() => setModal(null)} />}
    </div>
  );
}
