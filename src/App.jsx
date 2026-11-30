import { Navigate, Route, Routes } from 'react-router-dom';
import { isFirebaseConfigured } from './lib/firebase';
import { AuthProvider, useAuth } from './context/AuthContext';
import { DataProvider } from './context/DataContext';
import AppLayout from './components/AppLayout';
import FullScreenLoader from './components/FullScreenLoader';
import SetupNotice from './components/SetupNotice';
import Landing from './pages/Landing';
import Onboarding from './pages/Onboarding';
import Home from './pages/Home';
import Expenses from './pages/Expenses';
import Reports from './pages/Reports';
import Profile from './pages/Profile';

function Router() {
  const { user, profile, authReady, profileReady, profileError, signOut } = useAuth();

  if (!authReady || (user && !profileReady && !profileError)) return <FullScreenLoader />;

  if (user && profileError) {
    return (
      <main className="mx-auto grid min-h-dvh max-w-md place-content-center gap-4 px-6 text-center">
        <p role="alert">{profileError}</p>
        <div className="flex justify-center gap-4">
          <button type="button" onClick={() => window.location.reload()} className="min-h-12 rounded-xl bg-ink px-5 font-semibold text-paper dark:bg-paper dark:text-ink">Try again</button>
          <button type="button" onClick={signOut} className="min-h-12 underline underline-offset-4">Sign out</button>
        </div>
      </main>
    );
  }

  const home = !user ? '/' : profile?.onboardingCompleted ? '/app' : '/onboarding';
  const inApp = home === '/app';

  return (
    <Routes>
      <Route path="/" element={user ? <Navigate to={home} replace /> : <Landing />} />
      <Route path="/onboarding" element={home === '/onboarding' ? <Onboarding /> : <Navigate to={home} replace />} />
      <Route path="/app" element={inApp ? <DataProvider><AppLayout /></DataProvider> : <Navigate to={home} replace />}>
        <Route index element={<Home />} />
        <Route path="expenses" element={<Expenses />} />
        <Route path="reports" element={<Reports />} />
        <Route path="profile" element={<Profile />} />
      </Route>
      <Route path="*" element={<Navigate to={home} replace />} />
    </Routes>
  );
}

export default function App() {
  if (!isFirebaseConfigured) return <SetupNotice />;
  return (
    <AuthProvider>
      <Router />
    </AuthProvider>
  );
}
