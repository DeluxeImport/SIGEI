import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Edit } from 'lucide-react';
import { api } from '@/lib/api';
import { fmt, estadoEquipoBadge, estadoEquipoLabel } from '@/lib/utils';
import type { Equipo, EstadoEquipo } from '@/types';
import toast from 'react-hot-toast';

export default function EquipoDetallePage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const qc = useQueryClient();

  const { data: equipo, isLoading } = useQuery({
    queryKey: ['equipo', id],
    queryFn: () => api.get<{ data: Equipo }>(`/equipos/${id}`).then(r => r.data.data),
  });

  const cambiarEstado = useMutation({
    mutationFn: ({ estado, comentario }: { estado: EstadoEquipo; comentario?: string }) =>
      api.patch(`/equipos/${id}/estado`, { estado, comentario }),
    onSuccess: () => { toast.success('Estado actualizado'); qc.invalidateQueries({ queryKey: ['equipo', id] }); },
    onError: () => toast.error('Transición de estado no permitida'),
  });

  if (isLoading) return <div className="text-center py-20 text-gray-400">Cargando...</div>;
  if (!equipo) return <div className="text-center py-20 text-red-500">Equipo no encontrado</div>;

  const hist = (equipo as unknown as { historial?: unknown[] }).historial ?? [];
  const tickets = (equipo as unknown as { tickets?: unknown[] }).tickets ?? [];

  return (
    <div className="space-y-5 max-w-5xl">
      <div className="flex items-center gap-3">
        <button onClick={() => navigate('/equipos')} className="btn-ghost btn-sm"><ArrowLeft size={16} />Volver</button>
        <div className="flex-1">
          <h1 className="text-xl font-bold text-gray-900">{equipo.nombre}</h1>
          <p className="text-sm text-gray-400 font-mono">{equipo.codigoInventario}</p>
        </div>
        <span className={estadoEquipoBadge[equipo.estado]}>{estadoEquipoLabel[equipo.estado]}</span>
        <button onClick={() => navigate(`/equipos/${id}/editar`)} className="btn-secondary btn-sm"><Edit size={14} />Editar</button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Datos principales */}
        <div className="lg:col-span-2 card card-body">
          <h2 className="font-semibold text-gray-800 mb-4">Ficha del Equipo</h2>
          <div className="grid grid-cols-2 gap-x-8 gap-y-3 text-sm">
            {[
              ['Categoría', equipo.categoria.nombre],
              ['Marca', equipo.marca || '—'],
              ['Modelo', equipo.modelo || '—'],
              ['N° Serie', equipo.numeroSerie || '—'],
              ['Condición', equipo.condicion],
              ['Ubicación', equipo.ubicacion?.nombre || '—'],
              ['Responsable', equipo.responsable ? `${equipo.responsable.nombres} ${equipo.responsable.apellidos}` : '—'],
              ['Proveedor', equipo.proveedor?.nombre || '—'],
              ['Adquisición', fmt.date(equipo.fechaAdquisicion)],
              ['Valor', fmt.currency(equipo.valorAdquisicion)],
              ['Garantía inicio', fmt.date(equipo.garantiaInicio)],
              ['Garantía fin', fmt.date(equipo.garantiaFin)],
              ['Vida útil', equipo.vidaUtilMeses ? `${equipo.vidaUtilMeses} meses` : '—'],
              ['Código QR', equipo.codigoQR || '—'],
            ].map(([k, v]) => (
              <div key={k}>
                <span className="text-xs text-gray-400 uppercase tracking-wide">{k}</span>
                <p className="font-medium text-gray-800">{v}</p>
              </div>
            ))}
          </div>
          {equipo.observaciones && (
            <div className="mt-4 pt-4 border-t border-gray-100">
              <span className="text-xs text-gray-400 uppercase">Observaciones</span>
              <p className="text-sm text-gray-700 mt-1">{equipo.observaciones}</p>
            </div>
          )}
        </div>

        {/* Cambiar estado */}
        <div className="card card-body">
          <h2 className="font-semibold text-gray-800 mb-4">Cambiar Estado</h2>
          <div className="space-y-2">
            {(['ACTIVO', 'INACTIVO', 'EN_REPARACION'] as EstadoEquipo[]).map(e => (
              <button
                key={e}
                disabled={e === equipo.estado || cambiarEstado.isPending}
                onClick={() => cambiarEstado.mutate({ estado: e })}
                className={`w-full btn ${e === equipo.estado ? 'btn-secondary opacity-50 cursor-default' : 'btn-ghost border border-gray-200'}`}
              >
                {estadoEquipoLabel[e]}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Historial */}
      {hist.length > 0 && (
        <div className="card">
          <div className="card-header"><h2 className="font-semibold text-gray-800">Historial</h2></div>
          <div className="divide-y divide-gray-100">
            {(hist as Array<{ id: string; tipoEvento: string; estadoAnterior?: string; estadoNuevo?: string; comentario?: string; createdAt: string; usuario?: { nombres: string; apellidos: string } }>).map(h => (
              <div key={h.id} className="px-6 py-3 flex items-start gap-4 text-sm">
                <span className="text-xs text-gray-400 font-mono whitespace-nowrap">{fmt.datetime(h.createdAt)}</span>
                <div>
                  <span className="font-medium text-gray-700">{h.tipoEvento.replace('_', ' ')}</span>
                  {h.estadoAnterior && h.estadoNuevo && <span className="text-gray-500"> — {h.estadoAnterior} → {h.estadoNuevo}</span>}
                  {h.comentario && <p className="text-gray-500">{h.comentario}</p>}
                  {h.usuario && <p className="text-xs text-gray-400">{h.usuario.nombres} {h.usuario.apellidos}</p>}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Tickets vinculados */}
      {tickets.length > 0 && (
        <div className="card">
          <div className="card-header"><h2 className="font-semibold text-gray-800">Tickets Vinculados</h2></div>
          <div className="divide-y divide-gray-100">
            {(tickets as Array<{ id: string; codigo: string; titulo: string; estado: string; prioridad: string; createdAt: string }>).map(t => (
              <div key={t.id} className="px-6 py-3 flex items-center justify-between text-sm">
                <div>
                  <span className="font-mono text-xs text-primary font-semibold">{t.codigo}</span>
                  <span className="ml-2 text-gray-700">{t.titulo}</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xs text-gray-400">{fmt.date(t.createdAt)}</span>
                  <button onClick={() => navigate(`/tickets/${t.id}`)} className="text-primary text-xs hover:underline">Ver</button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
