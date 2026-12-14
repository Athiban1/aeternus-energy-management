import { lazy, Suspense } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from 'sonner';
import { queryClient } from './services/api';
import { Login, Protected } from './features/auth/Auth';
import { Layout } from './components/layout/Layout';
const Dashboard = lazy(() =>
  import('./features/dashboard/Dashboard').then((m) => ({ default: m.Dashboard })),
);
const Plants = lazy(() => import('./features/plants/Plants').then((m) => ({ default: m.Plants })));
const PlantDetail = lazy(() =>
  import('./features/plants/PlantDetail').then((m) => ({ default: m.PlantDetail })),
);
const Assets = lazy(() => import('./features/assets/Assets').then((m) => ({ default: m.Assets })));
const Alerts = lazy(() => import('./features/alerts/Alerts').then((m) => ({ default: m.Alerts })));
const Performance = lazy(() =>
  import('./features/performance/Performance').then((m) => ({ default: m.Performance })),
);
const Reports = lazy(() =>
  import('./features/reports/Reports').then((m) => ({ default: m.Reports })),
);
const Sites = lazy(() =>
  import('./features/support/Secondary').then((m) => ({ default: m.Sites })),
);
const Users = lazy(() =>
  import('./features/support/Secondary').then((m) => ({ default: m.Users })),
);
const Settings = lazy(() =>
  import('./features/support/Secondary').then((m) => ({ default: m.Settings })),
);
const Help = lazy(() => import('./features/support/Secondary').then((m) => ({ default: m.Help })));
import { Empty, Loading } from './components/common';
export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <Suspense fallback={<Loading />}>
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route
              element={
                <Protected>
                  <Layout />
                </Protected>
              }
            >
              <Route index element={<Navigate to="/dashboard" replace />} />
              <Route path="dashboard" element={<Dashboard />} />
              <Route path="plants" element={<Plants />} />
              <Route path="plants/:plantId" element={<PlantDetail />} />
              <Route path="assets" element={<Assets />} />
              <Route path="alerts" element={<Alerts />} />
              <Route path="performance" element={<Performance />} />
              <Route path="consumption" element={<Performance consumption />} />
              <Route path="reports" element={<Reports />} />
              <Route path="sites" element={<Sites />} />
              <Route path="users" element={<Users />} />
              <Route path="settings" element={<Settings />} />
              <Route path="help" element={<Help />} />
              <Route
                path="*"
                element={
                  <Empty
                    title="Page not found"
                    description="Use the navigation to return to your workspace."
                  />
                }
              />
            </Route>
          </Routes>
        </Suspense>
      </BrowserRouter>
      <Toaster position="bottom-right" richColors closeButton />
    </QueryClientProvider>
  );
}
