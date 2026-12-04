import React, { Suspense, lazy, useEffect } from 'react';
import { FileSearch, FileText, Sparkles, Target } from 'lucide-react';
import type { PersonaMode, PublicRoute, ResumeData, TemplateId, UserSession, WorkspaceTab } from '../types/careerfit';
import { ThemeToggleButton } from './ThemeToggleButton';

const loadWorkspaceHome = () => import('./WorkspaceHome');
const loadWorkspaceBuilder = () => import('./WorkspaceBuilder');
const loadWorkspaceOptimizer = () => import('./WorkspaceOptimizer');
const loadWorkspaceFitAndOptimize = () => import('./WorkspaceFitAndOptimize');
const loadPublicAtsCheckerPage = () => import('./PublicAtsCheckerPage');

const WorkspaceHome = lazy(() => loadWorkspaceHome().then((m) => ({ default: m.WorkspaceHome })));
const WorkspaceBuilder = lazy(() =>
  loadWorkspaceBuilder().then((m) => ({ default: m.WorkspaceBuilder }))
);
const WorkspaceOptimizer = lazy(() =>
  loadWorkspaceOptimizer().then((m) => ({ default: m.WorkspaceOptimizer }))
);
const WorkspaceFitAndOptimize = lazy(() =>
  loadWorkspaceFitAndOptimize().then((m) => ({ default: m.WorkspaceFitAndOptimize }))
);
const PublicAtsCheckerPage = lazy(() =>
  loadPublicAtsCheckerPage().then((m) => ({ default: m.PublicAtsCheckerPage }))
);

interface WorkspaceShellProps {
  activeTab: WorkspaceTab;
  persona: PersonaMode;
  activeResume: ResumeData;
  session?: UserSession | null;
  onTabChange: (tab: WorkspaceTab) => void;
  onUpdateActiveResume: (next: ResumeData) => void;
  onPersonaChange?: (next: PersonaMode) => void;
  onDeleteAllData: () => void;
  onSignOut: () => void;
}

