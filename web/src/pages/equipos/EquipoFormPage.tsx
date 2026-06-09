import { useEffect, cloneElement, isValidElement } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { AxiosError } from 'axios';
import { ArrowLeft } from 'lucide-react';
import type { UseFormRegister, FieldErrors } from 'react-hook-form';
import { api } from '@/lib/api';
import toast from 'react-hot-toast';

const schema = z.object({
  codigoInventario: z.string().min(1, 'Requerido'),
  nombre: z.string().min(1, 'Requerido'),
  categoriaId: z.string().min(1, 'Selecciona una categoría'),
  marca: z.string().optional(),
  modelo: z.string().optional(),
  numeroSerie: z.string().optional(),
  condicion: z.string().optional(),
  ubicacionId: z.string().optional(),
  responsableId: z.string().optional(),
  proveedorId: z.string().optional(),
  fechaAdquisicion: z.string().optional(),
  valorAdquisicion: z.coerce.number().optional(),
  garantiaInicio: z.string().optional(),
  garantiaFin: z.string().optional(),
  vidaUtilMeses: z.coerce.number().optional(),
  observaciones: z.string().optional(),
});
type FormData = z.infer<typeof schema>;

interface EFProps {
  label: string;
  name: keyof FormData;
  type?: string;
  children?: React.ReactNode;
  register: UseFormRegister<FormData>;
  errors: FieldErrors<FormData>;
}

function EquipoField({ label, name, type = 'text', children, register, errors }: Readonly<EFProps>) {
  // Asocia el control con el label vía id={name}. Si se pasa un control propio
  // (select/textarea) como children, le inyecta el id; si no, usa un input.
  const control = isValidElement(children)
    ? cloneElement(children as React.ReactElement<{ id?: string }>, { id: name })
    : <input id={name} type={type} {...register(name)} className="input" />;
  return (
    <div>
      <label htmlFor={name} className="label">{label}</label>
      {control}
      {errors[name] && <p className="field-error">{errors[name]?.message as string}</p>}
    </div>
  );
}

