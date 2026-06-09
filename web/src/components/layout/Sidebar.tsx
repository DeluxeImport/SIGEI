import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard, Monitor, Ticket, Wrench, Users, Shield,
  Tag, MapPin, Truck, BarChart3, FileSearch, Bell, Settings,
  type LucideIcon,
} from 'lucide-react';
import { cn } from '@/lib/utils';

type NavItem = { to: string; icon: LucideIcon; label: string };
type NavDivider = { id: string };

const links: (NavItem | NavDivider)[] = [
  { to: '/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
  { to: '/equipos', icon: Monitor, label: 'Inventario' },
  { to: '/tickets', icon: Ticket, label: 'Tickets' },
  { to: '/mantenimiento', icon: Wrench, label: 'Mantenimiento' },
  { id: 'divider-gestion' },
  { to: '/usuarios', icon: Users, label: 'Usuarios' },
  { to: '/roles', icon: Shield, label: 'Roles' },
  { id: 'divider-catalogos' },
  { to: '/catalogos/categorias', icon: Tag, label: 'Categorías' },
  { to: '/catalogos/ubicaciones', icon: MapPin, label: 'Ubicaciones' },
  { to: '/catalogos/proveedores', icon: Truck, label: 'Proveedores' },
  { id: 'divider-reportes' },
  { to: '/reportes', icon: BarChart3, label: 'Reportes' },
  { to: '/auditoria', icon: FileSearch, label: 'Auditoría' },
  { to: '/notificaciones', icon: Bell, label: 'Notificaciones' },
  { to: '/perfil', icon: Settings, label: 'Perfil' },
];

export default function Sidebar() {
  return (
    <aside className="w-56 flex-shrink-0 bg-white border-r border-gray-200 flex flex-col">
      {/* Logo */}
      <div className="px-4 py-5 border-b border-gray-100">
        <span className="font-display font-bold text-xl text-primary">SIGEI</span>
        <p className="text-xs text-gray-400 mt-0.5">Gestión de Equipos</p>
      </div>

      {/* Nav */}
      <nav className="flex-1 overflow-y-auto px-3 py-3 space-y-0.5">
        {links.map(link => {
          if (!('to' in link)) return <div key={link.id} className="my-2 border-t border-gray-100" />;
          const Icon = link.icon;
          return (
            <NavLink
              key={link.to}
              to={link.to}
              className={({ isActive }) => cn('sidebar-link', isActive && 'active')}
            >
              <Icon size={16} />
              {link.label}
            </NavLink>
          );
        })}
      </nav>
    </aside>
  );
}
