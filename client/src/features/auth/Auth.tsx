import { createContext, useContext, type ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useMutation } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { ShieldCheck, Activity, Leaf } from 'lucide-react';
import { api, queryClient, useApi, ApiError } from '../../services/api';
import type { User } from '../../types';
import { Loading, ErrorState } from '../../components/common';
import { Button } from '../../components/ui/button';
const AuthContext = createContext<User | null>(null);
export const useUser = () => useContext(AuthContext)!;
export function Protected({ children }: { children: ReactNode }) {
  const query = useApi<User>('/auth/me');
  const location = useLocation();
  if (query.isPending) return <Loading />;
  if (query.error) {
    if (query.error instanceof ApiError && query.error.status === 401)
      return <Navigate to="/login" state={{ from: location.pathname + location.search }} replace />;
    return <ErrorState error={query.error} retry={() => void query.refetch()} />;
  }
  return <AuthContext.Provider value={query.data.data}>{children}</AuthContext.Provider>;
}
const schema = z.object({
  email: z.email('Enter a valid email address'),
  password: z.string().min(1, 'Enter your password'),
});
export function Login() {
  const location = useLocation();
  const me = useApi<User>('/auth/me');
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<z.infer<typeof schema>>({ resolver: zodResolver(schema) });
  const login = useMutation({
    mutationFn: (v: z.infer<typeof schema>) =>
      api<User>('/auth/login', { method: 'POST', body: JSON.stringify(v) }),
    onSuccess: (r) => {
      queryClient.setQueryData(['/auth/me'], r);
      void queryClient.invalidateQueries();
    },
  });
  if (me.data && !me.error) {
    const from = (location.state as { from?: string } | null)?.from;
    return (
      <Navigate
        to={from?.startsWith('/') && !from.startsWith('//') ? from : '/dashboard'}
        replace
      />
    );
  }
  return (
    <div className="login-page">
      <section className="login-story">
        <div className="brand">
          <img src="/aeternus_logo.png" alt="Aeternus Energy" className="brand-logo" />
        </div>
        <div className="login-copy">
          <span className="eyebrow">SOLAR PLANT MANAGEMENT</span>
          <h1>
            Clarity across
            <br />
            your solar portfolio.
          </h1>
          <p>Monitor generation, manage equipment, and keep your energy operations moving.</p>
          <div className="solar-art" aria-hidden="true">
            {Array.from({ length: 12 }, (_, i) => (
              <div key={i} />
            ))}
          </div>
          <div className="login-features">
            <span>
              <Activity size={16} /> Portfolio insights
            </span>
            <span>
              <ShieldCheck size={16} /> Asset oversight
            </span>
            <span>
              <Leaf size={16} /> Renewable energy
            </span>
          </div>
        </div>
        <small>Demonstration platform · Simulated plant telemetry</small>
      </section>
      <section className="login-form">
        <div>
          <span className="eyebrow">WELCOME BACK</span>
          <h2>Sign in to your workspace</h2>
          <p>Access your plants, assets, and performance insights.</p>
          <form onSubmit={handleSubmit((v) => login.mutate(v))}>
            <label className="field">
              <span>Email address</span>
              <input
                autoComplete="username"
                placeholder="you@company.com"
                type="email"
                {...register('email')}
              />
              <small className="field-error">{errors.email?.message}</small>
            </label>
            <label className="field">
              <span>Password</span>
              <input
                autoComplete="current-password"
                placeholder="Enter your password"
                type="password"
                {...register('password')}
              />
              <small className="field-error">{errors.password?.message}</small>
            </label>
            {login.error && (
              <p className="form-error" role="alert">
                {login.error.message}
              </p>
            )}
            <Button className="full-width" disabled={login.isPending}>
              {login.isPending ? 'Signing in…' : 'Sign in'}
            </Button>
          </form>
          <p className="login-note">
            <ShieldCheck size={16} /> Secure access. Contact your administrator for credentials.
          </p>
          <div className="demo-note">
            Reviewing the application? Demo account setup is documented in{' '}
            <strong>docs/DEMO.md</strong>.
          </div>
        </div>
        <small>Aeternus Energy · Solar operations, connected.</small>
      </section>
    </div>
  );
}
