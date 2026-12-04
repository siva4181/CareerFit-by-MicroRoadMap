import { Suspense, lazy, useEffect, useMemo, useState } from 'react';
import type {
  PersonaMode,
  PublicRoute,
  ResumeData,
  TemplateId,
  UserSession,
  WorkspaceTab,
} from './types/careerfit';
import { storageService } from './lib/storage';
import { EMPLOYEE_SAMPLE_RESUME, FRESHER_SAMPLE_RESUME } from './lib/personaSamples';
import { applyRouteSeo } from './lib/seo';
import { initAnalyticsOnIdle, trackPageView } from './lib/analytics';
import { PublicNavbar } from './components/PublicNavbar';
import { PublicHomeView } from './components/PublicHomeView';
import { OfflineIndicator } from './components/PWAStatus';
import { PWAInstallBanner } from './components/PWAInstallBanner';
import { LoginModal } from './components/LoginModal';

// Lazy-loaded route chunks for instant initial / render & background prefetching
const loadFeaturesPage = () => import('./components/PublicFeaturesPage');
const loadSecondaryPages = () => import('./components/PublicSecondaryPages');
const loadResourcesPage = () => import('./components/PublicResourcesPage');
const loadWorkspaceShell = () => import('./components/WorkspaceShell');
const loadWorkspaceBuilder = () => import('./components/WorkspaceBuilder');
const PublicFeaturesPage = lazy(() =>
  loadFeaturesPage().then((m) => ({ default: m.PublicFeaturesPage }))
);
const PublicSecondaryPages = lazy(() =>
  loadSecondaryPages().then((m) => ({ default: m.PublicSecondaryPages }))
);
const PublicResourcesPage = lazy(() =>
  loadResourcesPage().then((m) => ({ default: m.PublicResourcesPage }))
);
const WorkspaceShell = lazy(() =>
  loadWorkspaceShell().then((m) => ({ default: m.WorkspaceShell }))
);
const WorkspaceBuilder = lazy(() =>
  loadWorkspaceBuilder().then((m) => ({ default: m.WorkspaceBuilder }))
);

function parsePublicRoute(pathname: string): PublicRoute {
  if (pathname === '/builder') return '/builder';
  if (pathname === '/features') return '/features';
  if (pathname === '/templates') return '/templates';
  if (pathname === '/ats-checker') return '/ats-checker';
  if (pathname === '/resources') return '/resources';
  return '/';
}

const RouteFallback = () => (
  <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-12">
    <div className="h-6 w-48 bg-[#F3F4F6] rounded mb-4" />
    <div className="h-32 w-full bg-[#F9FAFB] border border-[#E5E7EB] rounded-xl" />
  </div>
);

