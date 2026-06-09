import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Send, Lock, Unlock, UserCheck } from 'lucide-react';
import { api } from '@/lib/api';
import { fmt, estadoTicketBadge, estadoTicketLabel, prioridadBadge, prioridadLabel } from '@/lib/utils';
import type { Ticket, EstadoTicket, User, Paginated } from '@/types';
import toast from 'react-hot-toast';

const TRANSICIONES: Record<EstadoTicket, EstadoTicket[]> = {
  ABIERTO: ['ASIGNADO', 'RECHAZADO'],
  ASIGNADO: ['EN_PROCESO', 'RECHAZADO'],
  EN_PROCESO: ['EN_ESPERA', 'RESUELTO'],
  EN_ESPERA: ['EN_PROCESO'],
  RESUELTO: ['CERRADO', 'ABIERTO'],
  CERRADO: [],
  RECHAZADO: [],
};

const estadoLabel: Record<EstadoTicket, string> = {
  ABIERTO: 'Abrir', ASIGNADO: 'Asignar', EN_PROCESO: 'Iniciar proceso',
  EN_ESPERA: 'Poner en espera', RESUELTO: 'Marcar resuelto',
  CERRADO: 'Cerrar', RECHAZADO: 'Rechazar',
};

export default function TicketDetallePage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const qc = useQueryClient();

  const [comentario, setComentario] = useState('');
  const [esInterno, setEsInterno] = useState(false);
  const [showAsignar, setShowAsignar] = useState(false);
  const [tecnicoId, setTecnicoId] = useState('');
  const [showCierre, setShowCierre] = useState(false);
  const [costo, setCosto] = useState('');
  const [solucion, setSolucion] = useState('');

  const { data: ticket, isLoading } = useQuery({
    queryKey: ['ticket', id],
    queryFn: () => api.get<{ data: Ticket }>(`/tickets/${id}`).then(r => r.data.data),
  });

  const { data: tecnicos } = useQuery({
    queryKey: ['tecnicos'],
    queryFn: () => api.get<{ data: Paginated<User> }>('/usuarios', { params: { pageSize: 100 } }).then(r => r.data.data.data),
    enabled: showAsignar,
  });

  const cambiarEstado = useMutation({
    mutationFn: (body: { estado: EstadoTicket; comentario?: string; costo?: number; solucion?: string }) =>
      api.patch(`/tickets/${id}/estado`, body),
    onSuccess: () => { toast.success('Estado actualizado'); qc.invalidateQueries({ queryKey: ['ticket', id] }); setShowCierre(false); },
    onError: () => toast.error('Error al cambiar estado'),
  });

  const asignar = useMutation({
    mutationFn: () => api.patch(`/tickets/${id}/asignar`, { tecnicoId }),
    onSuccess: () => { toast.success('Técnico asignado'); qc.invalidateQueries({ queryKey: ['ticket', id] }); setShowAsignar(false); },
    onError: () => toast.error('Error al asignar'),
  });

  const agregarComentario = useMutation({
    mutationFn: () => api.post(`/tickets/${id}/comentarios`, { mensaje: comentario, esInterno }),
    onSuccess: () => { toast.success('Comentario agregado'); qc.invalidateQueries({ queryKey: ['ticket', id] }); setComentario(''); },
    onError: () => toast.error('Error al comentar'),
  });

  if (isLoading) return <div className="text-center py-20 text-gray-400">Cargando...</div>;
  if (!ticket) return <div className="text-center py-20 text-red-500">Ticket no encontrado</div>;

  const transiciones = TRANSICIONES[ticket.estado] ?? [];

  return (
    <div className="space-y-5 max-w-5xl">
      <div className="flex items-center gap-3">
        <button onClick={() => navigate('/tickets')} className="btn-ghost btn-sm"><ArrowLeft size={16} />Volver</button>
        <div className="flex-1">
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-bold text-gray-900 font-mono">{ticket.codigo}</h1>
            <span className={estadoTicketBadge[ticket.estado]}>{estadoTicketLabel[ticket.estado]}</span>
            <span className={prioridadBadge[ticket.prioridad]}>{prioridadLabel[ticket.prioridad]}</span>
          </div>
          <p className="text-gray-600 text-sm mt-0.5">{ticket.titulo}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Info principal */}
        <div className="lg:col-span-2 space-y-4">
          <div className="card card-body">
            <h2 className="font-semibold text-gray-800 mb-4">Detalle</h2>
            <div className="grid grid-cols-2 gap-x-8 gap-y-3 text-sm">
              {[
                ['Equipo', `${ticket.equipo.nombre} (${ticket.equipo.codigoInventario})`],
                ['Tipo', ticket.tipo.replace(/_/g, ' ')],
                ['Solicitante', `${ticket.solicitante.nombres} ${ticket.solicitante.apellidos}`],
                ['Técnico', ticket.tecnico ? `${ticket.tecnico.nombres} ${ticket.tecnico.apellidos}` : '—'],
                ['SLA', ticket.sla?.nombre ?? '—'],
                ['Fecha límite', fmt.datetime(ticket.fechaLimite)],
                ['Fecha asignación', fmt.datetime(ticket.fechaAsignacion)],
                ['Fecha resolución', fmt.datetime(ticket.fechaResolucion)],
                ['Costo', ticket.costo != null ? `S/ ${ticket.costo}` : '—'],
                ['Creado', fmt.datetime(ticket.createdAt)],
              ].map(([k, v]) => (
                <div key={k}>
                  <span className="text-xs text-gray-400 uppercase tracking-wide">{k}</span>
                  <p className="font-medium text-gray-800">{v}</p>
                </div>
              ))}
            </div>
            {ticket.descripcion && (
              <div className="mt-4 pt-4 border-t border-gray-100">
                <span className="text-xs text-gray-400 uppercase">Descripción</span>
                <p className="text-sm text-gray-700 mt-1 whitespace-pre-wrap">{ticket.descripcion}</p>
              </div>
            )}
            {ticket.solucion && (
              <div className="mt-4 pt-4 border-t border-gray-100 bg-green-50 rounded-lg p-3">
                <span className="text-xs text-green-700 uppercase font-semibold">Solución</span>
                <p className="text-sm text-green-800 mt-1 whitespace-pre-wrap">{ticket.solucion}</p>
              </div>
            )}
          </div>

          {/* Comentarios */}
          <div className="card">
            <div className="card-header">
              <h2 className="font-semibold text-gray-800">Bitácora</h2>
            </div>
            <div className="divide-y divide-gray-100 max-h-80 overflow-y-auto">
              {(!ticket.comentarios || ticket.comentarios.length === 0) && (
                <p className="px-6 py-8 text-center text-gray-400 text-sm">Sin comentarios aún</p>
              )}
              {ticket.comentarios?.map(c => (
                <div key={c.id} className={`px-6 py-3 ${c.esInterno ? 'bg-amber-50' : ''}`}>
                  <div className="flex items-center gap-2 mb-1">
                    <span className="font-medium text-sm text-gray-800">{c.usuario.nombres} {c.usuario.apellidos}</span>
                    {c.esInterno && <span className="text-[10px] bg-amber-100 text-amber-700 px-1.5 py-0.5 rounded font-semibold">INTERNO</span>}
                    <span className="text-xs text-gray-400 ml-auto">{fmt.relative(c.createdAt)}</span>
                  </div>
                  <p className="text-sm text-gray-700 whitespace-pre-wrap">{c.mensaje}</p>
                </div>
              ))}
            </div>
            {ticket.estado !== 'CERRADO' && ticket.estado !== 'RECHAZADO' && (
              <div className="p-4 border-t border-gray-100">
                <textarea
                  value={comentario}
                  onChange={e => setComentario(e.target.value)}
                  className="input text-sm"
                  rows={2}
                  placeholder="Escribe un comentario..."
                />
                <div className="flex items-center justify-between mt-2">
                  <button
                    type="button"
                    onClick={() => setEsInterno(v => !v)}
                    className={`btn-sm flex items-center gap-1.5 ${esInterno ? 'btn-secondary text-amber-600' : 'btn-ghost'}`}
                  >
                    {esInterno ? <Lock size={13} /> : <Unlock size={13} />}
                    {esInterno ? 'Nota interna' : 'Comentario público'}
                  </button>
                  <button
                    onClick={() => comentario.trim() && agregarComentario.mutate()}
                    disabled={!comentario.trim() || agregarComentario.isPending}
                    className="btn-primary btn-sm"
                  >
                    <Send size={13} />Enviar
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Acciones */}
        <div className="space-y-4">
          {transiciones.length > 0 && (
            <div className="card card-body">
              <h2 className="font-semibold text-gray-800 mb-3">Acciones</h2>
              <div className="space-y-2">
                {transiciones.map(siguiente => (
                  <button
                    key={siguiente}
                    onClick={() => {
                      if (siguiente === 'RESUELTO') { setShowCierre(true); return; }
                      cambiarEstado.mutate({ estado: siguiente });
                    }}
                    disabled={cambiarEstado.isPending}
                    className={`w-full btn text-sm ${siguiente === 'RECHAZADO' ? 'btn-danger' : 'btn-secondary'}`}
                  >
                    {estadoLabel[siguiente]}
                  </button>
                ))}
              </div>

              {ticket.estado === 'ABIERTO' && (
                <button onClick={() => setShowAsignar(v => !v)} className="w-full btn btn-ghost border border-gray-200 mt-2 text-sm">
                  <UserCheck size={14} />Asignar técnico
                </button>
              )}
            </div>
          )}

          {showAsignar && (
            <div className="card card-body space-y-3">
              <h3 className="font-semibold text-gray-800 text-sm">Asignar técnico</h3>
              <select className="input text-sm" value={tecnicoId} onChange={e => setTecnicoId(e.target.value)}>
                <option value="">Seleccionar...</option>
                {(tecnicos ?? []).map(u => <option key={u.id} value={u.id}>{u.nombres} {u.apellidos}</option>)}
              </select>
              <button onClick={() => tecnicoId && asignar.mutate()} disabled={!tecnicoId || asignar.isPending} className="btn-primary w-full btn-sm">
                {asignar.isPending ? 'Asignando...' : 'Confirmar asignación'}
              </button>
            </div>
          )}

          {showCierre && (
            <div className="card card-body space-y-3">
              <h3 className="font-semibold text-gray-800 text-sm">Resolver ticket</h3>
              <div>
                <label htmlFor="tk-solucion" className="label text-xs">Solución *</label>
                <textarea id="tk-solucion" value={solucion} onChange={e => setSolucion(e.target.value)} className="input text-sm" rows={3} placeholder="Describe la solución aplicada..." />
              </div>
              <div>
                <label htmlFor="tk-costo" className="label text-xs">Costo (S/)</label>
                <input id="tk-costo" type="number" value={costo} onChange={e => setCosto(e.target.value)} className="input text-sm" placeholder="0.00" min="0" step="0.01" />
              </div>
              <div className="flex gap-2">
                <button onClick={() => setShowCierre(false)} className="btn-ghost btn-sm flex-1">Cancelar</button>
                <button
                  onClick={() => solucion.trim() && cambiarEstado.mutate({ estado: 'RESUELTO', solucion, costo: costo ? Number(costo) : undefined })}
                  disabled={!solucion.trim() || cambiarEstado.isPending}
                  className="btn-primary btn-sm flex-1"
                >Resolver</button>
              </div>
            </div>
          )}

          {/* Info del equipo */}
          <div className="card card-body text-sm space-y-1">
            <h3 className="font-semibold text-gray-700 text-xs uppercase tracking-wide mb-2">Equipo</h3>
            <p className="font-medium text-gray-800">{ticket.equipo.nombre}</p>
            <p className="font-mono text-xs text-primary">{ticket.equipo.codigoInventario}</p>
            <button onClick={() => navigate(`/equipos/${ticket.equipo.id}`)} className="text-xs text-primary hover:underline mt-1">Ver ficha del equipo →</button>
          </div>
        </div>
      </div>
    </div>
  );
}