export default function EquipoFormPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const isEdit = Boolean(id);

  const { data: equipo } = useQuery({
    queryKey: ['equipo', id],
    queryFn: () => api.get(`/equipos/${id}`).then(r => r.data.data),
    enabled: isEdit,
  });

  const { data: categorias } = useQuery({ queryKey: ['categorias'], queryFn: () => api.get('/categorias').then(r => r.data.data) });
  const { data: ubicaciones } = useQuery({ queryKey: ['ubicaciones'], queryFn: () => api.get('/ubicaciones').then(r => r.data.data) });
  const { data: proveedores } = useQuery({ queryKey: ['proveedores'], queryFn: () => api.get('/proveedores').then(r => r.data.data) });
  const { data: usuarios } = useQuery({ queryKey: ['usuarios-select'], queryFn: () => api.get('/usuarios', { params: { pageSize: 100 } }).then(r => r.data.data.data) });

  const { register, handleSubmit, reset, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { condicion: 'NUEVO' },
  });

  useEffect(() => {
    if (equipo) {
      reset({
        codigoInventario: equipo.codigoInventario,
        nombre: equipo.nombre,
        categoriaId: equipo.categoriaId,
        marca: equipo.marca || '',
        modelo: equipo.modelo || '',
        numeroSerie: equipo.numeroSerie || '',
        condicion: equipo.condicion,
        ubicacionId: equipo.ubicacionId || '',
        responsableId: equipo.responsableId || '',
        proveedorId: equipo.proveedorId || '',
        fechaAdquisicion: equipo.fechaAdquisicion?.slice(0, 10) || '',
        valorAdquisicion: equipo.valorAdquisicion,
        garantiaInicio: equipo.garantiaInicio?.slice(0, 10) || '',
        garantiaFin: equipo.garantiaFin?.slice(0, 10) || '',
        vidaUtilMeses: equipo.vidaUtilMeses,
        observaciones: equipo.observaciones || '',
      });
    }
  }, [equipo, reset]);

  const mutation = useMutation({
    mutationFn: (data: FormData) => {
      const payload = { ...data } as Record<string, unknown>;
      // FK UUID fields: empty string causes PostgreSQL "invalid input syntax for type uuid"
      ['ubicacionId', 'responsableId', 'proveedorId'].forEach(k => {
        if (payload[k] === '') payload[k] = null;
      });
      // ISO date fields: empty string fails @IsDateString() at the API
      ['fechaAdquisicion', 'garantiaInicio', 'garantiaFin'].forEach(k => {
        if (payload[k] === '') payload[k] = null;
      });
      // Numeric fields: z.coerce.number() converts empty input to 0, not a real value
      ['valorAdquisicion', 'vidaUtilMeses'].forEach(k => {
        if (!payload[k]) payload[k] = null;
      });
      return isEdit
        ? api.put(`/equipos/${id}`, payload)
        : api.post('/equipos', payload);
    },
    onSuccess: () => {
      toast.success(isEdit ? 'Equipo actualizado' : 'Equipo creado');
      qc.invalidateQueries({ queryKey: ['equipos'] });
      navigate('/equipos');
    },
    onError: (err: AxiosError<{ message: string | string[] }>) => {
      const msg = err.response?.data?.message;
      toast.error(Array.isArray(msg) ? msg[0] : (msg ?? 'Error al guardar equipo'));
    },
  });

  const ef = { register, errors };

  return (
    <div className="max-w-3xl space-y-5">
      <div className="flex items-center gap-3">
        <button onClick={() => navigate('/equipos')} className="btn-ghost btn-sm"><ArrowLeft size={16} />Volver</button>
        <h1 className="text-xl font-bold text-gray-900">{isEdit ? 'Editar Equipo' : 'Nuevo Equipo'}</h1>
      </div>

      <form onSubmit={handleSubmit(d => mutation.mutate(d))} className="card card-body space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <EquipoField label="Código de Inventario *" name="codigoInventario" {...ef} />
          <EquipoField label="Nombre del Equipo *" name="nombre" {...ef} />
          <EquipoField label="Categoría *" name="categoriaId" {...ef}>
            <select {...register('categoriaId')} className="input">
              <option value="">Seleccionar...</option>
              {(categorias ?? []).map((c: { id: string; nombre: string }) => <option key={c.id} value={c.id}>{c.nombre}</option>)}
            </select>
          </EquipoField>
          <EquipoField label="Condición" name="condicion" {...ef}>
            <select {...register('condicion')} className="input">
              {['NUEVO', 'BUENO', 'REGULAR', 'MALO', 'DADO_DE_BAJA'].map(c => <option key={c} value={c}>{c}</option>)}
            </select>
          </EquipoField>
          <EquipoField label="Marca" name="marca" {...ef} />
          <EquipoField label="Modelo" name="modelo" {...ef} />
          <EquipoField label="N° de Serie" name="numeroSerie" {...ef} />
          <EquipoField label="Ubicación" name="ubicacionId" {...ef}>
            <select {...register('ubicacionId')} className="input">
              <option value="">Sin ubicación</option>
              {(ubicaciones ?? []).map((u: { id: string; nombre: string }) => <option key={u.id} value={u.id}>{u.nombre}</option>)}
            </select>
          </EquipoField>
          <EquipoField label="Responsable" name="responsableId" {...ef}>
            <select {...register('responsableId')} className="input">
              <option value="">Sin responsable</option>
              {(usuarios ?? []).map((u: { id: string; nombres: string; apellidos: string }) => <option key={u.id} value={u.id}>{u.nombres} {u.apellidos}</option>)}
            </select>
          </EquipoField>
          <EquipoField label="Proveedor" name="proveedorId" {...ef}>
            <select {...register('proveedorId')} className="input">
              <option value="">Sin proveedor</option>
              {(proveedores ?? []).map((p: { id: string; nombre: string }) => <option key={p.id} value={p.id}>{p.nombre}</option>)}
            </select>
          </EquipoField>
          <EquipoField label="Fecha Adquisición" name="fechaAdquisicion" type="date" {...ef} />
          <EquipoField label="Valor Adquisición (S/)" name="valorAdquisicion" type="number" {...ef} />
          <EquipoField label="Inicio Garantía" name="garantiaInicio" type="date" {...ef} />
          <EquipoField label="Fin Garantía" name="garantiaFin" type="date" {...ef} />
          <EquipoField label="Vida Útil (meses)" name="vidaUtilMeses" type="number" {...ef} />
        </div>
        <EquipoField label="Observaciones" name="observaciones" {...ef}>
          <textarea {...register('observaciones')} className="input" rows={3} />
        </EquipoField>
        <div className="flex gap-3 pt-2">
          <button type="button" onClick={() => navigate('/equipos')} className="btn-secondary">Cancelar</button>
          <button type="submit" disabled={mutation.isPending} className="btn-primary">
            {mutation.isPending ? 'Guardando...' : 'Guardar Equipo'}
          </button>
        </div>
      </form>
    </div>
  );
}
