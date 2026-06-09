import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useNavigate } from 'react-router-dom';
import { useMutation } from '@tanstack/react-query';
import { AxiosError } from 'axios';
import { api } from '@/lib/api';
import { useAuthStore } from '@/store/auth.store';
import type { AuthTokens } from '@/types';
import toast from 'react-hot-toast';

const schema = z.object({
  email: z.string().email('Email inválido'),
  password: z.string().min(6, 'Mínimo 6 caracteres'),
});
type FormData = z.infer<typeof schema>;

export default function LoginPage() {
  const navigate = useNavigate();
  const setTokens = useAuthStore(s => s.setTokens);

  const { register, handleSubmit, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
  });

  const mutation = useMutation({
    mutationFn: (data: FormData) =>
      api.post<{ data: AuthTokens }>('/auth/login', data).then(r => r.data.data),
    onSuccess: (tokens) => {
      setTokens(tokens.accessToken, tokens.refreshToken);
      navigate('/dashboard');
    },
    onError: (err: AxiosError<{ message: string | string[] }>) => {
      const msg = err.response?.data?.message;
      toast.error(Array.isArray(msg) ? msg[0] : (msg ?? 'Credenciales incorrectas'));
    },
  });

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary-900 via-primary-700 to-accent flex items-center justify-center p-4">
      <div className="w-full max-w-sm">
        <div className="text-center mb-8">
          <h1 className="font-display text-4xl font-bold text-white">SIGEI</h1>
          <p className="text-primary-100 mt-2 text-sm">Sistema de Gestión de Equipos e Inventario</p>
        </div>

        <div className="card p-6">
          <h2 className="text-lg font-semibold text-gray-800 mb-5">Iniciar sesión</h2>
          <form onSubmit={handleSubmit(d => mutation.mutate(d))} className="space-y-4">
            <div>
              <label htmlFor="login-email" className="label">Email</label>
              <input id="login-email" {...register('email')} type="email" className="input" placeholder="correo@empresa.com" />
              {errors.email && <p className="field-error">{errors.email.message}</p>}
            </div>
            <div>
              <label htmlFor="login-password" className="label">Contraseña</label>
              <input id="login-password" {...register('password')} type="password" className="input" placeholder="••••••••" />
              {errors.password && <p className="field-error">{errors.password.message}</p>}
            </div>
            <button type="submit" disabled={mutation.isPending} className="btn-primary w-full justify-center">
              {mutation.isPending ? 'Ingresando...' : 'Ingresar'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
