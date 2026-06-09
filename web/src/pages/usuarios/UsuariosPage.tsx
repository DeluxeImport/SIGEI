import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Search, UserCheck, UserX, Edit } from 'lucide-react';
import { AxiosError } from 'axios';
import { api } from '@/lib/api';
import { fmt } from '@/lib/utils';
import type { User, Rol, Paginated } from '@/types';
import toast from 'react-hot-toast';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';

const createSchema = z.object({
  nombres: z.string().min(1),
  apellidos: z.string().min(1),
  email: z.string().email(),
  password: z.string().min(8),
  rolId: z.string().min(1),
  telefono: z.string().optional(),
});

const editSchema = z.object({
  nombres: z.string().min(1),
  apellidos: z.string().min(1),
  email: z.string().email(),
  rolId: z.string().min(1),
  telefono: z.string().optional(),
  password: z.string().optional(),
});

type EditForm = z.infer<typeof editSchema>;

function UserModal({ user, roles, onClose }: Readonly<{ user?: User; roles: Rol[]; onClose: () => void }>) {
  const qc = useQueryClient();
  const isEdit = Boolean(user);

  const { register, handleSubmit, formState: { errors } } = useForm<EditForm>({
    resolver: zodResolver(isEdit ? editSchema : createSchema),
    defaultValues: user ? {
      nombres: user.nombres, apellidos: user.apellidos, email: user.email,
      rolId: user.rol.id, telefono: user.telefono ?? '',
    } : {},
  });

  const mutation = useMutation({
    mutationFn: (data: EditForm) => user
      ? api.put(`/usuarios/${user.id}`, data)
      : api.post('/usuarios', data),
    onSuccess: () => {
      toast.success(isEdit ? 'Usuario actualizado' : 'Usuario creado');
      qc.invalidateQueries({ queryKey: ['usuarios'] });
      onClose();
    },
    onError: (err: AxiosError<{ message: string | string[] }>) => {
      const msg = err.response?.data?.message;
      toast.error(Array.isArray(msg) ? msg[0] : (msg ?? 'Error al guardar usuario'));
    },
  });

  return (
    <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-md">
        <div className="card-header flex items-center justify-between">
          <h2 className="font-semibold text-gray-800">{isEdit ? 'Editar Usuario' : 'Nuevo Usuario'}</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-xl leading-none">&times;</button>
        </div>
        <form onSubmit={handleSubmit(d => mutation.mutate(d))} className="p-6 space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="usr-nombres" className="label">Nombres *</label>
              <input id="usr-nombres" {...register('nombres')} className="input" />
              {errors.nombres && <p className="field-error">{errors.nombres.message}</p>}
            </div>
            <div>
              <label htmlFor="usr-apellidos" className="label">Apellidos *</label>
              <input id="usr-apellidos" {...register('apellidos')} className="input" />
              {errors.apellidos && <p className="field-error">{errors.apellidos.message}</p>}
            </div>
          </div>
          <div>
            <label htmlFor="usr-email" className="label">Email *</label>
            <input id="usr-email" type="email" {...register('email')} className="input" />
            {errors.email && <p className="field-error">{errors.email.message}</p>}
          </div>
          <div>
            <label htmlFor="usr-password" className="label">{isEdit ? 'Nueva Contraseña (opcional)' : 'Contraseña *'}</label>
            <input id="usr-password" type="password" {...register('password')} className="input" placeholder={isEdit ? 'Dejar en blanco para mantener' : ''} />
            {errors.password && <p className="field-error">{errors.password.message}</p>}
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="usr-rol" className="label">Rol *</label>
              <select id="usr-rol" {...register('rolId')} className="input">
                <option value="">Seleccionar...</option>
                {roles.map(r => <option key={r.id} value={r.id}>{r.nombre}</option>)}
              </select>
              {errors.rolId && <p className="field-error">{errors.rolId.message}</p>}
            </div>
            <div>
              <label htmlFor="usr-telefono" className="label">Teléfono</label>
              <input id="usr-telefono" {...register('telefono')} className="input" placeholder="+51..." />
            </div>
          </div>
          <div className="flex gap-3 pt-2">
            <button type="button" onClick={onClose} className="btn-secondary flex-1">Cancelar</button>
            <button type="submit" disabled={mutation.isPending} className="btn-primary flex-1">
              {mutation.isPending ? 'Guardando...' : 'Guardar'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function UsuariosPage() {
  const qc = useQueryClient();
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const [modal, setModal] = useState<User | true | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ['usuarios', { q, page }],
    queryFn: () => api.get<{ data: Paginated<User> }>('/usuarios', { params: { q, page, pageSize: 20 } }).then(r => r.data.data),
  });

  const { data: roles } = useQuery({
    queryKey: ['roles'],
    queryFn: () => api.get<{ data: Rol[] }>('/roles').then(r => r.data.data),
  });

  const toggleActivo = useMutation({
    mutationFn: (id: string) => api.patch(`/usuarios/${id}/toggle-activo`, {}),
    onSuccess: () => { toast.success('Estado actualizado'); qc.invalidateQueries({ queryKey: ['usuarios'] }); },
  });

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Usuarios</h1>
          <p className="text-sm text-gray-500">{data?.meta.total ?? 0} usuarios registrados</p>
        </div>
        <button onClick={() => setModal(true)} className="btn-primary"><Plus size={16} />Nuevo Usuario</button>
      </div>

      <div className="relative max-w-sm">
        <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
        <input type="text" placeholder="Buscar por nombre o email..." className="input pl-9"
          value={q} onChange={e => { setQ(e.target.value); setPage(1); }} />
      </div>

      <div className="table-wrapper">
        <table className="table">
          <thead>
            <tr><th>Nombre</th><th>Email</th><th>Rol</th><th>Área</th><th>Último acceso</th><th>Estado</th><th></th></tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {isLoading && <tr><td colSpan={7} className="text-center py-12 text-gray-400">Cargando...</td></tr>}
            {!isLoading && data?.data.length === 0 && <tr><td colSpan={7} className="text-center py-12 text-gray-400">Sin resultados</td></tr>}
            {data?.data.map(u => (
              <tr key={u.id}>
                <td className="font-medium">{u.nombres} {u.apellidos}</td>
                <td className="text-gray-500">{u.email}</td>
                <td>
                  <span className="badge bg-primary/10 text-primary">{u.rol.nombre}</span>
                </td>
                <td className="text-gray-500 text-xs">{u.area?.nombre ?? '—'}</td>
                <td className="text-gray-400 text-xs">{fmt.relative(u.ultimoAcceso)}</td>
                <td>
                  {u.activo
                    ? <span className="badge badge-activo">Activo</span>
                    : <span className="badge badge-inactivo">Inactivo</span>}
                </td>
                <td>
                  <div className="flex items-center gap-2">
                    <button onClick={() => setModal(u)} className="text-primary hover:underline text-xs flex items-center gap-1">
                      <Edit size={12} />Editar
                    </button>
                    <button
                      onClick={() => toggleActivo.mutate(u.id)}
                      className="text-gray-400 hover:text-gray-700 text-xs flex items-center gap-1"
                    >
                      {u.activo ? <><UserX size={12} />Desactivar</> : <><UserCheck size={12} />Activar</>}
                    </button>
                  </div>
                </td>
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

      {modal && (
        <UserModal
          user={modal === true ? undefined : modal}
          roles={roles ?? []}
          onClose={() => setModal(null)}
        />
      )}
    </div>
  );
}
