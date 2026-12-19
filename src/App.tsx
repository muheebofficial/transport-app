import React, {
  Suspense,
  lazy,
  useEffect,
  useMemo,
  useState,
} from 'react';
import {
  CheckCircle2,
  LogOut,
  ShieldCheck,
  Truck,
  UserCheck,
  X,
} from 'lucide-react';
import { ErrorBoundary } from './components/ErrorBoundary';
import {
  GoogleLocationPortalGate,
  GoogleLocationTopBanner,
} from './components/LocationEnforcementGate';
import { OfflineIndicator, PWAInstallButton } from './components/PWAControls';
import { SiteFooter, SiteHeader } from './components/SiteChrome';
import { AppProvider, useApp, type WorkspaceMode } from './context/AppContext';
import { loadAllBlogPosts, type BlogPost } from './data/editorialContent';
import { useSmoothScroll } from './hooks/useSmoothScroll';
import { useSiteRouter } from './lib/router';
import { buildRouteSeo, usePageSeo } from './lib/seo';
import { HomePage } from './pages/HomePage';

// Code-split everything that is not needed to paint the homepage. Each of these
// becomes its own chunk that is only downloaded when the visitor opens it.
const loaders = {
  AdminWorkspace: () => import('./components/AdminWorkspace'),
  DriverWorkspace: () => import('./components/DriverWorkspace'),
  StudentWorkspace: () => import('./components/StudentWorkspace'),
  OnboardingModal: () => import('./components/OnboardingModal'),
  AboutPage: () => import('./pages/AboutPage'),
  BlogPage: () => import('./pages/BlogPage'),
  ContactPage: () => import('./pages/ContactPage'),
  ServicesPage: () => import('./pages/ServicesPage'),
};

const AdminWorkspace = lazy(() =>
  loaders.AdminWorkspace().then((m) => ({ default: m.AdminWorkspace }))
);
const DriverWorkspace = lazy(() =>
  loaders.DriverWorkspace().then((m) => ({ default: m.DriverWorkspace }))
);
const StudentWorkspace = lazy(() =>
  loaders.StudentWorkspace().then((m) => ({ default: m.StudentWorkspace }))
);
const OnboardingModal = lazy(() =>
  loaders.OnboardingModal().then((m) => ({ default: m.OnboardingModal }))
);
const AboutPage = lazy(() =>
  loaders.AboutPage().then((m) => ({ default: m.AboutPage }))
);
const BlogPage = lazy(() =>
  loaders.BlogPage().then((m) => ({ default: m.BlogPage }))
);
const ContactPage = lazy(() =>
  loaders.ContactPage().then((m) => ({ default: m.ContactPage }))
);
const ServicesPage = lazy(() =>
  loaders.ServicesPage().then((m) => ({ default: m.ServicesPage }))
);

// Keeps the page height stable while a route chunk streams in (no layout jump).
const RouteFallback: React.FC = () => (
  <div className="min-h-[60vh]" aria-busy="true" aria-live="polite" />
);

// After the homepage has loaded and the browser is idle, quietly fetch the
// chunks a visitor is most likely to open next so navigation feels instant.
function usePrefetchLikelyRoutes(enabled: boolean) {
  useEffect(() => {
    if (!enabled) return;
    const conn = (
      navigator as Navigator & {
        connection?: { saveData?: boolean; effectiveType?: string };
      }
    ).connection;
    if (conn?.saveData || /(^|-)2g$/.test(conn?.effectiveType || '')) return;

    const run = () => {
      void loaders.ServicesPage();
      void loaders.StudentWorkspace();
    };
    const w = window as Window & {
      requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };
    if (w.requestIdleCallback) {
      const id = w.requestIdleCallback(run, { timeout: 6000 });
      return () => w.cancelIdleCallback?.(id);
    }
    const t = window.setTimeout(run, 4000);
    return () => window.clearTimeout(t);
  }, [enabled]);
}