export default function App() {
  const [publicRoute, setPublicRoute] = useState<PublicRoute>(() =>
    parsePublicRoute(window.location.pathname)
  );
  const [persona, setPersona] = useState<PersonaMode>(() => storageService.getPersona());
  const [session, setSession] = useState<UserSession | null>(() => storageService.getSession());
  const [resumes, setResumes] = useState<ResumeData[]>(() => storageService.getSavedResumes());
  const [activeResumeId, setActiveResumeId] = useState<string>(() =>
    storageService.getActiveResumeId()
  );

  const [workspaceTab, setWorkspaceTab] = useState<WorkspaceTab>('builder');
  const [showLoginModal, setShowLoginModal] = useState(false);
  const [pendingTemplatePref, setPendingTemplatePref] = useState<TemplateId | undefined>(undefined);
  const [pendingTabPref, setPendingTabPref] = useState<WorkspaceTab>('builder');

  // Prefetch all secondary public pages & gated workspace chunks in background after first render
  useEffect(() => {
    const prefetchAll = () => {
      void loadFeaturesPage();
      void loadSecondaryPages();
      void loadResourcesPage();
      void loadWorkspaceShell();
      void loadWorkspaceBuilder();
    };

    if ('requestIdleCallback' in window) {
      (window as unknown as { requestIdleCallback: (cb: () => void) => void }).requestIdleCallback(
        prefetchAll
      );
    } else {
      setTimeout(prefetchAll, 300);
    }

    initAnalyticsOnIdle();
  }, []);

  useEffect(() => {
    const onPopState = () => {
      setPublicRoute(parsePublicRoute(window.location.pathname));
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  useEffect(() => {
    const activePath: PublicRoute = session ? '/' : publicRoute;
    const meta = applyRouteSeo(activePath);
    trackPageView(activePath, meta.title);
  }, [publicRoute, session]);

  const navigatePublic = (next: PublicRoute) => {
    setPublicRoute(next);
    if (window.location.pathname !== next) {
      window.history.pushState({}, '', next);
    }
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const handlePersonaChange = (next: PersonaMode) => {
    setPersona(next);
    storageService.setPersona(next);
    const targetSampleId =
      next === 'fresher' ? FRESHER_SAMPLE_RESUME.id : EMPLOYEE_SAMPLE_RESUME.id;
    const match = resumes.find((r) => r.id === targetSampleId);
    if (match) {
      setActiveResumeId(match.id);
      storageService.setActiveResumeId(match.id);
    }
  };

  const activeResume = useMemo(
    () => resumes.find((r) => r.id === activeResumeId) ?? resumes[0] ?? FRESHER_SAMPLE_RESUME,
    [resumes, activeResumeId]
  );

  const handleEnterWorkspace = (templatePref?: TemplateId, targetTab: WorkspaceTab = 'builder') => {
    if (!session) {
      setPendingTemplatePref(templatePref);
      setPendingTabPref(targetTab);
      setShowLoginModal(true);
      return;
    }

    if (templatePref) {
      const updated = resumes.map((r) =>
        r.id === activeResume.id ? { ...r, templateId: templatePref } : r
      );
      setResumes(updated);
      storageService.saveAllResumes(updated);
    }

    setWorkspaceTab(targetTab);
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const handlePublicToolSelect = (tab: WorkspaceTab) => {
    if (tab === 'builder') {
      navigatePublic('/builder');
    } else if (tab === 'ats-checker') {
      navigatePublic('/ats-checker');
    } else if (tab === 'home') {
      navigatePublic('/');
    } else {
      handleEnterWorkspace(undefined, tab);
    }
  };

  const handleLoginSuccess = (newSession: UserSession) => {
    setSession(newSession);
    storageService.setSession(newSession);
    setShowLoginModal(false);

    if (pendingTemplatePref) {
      const updated = resumes.map((r) =>
        r.id === activeResume.id ? { ...r, templateId: pendingTemplatePref } : r
      );
      setResumes(updated);
      storageService.saveAllResumes(updated);
      setPendingTemplatePref(undefined);
    }

    setWorkspaceTab(pendingTabPref || 'builder');
    setPendingTabPref('builder');
  };

  const handleUpdateActiveResume = (next: ResumeData) => {
    const updated = resumes.map((r) => (r.id === next.id ? next : r));
    setResumes(updated);
    storageService.saveAllResumes(updated);
  };

  const handleDeleteAllData = () => {
    storageService.deleteAllMyData();
    setSession(null);
    setPersona('fresher');
    const defaults = storageService.getSavedResumes();
    setResumes(defaults);
    setActiveResumeId(defaults[0].id);
    navigatePublic('/');
  };

  const handleSignOut = () => {
    storageService.setSession(null);
    setSession(null);
    navigatePublic('/');
  };

  if (session) {
    return (
      <>
        <PWAInstallBanner />
        <Suspense fallback={<RouteFallback />}>
          <WorkspaceShell
            activeTab={workspaceTab}
            persona={persona}
            activeResume={activeResume}
            session={session}
            onTabChange={setWorkspaceTab}
            onUpdateActiveResume={handleUpdateActiveResume}
            onPersonaChange={handlePersonaChange}
            onDeleteAllData={handleDeleteAllData}
            onSignOut={handleSignOut}
          />
        </Suspense>
        <OfflineIndicator />
      </>
    );
  }

  return (
    <div className="min-h-screen bg-white flex flex-col">
      <PWAInstallBanner />
      <PublicNavbar
        currentRoute={publicRoute}
        onNavigate={navigatePublic}
        onEnterWorkspace={() => handleEnterWorkspace()}
      />

      {publicRoute === '/' && (
        <PublicHomeView
          persona={persona}
          onNavigate={navigatePublic}
          onPersonaChange={handlePersonaChange}
          onEnterWorkspace={handleEnterWorkspace}
        />
      )}

      {publicRoute === '/builder' && (
        <div className="flex-1 w-full">
          <Suspense fallback={<RouteFallback />}>
            <WorkspaceBuilder
              resume={activeResume}
              persona={persona}
              onUpdateResume={handleUpdateActiveResume}
              onPersonaChange={handlePersonaChange}
              session={session}
              onRequireLogin={() => setShowLoginModal(true)}
              onNavigatePublic={navigatePublic}
              onEnterBuilder={handleEnterWorkspace}
              onNavigateTool={handlePublicToolSelect}
            />
          </Suspense>
        </div>
      )}

      {publicRoute === '/features' && (
        <Suspense fallback={<RouteFallback />}>
          <PublicFeaturesPage
            persona={persona}
            onNavigate={navigatePublic}
            onEnterWorkspace={handleEnterWorkspace}
          />
        </Suspense>
      )}

      {(publicRoute === '/templates' || publicRoute === '/ats-checker') && (
        <Suspense fallback={<RouteFallback />}>
          <PublicSecondaryPages
            route={publicRoute}
            persona={persona}
            onNavigate={navigatePublic}
            onEnterWorkspace={handleEnterWorkspace}
            onNavigateTool={handlePublicToolSelect}
          />
        </Suspense>
      )}

      {publicRoute === '/resources' && (
        <Suspense fallback={<RouteFallback />}>
          <PublicResourcesPage
            onNavigate={navigatePublic}
            onEnterWorkspace={() => handleEnterWorkspace()}
          />
        </Suspense>
      )}

      <LoginModal
        isOpen={showLoginModal}
        onClose={() => setShowLoginModal(false)}
        onSuccess={handleLoginSuccess}
        persona={persona}
      />

      <OfflineIndicator />
    </div>
  );
}
