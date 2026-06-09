import { useNavigate } from 'react-router-dom';
import { LogOut, Bell, User } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { useAuthStore } from '@/store/auth.store';
import { api } from '@/lib/api';

export default function Header() {
  const { user, logout } = useAuthStore();
  const navigate = useNavigate();

  const { data: noLeidas } = useQuery({
    queryKey: ['notif-count'],
    queryFn: () => api.get<{ data: number }>('/notificaciones/no-leidas').then(r => r.data.data),
    refetchInterval: 30_000,
  });

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <header className="h-14 bg-white border-b border-gray-200 flex items-center justify-between px-6 flex-shrink-0">
      <div />
      <div className="flex items-center gap-3">
        <button
          onClick={() => navigate('/notificaciones')}
          className="relative p-2 rounded-lg text-gray-500 hover:bg-gray-100 transition-colors"
        >
          <Bell size={18} />
          {noLeidas != null && noLeidas > 0 && (
            <span className="absolute top-1 right-1 w-4 h-4 bg-red-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center">
              {noLeidas > 9 ? '9+' : noLeidas}
            </span>
          )}
        </button>

        <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-gray-50">
          <div className="w-7 h-7 rounded-full bg-primary/10 text-primary flex items-center justify-center">
            <User size={14} />
          </div>
          <div className="text-sm">
            <p className="font-medium text-gray-800 leading-none">{user?.nombres} {user?.apellidos}</p>
            <p className="text-xs text-gray-400">{user?.rol.nombre}</p>
          </div>
        </div>

        <button onClick={handleLogout} className="p-2 rounded-lg text-gray-400 hover:text-red-500 hover:bg-red-50 transition-colors">
          <LogOut size={16} />
        </button>
      </div>
    </header>
  );
}
