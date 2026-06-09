export type EstadoEquipo = 'ACTIVO' | 'INACTIVO' | 'EN_REPARACION';
export type CondicionEquipo = 'NUEVO' | 'BUENO' | 'REGULAR' | 'MALO' | 'DADO_DE_BAJA';
export type TipoTicket = 'INCIDENCIA' | 'MANT_PREVENTIVO' | 'REPARACION' | 'TRASLADO' | 'BAJA';
export type PrioridadTicket = 'BAJA' | 'MEDIA' | 'ALTA' | 'CRITICA';
export type EstadoTicket = 'ABIERTO' | 'ASIGNADO' | 'EN_PROCESO' | 'EN_ESPERA' | 'RESUELTO' | 'CERRADO' | 'RECHAZADO';
export type TipoUbicacion = 'SEDE' | 'PISO' | 'AREA';
export type FrecuenciaMantenimiento = 'SEMANAL' | 'MENSUAL' | 'TRIMESTRAL' | 'SEMESTRAL' | 'ANUAL' | 'PERSONALIZADA';

export interface User {
  id: string;
  nombres: string;
  apellidos: string;
  email: string;
  telefono?: string;
  activo: boolean;
  twoFactorEnabled: boolean;
  ultimoAcceso?: string;
  createdAt: string;
  rol: { id: string; nombre: string };
  area?: { id: string; nombre: string };
}

export interface Rol {
  id: string;
  nombre: string;
  descripcion?: string;
  permisos: { permiso: Permiso }[];
}

export interface Permiso { id: string; codigo: string; descripcion?: string; }

export interface Categoria { id: string; nombre: string; descripcion?: string; parentId?: string; parent?: Categoria; hijos?: Categoria[]; }
export interface Ubicacion { id: string; nombre: string; tipo: TipoUbicacion; parentId?: string; direccion?: string; hijos?: Ubicacion[]; }
export interface Proveedor { id: string; nombre: string; ruc?: string; contacto?: string; telefono?: string; email?: string; }

export interface Equipo {
  id: string;
  codigoInventario: string;
  nombre: string;
  descripcion?: string;
  marca?: string;
  modelo?: string;
  numeroSerie?: string;
  estado: EstadoEquipo;
  condicion: CondicionEquipo;
  valorAdquisicion?: number;
  moneda: string;
  garantiaInicio?: string;
  garantiaFin?: string;
  vidaUtilMeses?: number;
  codigoQR?: string;
  fotoUrl?: string;
  observaciones?: string;
  fechaAdquisicion?: string;
  fechaBaja?: string;
  motivoBaja?: string;
  createdAt: string;
  updatedAt: string;
  categoria: { id: string; nombre: string };
  ubicacion?: { id: string; nombre: string };
  responsable?: { id: string; nombres: string; apellidos: string; email: string };
  proveedor?: { id: string; nombre: string };
}

export interface Ticket {
  id: string;
  codigo: string;
  tipo: TipoTicket;
  titulo: string;
  descripcion?: string;
  prioridad: PrioridadTicket;
  estado: EstadoTicket;
  costo?: number;
  solucion?: string;
  fechaLimite?: string;
  fechaAsignacion?: string;
  fechaResolucion?: string;
  fechaCierre?: string;
  createdAt: string;
  updatedAt: string;
  equipo: { id: string; nombre: string; codigoInventario: string };
  solicitante: { id: string; nombres: string; apellidos: string; email: string };
  tecnico?: { id: string; nombres: string; apellidos: string; email: string };
  sla?: { id: string; nombre: string; tiempoResolucionHoras: number };
  comentarios?: TicketComentario[];
}

export interface TicketComentario {
  id: string;
  mensaje: string;
  esInterno: boolean;
  createdAt: string;
  usuario: { id: string; nombres: string; apellidos: string };
}

export interface HistorialEquipo {
  id: string;
  tipoEvento: string;
  estadoAnterior?: string;
  estadoNuevo?: string;
  ubicacionAnterior?: string;
  ubicacionNueva?: string;
  comentario?: string;
  createdAt: string;
  usuario?: { id: string; nombres: string; apellidos: string };
}

export interface MantenimientoProgramado {
  id: string;
  nombre: string;
  descripcion?: string;
  frecuencia: FrecuenciaMantenimiento;
  intervaloDias?: number;
  proximaFecha: string;
  ultimaEjecucion?: string;
  activo: boolean;
  generaTicketAutomatico: boolean;
  equipo?: { id: string; nombre: string; codigoInventario: string };
  categoria?: { id: string; nombre: string };
}

export interface Notificacion {
  id: string;
  tipo: string;
  titulo: string;
  mensaje: string;
  leida: boolean;
  entidad?: string;
  entidadId?: string;
  createdAt: string;
}

export interface ApiResponse<T> { ok: boolean; data: T; message?: string; }
export interface Paginated<T> { data: T[]; meta: { total: number; page: number; pageSize: number; totalPages: number }; }

export interface AuthTokens { accessToken: string; refreshToken: string; tokenType: string; }