function MainShell() {
  const {
    authReady,
    firebaseUser,
    profile,
    isAdmin,
    sessionCompleted,
    locationStatus,
    requestGoogleLocation,
    workspace,
    setWorkspace,
    outbox,
    toast,
    clearToast,
    loginWithGoogle,
    logout,
  } = useApp();

  const { route, navigate } = useSiteRouter();
  usePrefetchLikelyRoutes(route.page === 'home');
  useSmoothScroll(route.page !== 'portal');
  const [signingIn, setSigningIn] = useState(false);
  const [showOnboardingOverride, setShowOnboardingOverride] = useState(false);
  const [gmpQuotaExceeded, setGmpQuotaExceeded] = useState(false);
  const [blogPosts, setBlogPosts] = useState<BlogPost[]>(() =>
    loadAllBlogPosts()
  );

  useEffect(() => {
    const onQuota = () => setGmpQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', onQuota);
    return () => window.removeEventListener('gmp-quota-exceeded', onQuota);
  }, []);

  const activeArticle = useMemo(() => {
    if (route.page !== 'blog' || !route.slug) return undefined;
    return blogPosts.find((p) => p.slug === route.slug);
  }, [route, blogPosts]);

  const seoConfig = useMemo(
    () =>
      buildRouteSeo(
        route,
        activeArticle
          ? {
              title: activeArticle.title,
              excerpt: activeArticle.excerpt,
              author: activeArticle.authorName,
              publishedAt: activeArticle.publishedAt,
            }
          : undefined
      ),
    [route, activeArticle]
  );

  usePageSeo(seoConfig);

  const handleSignIn = async () => {
    setSigningIn(true);
    try {
      const ok = await loginWithGoogle();
      if (ok) {
        navigate({ page: 'portal' });
      }
    } finally {
      setSigningIn(false);
    }
  };

  if (!authReady) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="text-center space-y-2">
          <p className="font-display text-lg font-bold text-slate-900">
            CampusRide Nigeria
          </p>
          <p className="text-xs text-slate-500">
            Restoring campus transit session...
          </p>
        </div>
      </div>
    );
  }

  const isPortalActive = route.page === 'portal';

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      {/* Demo Key Quota Banner (Case A) */}
      {gmpQuotaExceeded && (
        <div className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 text-xs md:text-sm text-center sticky top-0 z-50 shadow-sm">
          <span>
            Google Maps Platform quota reached. If you are the app owner, visit{' '}
            <a
              href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
              target="_blank"
              rel="noopener noreferrer"
              className="underline font-semibold text-amber-950 hover:text-amber-800"
            >
              maps developer site
            </a>{' '}
            for instructions to update your account.
          </span>
        </div>
      )}

      {isPortalActive && firebaseUser ? (
        <>
          {/* Authenticated Transit Portal 3-Zone Header */}
          <header className="sticky top-0 z-40 border-b border-slate-200 bg-white">
            <div className="mx-auto flex max-w-7xl items-center justify-between gap-8 px-4 sm:px-6 py-3.5">
              <a
                href="/"
                onClick={(e) => {
                  e.preventDefault();
                  navigate({ page: 'home' });
                }}
                className="text-lg font-bold tracking-tight text-slate-900 font-display whitespace-nowrap shrink-0"
              >
                CampusRide
              </a>

              <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">
                <button
                  type="button"
                  onClick={() => setWorkspace('student')}
                  className={`hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    workspace === 'student'
                      ? 'text-emerald-700 font-semibold'
                      : ''
                  }`}
                >
                  Student App
                </button>
                <button
                  type="button"
                  onClick={() => setWorkspace('driver')}
                  className={`hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    workspace === 'driver'
                      ? 'text-emerald-700 font-semibold'
                      : ''
                  }`}
                >
                  Driver Console
                </button>
                {isAdmin && (
                  <button
                    type="button"
                    onClick={() => setWorkspace('admin')}
                    className={`hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      workspace === 'admin'
                        ? 'text-emerald-700 font-semibold'
                        : ''
                    }`}
                  >
                    Master Admin
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setShowOnboardingOverride(true)}
                  className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Campus Profile
                </button>
                <button
                  type="button"
                  onClick={() => navigate({ page: 'home' })}
                  className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Website Home
                </button>
              </nav>

              <div className="flex items-center gap-3 shrink-0">
                <button
                  type="button"
                  onClick={logout}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-800 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  Sign Out
                </button>
              </div>
            </div>
          </header>

          {/* Secondary Session Context Bar */}
          <div className="border-b border-slate-200 bg-white/90">
            <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 sm:px-6 py-2.5 text-xs">
              <div className="flex flex-wrap items-center gap-2 text-slate-600">
                <span className="font-medium text-slate-900">
                  {profile?.displayName || firebaseUser.email}
                </span>
                <span aria-hidden="true">·</span>
                <span>{profile?.university || 'Complete campus profile'}</span>
                <span aria-hidden="true">·</span>
                {locationStatus === 'granted' ? (
                  <span className="font-medium text-emerald-700">
                    Google Location Active
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => void requestGoogleLocation()}
                    className="font-semibold text-amber-700 underline hover:text-amber-800 cursor-pointer"
                  >
                    Enable Google Location
                  </button>
                )}
                {sessionCompleted && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="font-medium text-slate-700">
                      Session Verified
                    </span>
                  </>
                )}
              </div>

              <div className="flex items-center gap-2">
                <div className="flex md:hidden items-center gap-1 rounded-lg bg-slate-100 p-0.5">
                  {(
                    [
                      { id: 'student', label: 'Rider', icon: UserCheck },
                      { id: 'driver', label: 'Driver', icon: Truck },
                      ...(isAdmin
                        ? [
                            {
                              id: 'admin' as WorkspaceMode,
                              label: 'Admin',
                              icon: ShieldCheck,
                            },
                          ]
                        : []),
                    ] as const
                  ).map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setWorkspace(item.id)}
                      className={`rounded-md px-2.5 py-1 text-[11px] font-medium ${
                        workspace === item.id
                          ? 'bg-white text-slate-900 shadow-sm'
                          : 'text-slate-600'
                      }`}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
                <PWAInstallButton />
              </div>
            </div>
          </div>

          <main className="flex-1">
            <Suspense fallback={<RouteFallback />}>
              {workspace === 'student' && <StudentWorkspace />}
              {workspace === 'driver' && <DriverWorkspace />}
              {workspace === 'admin' && isAdmin && <AdminWorkspace />}
            </Suspense>
          </main>

          {profile && !profile.onboardingCompleted ? (
            <Suspense fallback={null}>
              <OnboardingModal />
            </Suspense>
          ) : showOnboardingOverride ? (
            <Suspense fallback={null}>
              <OnboardingModal
                onClose={() => setShowOnboardingOverride(false)}
              />
            </Suspense>
          ) : (
            <GoogleLocationPortalGate />
          )}
        </>
      ) : (
        <>
          <GoogleLocationTopBanner />
          <SiteHeader
            currentRoute={route}
            onNavigate={navigate}
            isSignedIn={Boolean(firebaseUser)}
            onSignIn={handleSignIn}
            signingIn={signingIn}
          />

          <main className="flex-1">
            <Suspense fallback={<RouteFallback />}>
              {route.page === 'home' && (
                <HomePage
                  onNavigate={navigate}
                  isSignedIn={Boolean(firebaseUser)}
                  onSignIn={handleSignIn}
                  signingIn={signingIn}
                />
              )}
              {route.page === 'services' && (
                <ServicesPage
                  onNavigate={navigate}
                  isSignedIn={Boolean(firebaseUser)}
                  onSignIn={handleSignIn}
                />
              )}
              {route.page === 'about' && (
                <AboutPage
                  onNavigate={navigate}
                  isSignedIn={Boolean(firebaseUser)}
                  onSignIn={handleSignIn}
                />
              )}
              {route.page === 'blog' && (
                <BlogPage
                  posts={blogPosts}
                  onPostsUpdated={setBlogPosts}
                  slug={route.slug}
                  onNavigate={navigate}
                  isSignedIn={Boolean(firebaseUser)}
                  onSignIn={handleSignIn}
                />
              )}
              {route.page === 'contact' && <ContactPage />}
              {route.page === 'portal' && !firebaseUser && (
                <section className="mx-auto max-w-lg px-6 py-24 text-center space-y-5">
                  <p className="text-xs font-medium text-emerald-700">
                    Student, Driver & Admin Transit Portal
                  </p>
                  <h1 className="text-3xl font-bold text-slate-900">
                    Sign in with Google to access your transit console
                  </h1>
                  <p className="text-sm text-slate-600 leading-relaxed">
                    Book interstate rides, split Naira wallet fares, view offline
                    boarding PINs, stream live GPS trips, or manage campus fleet
                    operations.
                  </p>
                  <div className="pt-2 flex justify-center gap-3">
                    <button
                      type="button"
                      onClick={handleSignIn}
                      disabled={signingIn}
                      className="rounded-lg bg-emerald-600 px-5 py-3 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60 cursor-pointer"
                    >
                      {signingIn ? 'Connecting...' : 'Continue with Google'}
                    </button>
                    <button
                      type="button"
                      onClick={() => navigate({ page: 'home' })}
                      className="rounded-lg border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer"
                    >
                      Back to Website
                    </button>
                  </div>
                </section>
              )}
            </Suspense>
          </main>

          <SiteFooter
            onNavigate={navigate}
            isSignedIn={Boolean(firebaseUser)}
            onSignIn={handleSignIn}
          />
        </>
      )}

      {/* Toast Feedback */}
      {toast && (
        <div
          role="status"
          className={`fixed top-16 right-4 z-50 flex items-center gap-2.5 rounded-xl border px-4 py-3 text-xs font-medium shadow-lg max-w-sm ${
            toast.type === 'error'
              ? 'border-red-200 bg-red-50 text-red-900'
              : toast.type === 'info'
                ? 'border-slate-200 bg-white text-slate-900'
                : 'border-emerald-200 bg-emerald-50 text-emerald-950'
          }`}
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span className="flex-1">{toast.text}</span>
          <button
            type="button"
            onClick={clearToast}
            className="p-0.5 hover:opacity-70"
            aria-label="Dismiss notification"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      <OfflineIndicator queuedCount={outbox.length} />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AppProvider>
        <MainShell />
      </AppProvider>
    </ErrorBoundary>
  );
}
