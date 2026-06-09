import { useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useForm, FieldErrors } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft } from 'lucide-react';
import { AxiosError } from 'axios';
import { api } from '@/lib/api';
import toast from 'react-hot-toast';
import type { Equipo, Paginated } from '@/types';

const schema = z.object({
  equipoId: z.string().min(1, 'Requerido'),
  tipo: z.string().min(1, 'Requerido'),
  titulo: z.string().min(3, 'Mínimo 3 caracteres'),
  descripcion: z.string().optional(),
  prioridad: z.string().min(1, 'Requerido'),
  slaId: z.string().optional(),
});
type FormData = z.infer<typeof schema>;

interface TFProps {
  label: string; name: keyof FormData; required?: boolean;
  children?: React.ReactNode; errors: FieldErrors<FormData>;
}
function TicketField({ label, name, required, children, errors }: Readonly<TFProps>) {
  return (
    <div>
      <label htmlFor={`tf-${name}`} className="label">
        {label}{required && <span className="text-red-500 ml-1">*</span>}
      </label>
      {children}
      {errors[name] && <p className="field-error">{errors[name]?.message as string}</p>}
    </div>
  );
}

export default function TicketFormPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const qc = useQueryClient();

  const defaultEquipoId = searchParams.get('equipoId') ?? '';

  const { data: equiposData } = useQuery({
    queryKey: ['equipos-select'],
    queryFn: () => api.get<{ data: Paginated<Equipo> }>('/equipos', { params: { pageSize: 200 } }).then(r => r.data.data.data),
  });

  const { data: slas } = useQuery({
    queryKey: ['slas'],
    queryFn: () => api.get('/slas').then(r => r.data.data).catch(() => []),
  });

  const { register, handleSubmit, reset, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { equipoId: defaultEquipoId, prioridad: 'MEDIA', tipo: 'INCIDENCIA' },
  });

  useEffect(() => {
    if (defaultEquipoId) reset(prev => ({ ...prev, equipoId: defaultEquipoId }));
  }, [defaultEquipoId, reset]);

  const mutation = useMutation({
    mutationFn: (data: FormData) => api.post('/tickets', { ...data, slaId: data.slaId || undefined }),
    onSuccess: (res) => {
      toast.success('Ticket creado');
      qc.invalidateQueries({ queryKey: ['tickets'] });
      navigate(`/tickets/${res.data.data.id}`);
    },
    onError: (err: AxiosError<{ message: string | string[] }>) => {
      const msg = err.response?.data?.message;
      toast.error(Array.isArray(msg) ? msg[0] : (msg ?? 'Error al crear ticket'));
    },
  });

  const tf = { errors };

  return (
    <div className="max-w-2xl space-y-5">
      <div className="flex items-center gap-3">
        <button onClick={() => navigate(-1)} className="btn-ghost btn-sm"><ArrowLeft size={16} />Volver</button>
        <h1 className="text-xl font-bold text-gray-900">Nuevo Ticket</h1>
      </div>

      <form onSubmit={handleSubmit(d => mutation.mutate(d))} className="card card-body space-y-4">
        <TicketField label="Equipo" name="equipoId" required {...tf}>
          <select id="tf-equipoId" {...register('equipoId')} className="input">
            <option value="">Seleccionar equipo...</option>
            {(equiposData ?? []).map(e => (
              <option key={e.id} value={e.id}>{e.nombre} — {e.codigoInventario}</option>
            ))}
          </select>
        </TicketField>

        <div className="grid grid-cols-2 gap-4">
          <TicketField label="Tipo" name="tipo" required {...tf}>
            <select id="tf-tipo" {...register('tipo')} className="input">
              {[
                ['INCIDENCIA', 'Incidencia'],
                ['MANT_PREVENTIVO', 'Mantenimiento Preventivo'],
                ['REPARACION', 'Reparación'],
                ['TRASLADO', 'Traslado'],
                ['BAJA', 'Baja'],
              ].map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>
          </TicketField>

          <TicketField label="Prioridad" name="prioridad" required {...tf}>
            <select id="tf-prioridad" {...register('prioridad')} className="input">
              <option value="BAJA">Baja</option>
              <option value="MEDIA">Media</option>
              <option value="ALTA">Alta</option>
              <option value="CRITICA">Crítica</option>
            </select>
          </TicketField>
        </div>

        <TicketField label="Título" name="titulo" required {...tf}>
          <input id="tf-titulo" {...register('titulo')} className="input" placeholder="Describe brevemente el problema..." />
        </TicketField>

        <TicketField label="Descripción" name="descripcion" {...tf}>
          <textarea id="tf-descripcion" {...register('descripcion')} className="input" rows={4} placeholder="Detalla el problema, pasos para reproducir, etc." />
        </TicketField>

        {slas && (slas as { id: string; nombre: string }[]).length > 0 && (
          <TicketField label="SLA" name="slaId" {...tf}>
            <select id="tf-slaId" {...register('slaId')} className="input">
              <option value="">Sin SLA específico</option>
              {(slas as { id: string; nombre: string; tiempoResolucionHoras: number }[]).map(s => (
                <option key={s.id} value={s.id}>{s.nombre} ({s.tiempoResolucionHoras}h resolución)</option>
              ))}
            </select>
          </TicketField>
        )}

        <div className="flex gap-3 pt-2">
          <button type="button" onClick={() => navigate(-1)} className="btn-secondary">Cancelar</button>
          <button type="submit" disabled={mutation.isPending} className="btn-primary">
            {mutation.isPending ? 'Creando...' : 'Crear Ticket'}
          </button>
        </div>
      </form>
    </div>
  );
}
