import { AppProvider } from '@/context/AppContext';
import { StationHeader, StationFooter } from '@/components/StationHeader';
import { useRouter } from '@/lib/router';
import { HomePage } from '@/pages/HomePage';
import { ArchivePage } from '@/pages/ArchivePage';
import { ManifestoPage } from '@/pages/ManifestoPage';
import { SignalsPage } from '@/pages/SignalsPage';
import { NotFoundPage } from '@/pages/NotFoundPage';

function RouteView() {
  const { route } = useRouter();
  switch (route.kind) {
    case 'home':
      return <HomePage />;
    case 'archive':
      return <ArchivePage />;
    case 'manifesto':
      return <ManifestoPage />;
    case 'signals':
      return <SignalsPage />;
    case 'notfound':
    default:
      return <NotFoundPage path={route.path} />;
  }
}

function App() {
  return (
    <AppProvider>
      <div className="min-h-screen flex flex-col crt-shell">
        <a href="#main" className="skip-link">Skip to main content</a>
        <StationHeader />
        <main id="main" className="flex-1 crt-grid relative">
          <div className="crt-scanlines absolute inset-0 pointer-events-none" aria-hidden />
          <RouteView />
        </main>
        <StationFooter />
      </div>
    </AppProvider>
  );
}

export default App;
