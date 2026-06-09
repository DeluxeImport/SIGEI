import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { lazy, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api, unwrap } from '@/lib/api';
import { useAuthStore } from '@/store/auth.store';
import Layout from '@/components/layout/Layout';
import LoginPage from '@/pages/auth/LoginPage';
import type { User } from '@/types';

// Code-splitting: cada página se carga bajo demanda (su propio chunk).
// Así el bundle inicial no arrastra recharts/d3 (Dashboard/Reportes) ni el
// resto de páginas hasta que se navega a ellas. El <Suspense> está en Layout.
const DashboardPage = lazy(() => import('@/pages/dashboard/DashboardPage'));
const EquiposPage = lazy(() => import('@/pages/equipos/EquiposPage'));
const EquipoDetallePage = lazy(() => import('@/pages/equipos/EquipoDetallePage'));
const EquipoFormPage = lazy(() => import('@/pages/equipos/EquipoFormPage'));
const TicketsPage = lazy(() => import('@/pages/tickets/TicketsPage'));
const TicketDetallePage = lazy(() => import('@/pages/tickets/TicketDetallePage'));
const TicketFormPage = lazy(() => import('@/pages/tickets/TicketFormPage'));
const UsuariosPage = lazy(() => import('@/pages/usuarios/UsuariosPage'));
const RolesPage = lazy(() => import('@/pages/roles/RolesPage'));
const MantenimientoPage = lazy(() => import('@/pages/mantenimiento/MantenimientoPage'));
const CategoriasPage = lazy(() => import('@/pages/catalogos/CategoriasPage'));
const UbicacionesPage = lazy(() => import('@/pages/catalogos/UbicacionesPage'));
const ProveedoresPage = lazy(() => import('@/pages/catalogos/ProveedoresPage'));
const ReportesPage = lazy(() => import('@/pages/reportes/ReportesPage'));
const AuditoriaPage = lazy(() => import('@/pages/auditoria/AuditoriaPage'));
const NotificacionesPage = lazy(() => import('@/pages/notificaciones/NotificacionesPage'));
const PerfilPage = lazy(() => import('@/pages/perfil/PerfilPage'));

function RequireAuth({ children }: Readonly<{ children: React.ReactNode }>) {
  const { accessToken, user } = useAuthStore();
  if (!accessToken) return <Navigate to="/login" replace />;
  if (!user) return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="w-8 h-8 border-4 border-primary-600 border-t-transparent rounded-full animate-spin" />
    </div>
  );
  return <>{children}</>;
}

function AppRoutes() {
  const { accessToken, user } = useAuthStore();

  const { data } = useQuery({
    queryKey: ['me'],
    queryFn: () => api.get<{ data: User }>('/auth/me').then(unwrap),
    enabled: !!accessToken && !user,
    retry: false,
  });

  useEffect(() => {
    if (data) useAuthStore.setState({ user: data });
  }, [data]);

  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/" element={<RequireAuth><Layout /></RequireAuth>}>
        <Route index element={<Navigate to="/dashboard" replace />} />
        <Route path="dashboard" element={<DashboardPage />} />
        <Route path="equipos" element={<EquiposPage />} />
        <Route path="equipos/nuevo" element={<EquipoFormPage />} />
        <Route path="equipos/:id" element={<EquipoDetallePage />} />
        <Route path="equipos/:id/editar" element={<EquipoFormPage />} />
        <Route path="tickets" element={<TicketsPage />} />
        <Route path="tickets/nuevo" element={<TicketFormPage />} />
        <Route path="tickets/:id" element={<TicketDetallePage />} />
        <Route path="mantenimiento" element={<MantenimientoPage />} />
        <Route path="usuarios" element={<UsuariosPage />} />
        <Route path="roles" element={<RolesPage />} />
        <Route path="catalogos/categorias" element={<CategoriasPage />} />
        <Route path="catalogos/ubicaciones" element={<UbicacionesPage />} />
        <Route path="catalogos/proveedores" element={<ProveedoresPage />} />
        <Route path="reportes" element={<ReportesPage />} />
        <Route path="auditoria" element={<AuditoriaPage />} />
        <Route path="notificaciones" element={<NotificacionesPage />} />
        <Route path="perfil" element={<PerfilPage />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AppRoutes />
    </BrowserRouter>
  );
}
