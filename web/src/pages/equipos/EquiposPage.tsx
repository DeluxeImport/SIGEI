import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Plus, Search, Download } from 'lucide-react';
import { api } from '@/lib/api';
import { fmt, estadoEquipoBadge, estadoEquipoLabel } from '@/lib/utils';
import type { Equipo, Paginated } from '@/types';

export default function EquiposPage() {
  const navigate = useNavigate();
  const [q, setQ] = useState('');
  const [estado, setEstado] = useState('');
  const [page, setPage] = useState(1);

  const { data, isLoading } = useQuery({
    queryKey: ['equipos', { q, estado, page }],
    queryFn: () => api.get<{ data: Paginated<Equipo> }>('/equipos', { params: { q, estado, page, pageSize: 20 } }).then(r => r.data.data),
  });

  const exportar = () => {
    globalThis.open(`${import.meta.env.VITE_API_URL || ''}/api/v1/reportes/equipos/excel?estado=${estado}`, '_blank');
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Inventario de Equipos</h1>
          <p className="text-sm text-gray-500">{data?.meta.total ?? 0} equipos registrados</p>
        </div>
        <div className="flex gap-2">
          <button onClick={exportar} className="btn-secondary"><Download size={16} />Excel</button>
          <button onClick={() => navigate('/equipos/nuevo')} className="btn-primary"><Plus size={16} />Nuevo Equipo</button>
        </div>
      </div>

      {/* Filtros */}
      <div className="flex gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="text" placeholder="Buscar por nombre, código, serie..."
            className="input pl-9" value={q}
            onChange={e => { setQ(e.target.value); setPage(1); }}
          />
        </div>
        <select className="input w-44" value={estado} onChange={e => { setEstado(e.target.value); setPage(1); }}>
          <option value="">Todos los estados</option>
          <option value="ACTIVO">Activo</option>
          <option value="INACTIVO">Inactivo</option>
          <option value="EN_REPARACION">En Reparación</option>
        </select>
      </div>

      {/* Tabla */}
      <div className="table-wrapper">
        <table className="table">
          <thead>
            <tr>
              <th>Código</th><th>Nombre</th><th>Categoría</th><th>Marca/Modelo</th>
              <th>Estado</th><th>Ubicación</th><th>Responsable</th><th>Garantía</th><th>Acciones</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {isLoading && (
              <tr><td colSpan={9} className="text-center py-12 text-gray-400">Cargando...</td></tr>
            )}
            {!isLoading && data?.data.length === 0 && (
              <tr><td colSpan={9} className="text-center py-12 text-gray-400">No se encontraron equipos</td></tr>
            )}
            {data?.data.map(eq => (
              <tr key={eq.id}>
                <td className="font-mono text-xs font-semibold text-primary">{eq.codigoInventario}</td>
                <td className="font-medium">{eq.nombre}</td>
                <td className="text-gray-500">{eq.categoria.nombre}</td>
                <td className="text-gray-500 text-xs">{[eq.marca, eq.modelo].filter(Boolean).join(' ')}</td>
                <td><span className={estadoEquipoBadge[eq.estado]}>{estadoEquipoLabel[eq.estado]}</span></td>
                <td className="text-gray-500">{eq.ubicacion?.nombre || '—'}</td>
                <td className="text-gray-500">{eq.responsable ? `${eq.responsable.nombres} ${eq.responsable.apellidos}` : '—'}</td>
                <td className={`text-xs ${eq.garantiaFin && new Date(eq.garantiaFin) < new Date(Date.now() + 90*24*3600*1000) ? 'text-red-600 font-semibold' : 'text-gray-500'}`}>
                  {fmt.date(eq.garantiaFin)}
                </td>
                <td>
                  <button onClick={() => navigate(`/equipos/${eq.id}`)} className="text-primary hover:underline text-xs font-medium">Ver</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Paginación */}
      {data && data.meta.totalPages > 1 && (
        <div className="flex items-center justify-between text-sm text-gray-500">
          <span>Página {page} de {data.meta.totalPages}</span>
          <div className="flex gap-2">
            <button disabled={page === 1} onClick={() => setPage(p => p - 1)} className="btn-secondary btn-sm disabled:opacity-40">Anterior</button>
            <button disabled={page >= data.meta.totalPages} onClick={() => setPage(p => p + 1)} className="btn-secondary btn-sm disabled:opacity-40">Siguiente</button>
          </div>
        </div>
      )}
    </div>
  );
}
