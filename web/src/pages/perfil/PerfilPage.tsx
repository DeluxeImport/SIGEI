import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { User, Lock, Shield, LogOut } from 'lucide-react';
import { api } from '@/lib/api';
import { fmt } from '@/lib/utils';
import { useAuthStore } from '@/store/auth.store';
import { useNavigate } from 'react-router-dom';
import type { User as UserType } from '@/types';
import toast from 'react-hot-toast';

function TwoFactorCard({ enabled }: Readonly<{ enabled: boolean }>) {
  const qc = useQueryClient();
  const [totpUri, setTotpUri] = useState<string | null>(null);
  const [totpCode, setTotpCode] = useState('');

  const setup2FA = useMutation({
    mutationFn: () => api.post('/auth/2fa/setup').then(r => r.data.data),
    onSuccess: (data: { uri: string }) => setTotpUri(data.uri),
    onError: () => toast.error('Error al configurar 2FA'),
  });

  const verify2FA = useMutation({
    mutationFn: () => api.post('/auth/2fa/verify', { code: totpCode }),
    onSuccess: () => {
      toast.success('2FA activado correctamente');
      setTotpUri(null);
      setTotpCode('');
      qc.invalidateQueries({ queryKey: ['me'] });
    },
    onError: () => toast.error('Código incorrecto'),
  });

  const disable2FA = useMutation({
    mutationFn: () => api.post('/auth/2fa/disable'),
    onSuccess: () => {
      toast.success('2FA desactivado');
      qc.invalidateQueries({ queryKey: ['me'] });
    },
    onError: () => toast.error('Error al desactivar 2FA'),
  });

  return (
    <div className="card card-body">
      <div className="flex items-center gap-2 mb-4">
        <Shield size={16} className="text-gray-500" />
        <h2 className="font-semibold text-gray-800">Autenticación de Dos Factores (2FA)</h2>
      </div>

      {enabled ? (
        <div className="space-y-3">
          <div className="flex items-center gap-2 p-3 bg-green-50 rounded-lg">
            <span className="text-green-600 font-semibold text-sm">✓ 2FA está activado</span>
          </div>
          <p className="text-sm text-gray-500">Tu cuenta está protegida con autenticación de dos factores mediante una app TOTP (Google Authenticator, Authy, etc.).</p>
          <button onClick={() => globalThis.confirm('¿Desactivar 2FA? Tu cuenta será menos segura.') && disable2FA.mutate()} disabled={disable2FA.isPending} className="btn-danger btn-sm">
            {disable2FA.isPending ? 'Desactivando...' : 'Desactivar 2FA'}
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          <p className="text-sm text-gray-500">Activa 2FA para añadir una capa adicional de seguridad a tu cuenta. Necesitarás una app de autenticación como Google Authenticator o Authy.</p>

          {totpUri ? (
            <div className="space-y-4">
              <div className="p-4 bg-gray-50 rounded-lg text-center">
                <p className="text-sm text-gray-600 mb-3">Escanea este código QR con tu app de autenticación:</p>
                <div className="bg-white p-4 rounded-lg inline-block border border-gray-200">
                  <img
                    src={`https://api.qrserver.com/v1/create-qr-code/?size=180x180&data=${encodeURIComponent(totpUri)}`}
                    alt="QR 2FA"
                    className="w-44 h-44"
                  />
                </div>
                <p className="text-xs text-gray-400 mt-2 font-mono break-all">{totpUri}</p>
              </div>
              <div>
                <label htmlFor="totp-code" className="label">Código de verificación (6 dígitos)</label>
                <div className="flex gap-2">
                  <input
                    id="totp-code"
                    type="text"
                    maxLength={6}
                    pattern="[0-9]*"
                    inputMode="numeric"
                    value={totpCode}
                    onChange={e => setTotpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    className="input w-36 font-mono text-center text-lg tracking-widest"
                    placeholder="000000"
                  />
                  <button
                    onClick={() => verify2FA.mutate()}
                    disabled={totpCode.length !== 6 || verify2FA.isPending}
                    className="btn-primary"
                  >
                    {verify2FA.isPending ? 'Verificando...' : 'Verificar y activar'}
                  </button>
                </div>
              </div>
              <button onClick={() => setTotpUri(null)} className="text-xs text-gray-400 hover:text-gray-600">Cancelar</button>
            </div>
          ) : (
            <button onClick={() => setup2FA.mutate()} disabled={setup2FA.isPending} className="btn-secondary">
              {setup2FA.isPending ? 'Configurando...' : 'Activar 2FA'}
            </button>
          )}
        </div>
      )}
    </div>
  );
}

export default function PerfilPage() {
  const { logout } = useAuthStore();
  const navigate = useNavigate();

  const [tab, setTab] = useState<'perfil' | 'seguridad'>('perfil');
  const [pwd, setPwd] = useState({ current: '', nueva: '', confirmar: '' });

  const { data: perfil } = useQuery({
    queryKey: ['me'],
    queryFn: () => api.get<{ data: UserType }>('/auth/me').then(r => r.data.data),
  });

  const cambiarPassword = useMutation({
    mutationFn: () => api.post('/auth/change-password', { currentPassword: pwd.current, newPassword: pwd.nueva }),
    onSuccess: () => {
      toast.success('Contraseña actualizada');
      setPwd({ current: '', nueva: '', confirmar: '' });
    },
    onError: (e: unknown) => {
      const msg = (e as { response?: { data?: { message?: string } } }).response?.data?.message;
      toast.error(msg ?? 'Error al cambiar contraseña');
    },
  });

  const handleLogout = async () => {
    try { await api.post('/auth/logout'); } catch { /* sesión local se cierra igual */ }
    logout();
    navigate('/login');
  };

  const pwdValido = pwd.nueva.length >= 8 && pwd.nueva === pwd.confirmar && pwd.current.length > 0;

  return (
    <div className="max-w-2xl space-y-5">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">Mi Perfil</h1>
        <button onClick={handleLogout} className="btn-ghost btn-sm text-red-500 hover:text-red-700">
          <LogOut size={15} />Cerrar sesión
        </button>
      </div>

      {/* Card perfil resumen */}
      <div className="card p-5 flex items-center gap-4">
        <div className="w-14 h-14 bg-primary rounded-full flex items-center justify-center text-white font-bold text-xl flex-shrink-0">
          {perfil ? `${perfil.nombres[0]}${perfil.apellidos[0]}` : '??'}
        </div>
        <div>
          <p className="font-semibold text-gray-900 text-lg">{perfil?.nombres} {perfil?.apellidos}</p>
          <p className="text-gray-500 text-sm">{perfil?.email}</p>
          <div className="flex items-center gap-2 mt-1">
            <span className="badge bg-primary/10 text-primary text-[11px]">{perfil?.rol.nombre}</span>
            {perfil?.area && <span className="badge bg-gray-100 text-gray-600 text-[11px]">{perfil.area.nombre}</span>}
            {perfil?.twoFactorEnabled && <span className="badge bg-green-100 text-green-700 text-[11px]">2FA Activo</span>}
          </div>
          <p className="text-xs text-gray-400 mt-1">Último acceso: {fmt.relative(perfil?.ultimoAcceso)}</p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 border-b border-gray-200">
        {([['perfil', 'Información', User], ['seguridad', 'Seguridad', Lock]] as const).map(([k, l, Icon]) => (
          <button key={k} onClick={() => setTab(k)}
            className={`flex items-center gap-1.5 px-4 py-2 text-sm font-medium border-b-2 transition-colors ${tab === k ? 'border-primary text-primary' : 'border-transparent text-gray-500 hover:text-gray-700'}`}>
            <Icon size={15} />{l}
          </button>
        ))}
      </div>

      {tab === 'perfil' && (
        <div className="card card-body">
          <h2 className="font-semibold text-gray-800 mb-4">Datos del perfil</h2>
          <div className="grid grid-cols-2 gap-x-8 gap-y-4 text-sm">
            {[
              ['Nombres', perfil?.nombres],
              ['Apellidos', perfil?.apellidos],
              ['Email', perfil?.email],
              ['Teléfono', perfil?.telefono ?? '—'],
              ['Rol', perfil?.rol.nombre],
              ['Área', perfil?.area?.nombre ?? '—'],
              ['Cuenta activa', perfil?.activo ? 'Sí' : 'No'],
              ['Miembro desde', fmt.date(perfil?.createdAt)],
            ].map(([k, v]) => (
              <div key={k}>
                <span className="text-xs text-gray-400 uppercase tracking-wide">{k}</span>
                <p className="font-medium text-gray-800 mt-0.5">{v}</p>
              </div>
            ))}
          </div>
          <p className="text-xs text-gray-400 mt-4 pt-4 border-t border-gray-100">
            Para actualizar tus datos de perfil, contacta al administrador del sistema.
          </p>
        </div>
      )}

      {tab === 'seguridad' && (
        <div className="space-y-4">
          {/* Cambio de contraseña */}
          <div className="card card-body">
            <div className="flex items-center gap-2 mb-4">
              <Lock size={16} className="text-gray-500" />
              <h2 className="font-semibold text-gray-800">Cambiar Contraseña</h2>
            </div>
            <div className="space-y-3">
              <div>
                <label htmlFor="pwd-actual" className="label">Contraseña actual *</label>
                <input id="pwd-actual" type="password" value={pwd.current} onChange={e => setPwd(p => ({ ...p, current: e.target.value }))} className="input" placeholder="••••••••" />
              </div>
              <div>
                <label htmlFor="pwd-nueva" className="label">Nueva contraseña * <span className="text-gray-400 font-normal">(mínimo 8 caracteres)</span></label>
                <input id="pwd-nueva" type="password" value={pwd.nueva} onChange={e => setPwd(p => ({ ...p, nueva: e.target.value }))} className="input" placeholder="••••••••" />
              </div>
              <div>
                <label htmlFor="pwd-confirmar" className="label">Confirmar nueva contraseña *</label>
                <input id="pwd-confirmar" type="password" value={pwd.confirmar} onChange={e => setPwd(p => ({ ...p, confirmar: e.target.value }))} className="input" placeholder="••••••••" />
                {pwd.confirmar && pwd.nueva !== pwd.confirmar && (
                  <p className="field-error">Las contraseñas no coinciden</p>
                )}
              </div>
              <button
                onClick={() => cambiarPassword.mutate()}
                disabled={!pwdValido || cambiarPassword.isPending}
                className="btn-primary"
              >
                {cambiarPassword.isPending ? 'Actualizando...' : 'Actualizar contraseña'}
              </button>
            </div>
          </div>

          {/* 2FA */}
          <TwoFactorCard enabled={!!perfil?.twoFactorEnabled} />
        </div>
      )}
    </div>
  );
}
