import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { format, formatDistanceToNow } from 'date-fns';
import { es } from 'date-fns/locale/es';
import type { EstadoEquipo, EstadoTicket, PrioridadTicket } from '@/types';

export const cn = (...inputs: ClassValue[]) => twMerge(clsx(inputs));

export const fmt = {
  date: (d?: string | Date | null) => d ? format(new Date(d), 'dd/MM/yyyy', { locale: es }) : '—',
  datetime: (d?: string | Date | null) => d ? format(new Date(d), 'dd/MM/yyyy HH:mm', { locale: es }) : '—',
  relative: (d?: string | Date | null) => d ? formatDistanceToNow(new Date(d), { addSuffix: true, locale: es }) : '—',
  currency: (v?: number | null) => v != null ? `S/ ${Number(v).toLocaleString('es-PE', { minimumFractionDigits: 2 })}` : '—',
};

export const estadoEquipoLabel: Record<EstadoEquipo, string> = {
  ACTIVO: 'Activo',
  INACTIVO: 'Inactivo',
  EN_REPARACION: 'En Reparación',
};

export const estadoEquipoBadge: Record<EstadoEquipo, string> = {
  ACTIVO: 'badge-activo',
  INACTIVO: 'badge-inactivo',
  EN_REPARACION: 'badge-reparacion',
};

export const estadoTicketLabel: Record<EstadoTicket, string> = {
  ABIERTO: 'Abierto', ASIGNADO: 'Asignado', EN_PROCESO: 'En Proceso',
  EN_ESPERA: 'En Espera', RESUELTO: 'Resuelto', CERRADO: 'Cerrado', RECHAZADO: 'Rechazado',
};

export const estadoTicketBadge: Record<EstadoTicket, string> = {
  ABIERTO: 'badge-abierto', ASIGNADO: 'badge-asignado', EN_PROCESO: 'badge-en-proceso',
  EN_ESPERA: 'badge-en-espera', RESUELTO: 'badge-resuelto', CERRADO: 'badge-cerrado', RECHAZADO: 'badge-rechazado',
};

export const prioridadLabel: Record<PrioridadTicket, string> = {
  BAJA: 'Baja', MEDIA: 'Media', ALTA: 'Alta', CRITICA: 'Crítica',
};

export const prioridadBadge: Record<PrioridadTicket, string> = {
  BAJA: 'badge-baja', MEDIA: 'badge-media', ALTA: 'badge-alta', CRITICA: 'badge-critica',
};
