import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Bell, BellOff, CheckCheck } from 'lucide-react';
import { api } from '@/lib/api';
import { fmt } from '@/lib/utils';
import { useNavigate } from 'react-router-dom';
import type { Notificacion } from '@/types';
import toast from 'react-hot-toast';

const TIPO_ICON: Record<string, string> = {
  TICKET_CREADO: '🎫',
  TICKET_ASIGNADO: '👤',
  TICKET_COMENTARIO: '💬',
  TICKET_RESUELTO: '✅',
  TICKET_CERRADO: '🔒',
  SLA_INCUMPLIDO: '⚠️',
  MANTENIMIENTO_PROXIMO: '🔧',
  GARANTIA_POR_VENCER: '📅',
};

function rutaEntidad(entidad?: string, entidadId?: string): string | null {
  if (!entidad || !entidadId) return null;
  const rutas: Record<string, string> = {
    Ticket: `/tickets/${entidadId}`,
    Equipo: `/equipos/${entidadId}`,
    MantenimientoProgramado: `/mantenimiento`,
  };
  return rutas[entidad] ?? null;
}

export default function NotificacionesPage() {
  const qc = useQueryClient();
  const navigate = useNavigate();

  const { data: notificaciones, isLoading } = useQuery({
    queryKey: ['notificaciones'],
    queryFn: () => api.get<{ data: { data: Notificacion[] } }>('/notificaciones').then(r => r.data.data.data),
  });

  const marcarLeida = useMutation({
    mutationFn: (id: string) => api.patch(`/notificaciones/${id}/leer`, {}),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['notificaciones'] }),
  });

  const marcarTodas = useMutation({
    mutationFn: () => api.patch('/notificaciones/leer-todas', {}),
    onSuccess: () => { toast.success('Todas marcadas como leídas'); qc.invalidateQueries({ queryKey: ['notificaciones'] }); },
    onError: () => toast.error('Error'),
  });

  const noLeidas = (notificaciones ?? []).filter(n => !n.leida).length;

  const handleClick = (n: Notificacion) => {
    if (!n.leida) marcarLeida.mutate(n.id);
    const ruta = rutaEntidad(n.entidad, n.entidadId);
    if (ruta) navigate(ruta);
  };

  return (
    <div className="space-y-5 max-w-3xl">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="relative">
            <div className="w-10 h-10 bg-blue-50 rounded-xl flex items-center justify-center">
              <Bell size={20} className="text-blue-600" />
            </div>
            {noLeidas > 0 && (
              <span className="absolute -top-1 -right-1 w-5 h-5 bg-red-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center">
                {noLeidas > 9 ? '9+' : noLeidas}
              </span>
            )}
          </div>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Notificaciones</h1>
            <p className="text-sm text-gray-500">{noLeidas > 0 ? `${noLeidas} sin leer` : 'Todo al día'}</p>
          </div>
        </div>
        {noLeidas > 0 && (
          <button onClick={() => marcarTodas.mutate()} disabled={marcarTodas.isPending} className="btn-secondary btn-sm">
            <CheckCheck size={14} />Marcar todas como leídas
          </button>
        )}
      </div>

      {isLoading && <div className="text-center py-20 text-gray-400">Cargando...</div>}

      {!isLoading && (notificaciones ?? []).length === 0 && (
        <div className="text-center py-20">
          <BellOff size={48} className="mx-auto mb-3 text-gray-200" />
          <p className="text-gray-400">No tienes notificaciones</p>
        </div>
      )}

      <div className="space-y-1">
        {(notificaciones ?? []).map(n => {
          const ruta = rutaEntidad(n.entidad, n.entidadId);
          return (
            <button
              key={n.id}
              type="button"
              onClick={() => handleClick(n)}
              className={`card p-4 flex items-start gap-3 transition-all w-full text-left ${n.leida ? 'hover:bg-gray-50' : 'border-blue-200 bg-blue-50/30'} ${ruta ? 'cursor-pointer' : ''}`}
            >
              <div className={`w-9 h-9 rounded-lg flex items-center justify-center text-lg flex-shrink-0 ${n.leida ? 'bg-gray-100' : 'bg-blue-100'}`}>
                {TIPO_ICON[n.tipo] ?? '🔔'}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-start justify-between gap-2">
                  <p className={`text-sm ${n.leida ? 'font-medium text-gray-700' : 'font-semibold text-gray-900'}`}>
                    {n.titulo}
                  </p>
                  <span className="text-xs text-gray-400 whitespace-nowrap flex-shrink-0">{fmt.relative(n.createdAt)}</span>
                </div>
                <p className="text-xs text-gray-500 mt-0.5">{n.mensaje}</p>
                {ruta && <p className="text-xs text-primary mt-1">Ver detalle →</p>}
              </div>
              {!n.leida && (
                <div className="w-2 h-2 bg-blue-500 rounded-full flex-shrink-0 mt-1.5" />
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
