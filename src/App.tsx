import { useState } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import AuthPage from './components/AuthPage';
import Layout from './components/Layout';
import Dashboard from './pages/Dashboard';
import Shows from './pages/Shows';
import Episodes from './pages/Episodes';
import Analytics from './pages/Analytics';
import AdminConsole from './pages/AdminConsole';
import ShowWebsite from './pages/ShowWebsite';
import AffiliateCenter from './pages/AffiliateCenter';
import Marketing from './pages/Marketing';
import AIStudio from './pages/AIStudio';
import Billing from './pages/Billing';
import FinancialDashboard from './pages/FinancialDashboard';
import Integrations from './pages/Integrations';

type Page = 'dashboard' | 'shows' | 'episodes' | 'analytics' | 'admin' | 'website' | 'affiliate' | 'marketing' | 'ai-studio' | 'billing' | 'financials' | 'integrations';

function AppContent() {
  const { session, loading } = useAuth();
  const [page, setPage] = useState<Page>('dashboard');

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: '#0a0b0f' }}>
        <div className="flex flex-col items-center gap-4">
          <div className="w-10 h-10 border-2 border-t-transparent rounded-full animate-spin"
            style={{ borderColor: 'rgba(0,212,255,0.3)', borderTopColor: '#00d4ff' }} />
          <p className="text-sm" style={{ color: '#8899b0' }}>Loading studio...</p>
        </div>
      </div>
    );
  }

  if (!session) return <AuthPage />;

  return (
    <Layout currentPage={page} onNavigate={setPage}>
      {page === 'dashboard' && <Dashboard onNavigate={setPage} />}
      {page === 'shows' && <Shows />}
      {page === 'episodes' && <Episodes />}
      {page === 'analytics' && <Analytics />}
      {page === 'admin' && <AdminConsole />}
      {page === 'website' && <ShowWebsite />}
      {page === 'affiliate' && <AffiliateCenter />}
      {page === 'marketing' && <Marketing />}
      {page === 'ai-studio' && <AIStudio />}
      {page === 'billing' && <Billing />}
      {page === 'financials' && <FinancialDashboard />}
      {page === 'integrations' && <Integrations />}
    </Layout>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}