export const WorkspaceShell: React.FC<WorkspaceShellProps> = ({
  activeTab,
  persona,
  activeResume,
  session,
  onTabChange,
  onUpdateActiveResume,
  onPersonaChange,
  onDeleteAllData,
  onSignOut,
}) => {
  useEffect(() => {
    const prefetchTabs = () => {
      void loadWorkspaceHome();
      void loadWorkspaceBuilder();
      void loadWorkspaceOptimizer();
      void loadWorkspaceFitAndOptimize();
      void loadPublicAtsCheckerPage();
    };
    if ('requestIdleCallback' in window) {
      (window as unknown as { requestIdleCallback: (cb: () => void) => void }).requestIdleCallback(
        prefetchTabs
      );
    } else {
      const id = setTimeout(prefetchTabs, 250);
      return () => clearTimeout(id);
    }
  }, []);
  const tabs: { id: WorkspaceTab; label: string; shortLabel: string; icon: React.ReactNode }[] = [
    { id: 'builder', label: 'AI Builder', shortLabel: 'AI Builder', icon: <FileText className="w-4 h-4" /> },
    { id: 'optimizer', label: 'AI Optimizer', shortLabel: 'AI Optimizer', icon: <Sparkles className="w-4 h-4" /> },
    {
      id: 'ats-checker',
      label: 'AI ATS Score',
      shortLabel: 'AI ATS Score',
      icon: <FileSearch className="w-4 h-4" />,
    },
    { id: 'jd-match', label: 'AI Job Fit', shortLabel: 'AI Job Fit', icon: <Target className="w-4 h-4" /> },
  ];

  const handleApplySummaryAndSkills = (summary: string, skills: string[]) => {
    const existing = Array.isArray(activeResume?.skills) ? activeResume.skills : [];
    const mergedSkills = Array.from(new Set([...skills, ...existing])).slice(0, 18);
    onUpdateActiveResume({
      ...activeResume,
      summary,
      skills: mergedSkills,
      updatedAt: new Date().toISOString(),
    });
    onTabChange('builder');
  };

  const handleApplyBulletUpdate = (beforeText: string, afterText: string) => {
    if (typeof afterText !== 'string' || !afterText.trim()) return;
    const normalizedBefore = (typeof beforeText === 'string' ? beforeText : '').trim().toLowerCase();
    let updated = false;

    const nextExperience = activeResume.experience.map((exp) => ({
      ...exp,
      bullets: (Array.isArray(exp.bullets) ? exp.bullets : []).map((b) => {
        if (!updated && typeof b === 'string' && b.trim().toLowerCase() === normalizedBefore) {
          updated = true;
          return afterText;
        }
        return b;
      }),
    }));

    const nextProjects = activeResume.projects.map((proj) => ({
      ...proj,
      bullets: (Array.isArray(proj.bullets) ? proj.bullets : []).map((b) => {
        if (!updated && typeof b === 'string' && b.trim().toLowerCase() === normalizedBefore) {
          updated = true;
          return afterText;
        }
        return b;
      }),
    }));

    if (!updated && nextExperience.length > 0) {
      nextExperience[0] = {
        ...nextExperience[0],
        bullets: [afterText, ...nextExperience[0].bullets],
      };
    }

    onUpdateActiveResume({
      ...activeResume,
      experience: nextExperience,
      projects: nextProjects,
      updatedAt: new Date().toISOString(),
    });
  };

  const handlePublicAtsNavigate = (route: PublicRoute) => {
    if (route === '/') {
      onTabChange('home');
    } else if (route === '/ats-checker') {
      onTabChange('ats-checker');
    } else {
      onTabChange('builder');
    }
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const handlePublicAtsEnterWorkspace = (templatePref?: TemplateId) => {
    if (templatePref) {
      onUpdateActiveResume({
        ...activeResume,
        templateId: templatePref,
        updatedAt: new Date().toISOString(),
      });
    }
    onTabChange('builder');
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  return (
    <div className="min-h-screen careerfit-wave-bg flex flex-col pb-20 md:pb-8">
      {/* Clean Minimal App Bar: Enlarged CareerFit + Strictly 4 Sections */}
      <header className="no-print sticky top-0 z-40 bg-white/95 backdrop-blur-sm border-b border-[#E5E7EB]">
        <div className="max-w-[1320px] mx-auto px-4 sm:px-6 h-20 flex items-center justify-between gap-8">
          <button
            type="button"
            onClick={() => onTabChange('home')}
            aria-label="MicroRoadmap Home"
            aria-current={activeTab === 'home' ? 'page' : undefined}
            className="inline-flex items-center gap-3 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#2563EB] rounded-lg px-1.5 py-1 hover:bg-[#F9FAFB] transition-colors"
          >
            <svg width="32" height="32" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <rect width="24" height="24" rx="6" fill="#2563EB" />
              <path
                d="M7.5 12.2L10.4 15.1L16.8 8.7"
                stroke="#FFFFFF"
                strokeWidth="2.3"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            <div className="flex flex-col">
              <span className="font-display font-black text-xl tracking-tight text-[#111827] leading-tight">
                MicroRoadMap
              </span>
              <span className="text-[11px] font-bold text-[#2563EB] tracking-wide leading-none">
                CareerFit
              </span>
            </div>
          </button>

          <div className="flex items-center gap-3">
            <nav className="hidden md:flex items-center gap-2" aria-label="Workspace navigation">
              {tabs.map((tab) => {
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => onTabChange(tab.id)}
                    className={`px-4 py-2 text-sm font-semibold rounded-lg whitespace-nowrap shrink-0 transition-colors ${
                      active
                        ? 'bg-[#F5F3FF] text-[#5B46F6]'
                        : 'text-[#374151] hover:text-[#111827] hover:bg-[#F9FAFB]'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </nav>

            <ThemeToggleButton />
          </div>
        </div>
      </header>

      {/* Main Workspace Content */}
      {activeTab === 'home' ? (
        <main className="flex-1 max-w-[1320px] w-full mx-auto px-4 sm:px-6 pt-7 pb-10">
          <Suspense
            fallback={
              <div className="bg-white border border-[#E5E7EB] rounded-2xl p-8 h-64 animate-pulse" />
            }
          >
            <WorkspaceHome activeResume={activeResume} onNavigateTab={onTabChange} />
          </Suspense>
        </main>
      ) : (
        <div className="flex-1 w-full">
          <Suspense
            fallback={
              <div className="max-w-[1140px] mx-auto px-4 sm:px-6 py-10">
                <div className="bg-white border border-[#E5E7EB] rounded-2xl p-8 h-64 animate-pulse" />
              </div>
            }
          >
            {activeTab === 'ats-checker' && (
              <PublicAtsCheckerPage
                onNavigate={handlePublicAtsNavigate}
                onEnterWorkspace={handlePublicAtsEnterWorkspace}
                onNavigateTool={(tab) => {
                  onTabChange(tab);
                  window.scrollTo({ top: 0, behavior: 'auto' });
                }}
              />
            )}

            {activeTab === 'builder' && (
              <WorkspaceBuilder
                resume={activeResume}
                persona={persona}
                onUpdateResume={onUpdateActiveResume}
                onPersonaChange={onPersonaChange}
                session={session}
                onNavigatePublic={handlePublicAtsNavigate}
                onEnterBuilder={handlePublicAtsEnterWorkspace}
                onNavigateTool={(tab) => {
                  onTabChange(tab);
                  window.scrollTo({ top: 0, behavior: 'auto' });
                }}
              />
            )}

            {activeTab === 'optimizer' && (
              <WorkspaceOptimizer
                persona={persona}
                activeResume={activeResume}
                onApplyOptimizedResume={(nextResume) => {
                  onUpdateActiveResume(nextResume);
                  onTabChange('builder');
                }}
                onNavigatePublic={handlePublicAtsNavigate}
                onEnterBuilder={handlePublicAtsEnterWorkspace}
                onNavigateTool={(tab) => {
                  onTabChange(tab);
                  window.scrollTo({ top: 0, behavior: 'auto' });
                }}
              />
            )}

            {activeTab === 'jd-match' && (
              <WorkspaceFitAndOptimize
                mode="jd-match"
                persona={persona}
                activeResume={activeResume}
                onNavigateTab={onTabChange}
                onApplySummaryAndSkills={handleApplySummaryAndSkills}
                onApplyBulletUpdate={handleApplyBulletUpdate}
                onNavigatePublic={handlePublicAtsNavigate}
                onEnterBuilder={handlePublicAtsEnterWorkspace}
                onNavigateTool={(tab) => {
                  onTabChange(tab);
                  window.scrollTo({ top: 0, behavior: 'auto' });
                }}
              />
            )}
          </Suspense>
        </div>
      )}

      {/* Subtle Footer Controls */}
      <footer className="no-print max-w-[1320px] w-full mx-auto px-4 sm:px-6 pt-4 pb-6 border-t border-[#E5E7EB] flex flex-wrap items-center justify-between gap-4 text-xs text-[#6B7280]">
        <span>CareerFit</span>
        <div className="flex items-center gap-5">
          <button type="button" onClick={onSignOut} className="hover:text-[#111827]">
            Exit Workspace
          </button>
          <button type="button" onClick={onDeleteAllData} className="hover:text-[#DC2626]">
            Clear Local Data
          </button>
        </div>
      </footer>

      {/* Mobile Bottom Navigation: Strictly 4 Sections */}
      <nav
        aria-label="Mobile workspace navigation"
        className="no-print md:hidden fixed bottom-0 inset-x-0 z-40 bg-white border-t border-[#E5E7EB] grid grid-cols-4"
      >
        {tabs.map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onTabChange(tab.id)}
              className={`min-h-[52px] flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium ${
                active ? 'text-[#5B46F6]' : 'text-[#6B7280]'
              }`}
            >
              {tab.icon}
              <span>{tab.shortLabel}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
};
