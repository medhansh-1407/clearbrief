import { useMemo, useState } from 'react';
import {
  FolderOpen,
  LayoutDashboard,
  Moon,
  Plus,
  Search,
  Settings,
  Sun,
  Users,
} from 'lucide-react';
import type { AppRoute, ProjectBrief } from '../types';
import { Avatar } from './Avatar';
import { BrandMark } from './BrandMark';

interface SidebarProps {
  route: AppRoute;
  projects: ProjectBrief[];
  activeProjectId: string;
  onSelectProject: (id: string, targetRoute?: 'dashboard' | 'project') => void;
  onNavigate: (route: AppRoute) => void;
  onOpenTeam: () => void;
  onNewBrief: () => void;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  isCloudSynced: boolean;
  userEmail?: string;
}

export function Sidebar({
  route,
  projects,
  activeProjectId,
  onSelectProject,
  onNavigate,
  onOpenTeam,
  onNewBrief,
  theme,
  onToggleTheme,
  isCloudSynced,
  userEmail,
}: SidebarProps) {
  const [search, setSearch] = useState('');

  const filteredProjects = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return projects;
    return projects.filter(
      (p) =>
        p.title.toLowerCase().includes(q) ||
        p.originalRequest.toLowerCase().includes(q) ||
        p.status.toLowerCase().includes(q)
    );
  }, [projects, search]);

  const statusClasses = (status: ProjectBrief['status']) => {
    switch (status) {
      case 'New':
        return 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary';
      case 'In Progress':
        return 'bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container';
      default:
        return 'bg-light-surface-container-high dark:bg-dark-surface-container-high text-light-on-surface dark:text-dark-on-surface';
    }
  };

  return (
    <aside className="w-full lg:w-[292px] shrink-0 bg-light-surface-container-low dark:bg-dark-surface-container-low border-b lg:border-b-0 lg:border-r border-light-outline-variant dark:border-dark-outline-variant p-4 lg:p-5 flex flex-col justify-between gap-5 lg:min-h-screen lg:sticky lg:top-0 lg:h-screen">
      <div className="flex flex-col gap-4 min-h-0 flex-1 overflow-hidden">
        {/* Top Row: Brand + History/Theme */}
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => onNavigate('dashboard')}
            className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary rounded-lg"
          >
            <BrandMark size="sm" />
          </button>
          <div className="flex items-center gap-1.5">
            <span className="text-xs font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant mr-1">
              History
            </span>
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              className="inline-flex items-center justify-center w-8 h-8 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface transition-colors"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* Settings Route Compact Nav */}
        {route === 'settings' ? (
          <nav aria-label="Workspace navigation" className="flex flex-col gap-1.5">
            <button
              type="button"
              onClick={() => onNavigate('dashboard')}
              className="flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container dark:hover:bg-dark-surface-container hover:text-light-on-surface dark:hover:text-dark-on-surface transition-colors text-left"
            >
              <LayoutDashboard className="w-4 h-4 shrink-0" />
              <span>Dashboard</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('project')}
              className="flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container dark:hover:bg-dark-surface-container hover:text-light-on-surface dark:hover:text-dark-on-surface transition-colors text-left"
            >
              <FolderOpen className="w-4 h-4 shrink-0" />
              <span>Projects</span>
            </button>
          </nav>
        ) : (
          <>
            {/* Search Requests */}
            <div className="flex items-center gap-2">
              <label className="relative flex items-center flex-1 min-w-0">
                <Search
                  className="w-4 h-4 text-light-on-surface-variant dark:text-dark-on-surface-variant absolute left-3 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search requests..."
                  aria-label="Search past requests"
                  className="w-full pl-9 pr-3 py-2 rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-sm text-light-on-surface dark:text-dark-on-surface placeholder:text-light-outline dark:placeholder:text-dark-outline focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none transition-colors"
                />
              </label>
              <button
                type="button"
                onClick={onNewBrief}
                title="New client brief"
                aria-label="New client brief"
                className="inline-flex items-center justify-center w-9 h-9 shrink-0 rounded-lg bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary hover:bg-light-primary-container transition-colors"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>

            {/* Project History Cards */}
            <nav
              aria-label="Past requests"
              className="flex flex-col gap-2.5 overflow-y-auto pr-0.5 flex-1 min-h-0"
            >
              {filteredProjects.map((project) => {
                const isActive = project.id === activeProjectId;
                return (
                  <button
                    key={project.id}
                    type="button"
                    onClick={() =>
                      onSelectProject(project.id, route === 'project' ? 'project' : 'dashboard')
                    }
                    className={`w-full text-left block bg-light-surface-container-lowest dark:bg-dark-surface-container rounded-lg p-3.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary ${
                      isActive
                        ? 'border-2 border-light-primary dark:border-dark-primary shadow-sm'
                        : 'border border-light-outline-variant dark:border-dark-outline-variant hover:border-light-primary/70 dark:hover:border-dark-primary/70'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <h3 className="text-[14px] font-semibold text-light-on-surface dark:text-dark-on-surface leading-snug line-clamp-2">
                        {project.title}
                      </h3>
                      <span
                        className={`shrink-0 px-2 py-0.5 rounded-full text-[11px] font-semibold whitespace-nowrap ${statusClasses(
                          project.status
                        )}`}
                      >
                        {project.status}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2 mt-2">
                      <span className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                        {project.dateLabel}
                      </span>
                      <div className="flex -space-x-2">
                        {project.assignedMemberKeys.slice(0, 3).map((key) => (
                          <Avatar key={key} avatarKey={key} size="sm" ring />
                        ))}
                      </div>
                    </div>
                  </button>
                );
              })}

              {filteredProjects.length === 0 && (
                <div className="p-4 rounded-lg border border-dashed border-light-outline-variant dark:border-dark-outline-variant text-center">
                  <p className="text-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    No briefs match "{search}"
                  </p>
                </div>
              )}
            </nav>

            {/* Quick view switcher between Brief Editor & Project Timeline */}
            <div className="flex items-center gap-1 p-1 rounded-lg bg-light-surface-container dark:bg-dark-surface-container-high">
              <button
                type="button"
                onClick={() => onNavigate('dashboard')}
                className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 px-2.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
                  route === 'dashboard'
                    ? 'bg-light-surface-container-lowest dark:bg-dark-surface-container-low text-light-on-surface dark:text-dark-on-surface shadow-sm'
                    : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface'
                }`}
              >
                <LayoutDashboard className="w-3.5 h-3.5" />
                <span>Brief Studio</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate('project')}
                className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 px-2.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
                  route === 'project'
                    ? 'bg-light-surface-container-lowest dark:bg-dark-surface-container-low text-light-on-surface dark:text-dark-on-surface shadow-sm'
                    : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface'
                }`}
              >
                <FolderOpen className="w-3.5 h-3.5" />
                <span>Project View</span>
              </button>
            </div>
          </>
        )}
      </div>

      {/* Sidebar Footer: Account hint + Team & Settings */}
      <div className="pt-4 border-t border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-3">
        <div className="flex items-center justify-between text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant px-0.5">
          <span className="truncate max-w-[175px]" title={userEmail || 'Local workspace'}>
            {isCloudSynced ? userEmail : 'Local workspace session'}
          </span>
          <button
            type="button"
            onClick={() => onNavigate('login')}
            className="font-semibold text-light-primary dark:text-dark-primary hover:underline whitespace-nowrap shrink-0"
          >
            {isCloudSynced ? 'Switch' : 'Sign in'}
          </button>
        </div>

        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={onOpenTeam}
            className="flex-1 inline-flex items-center justify-center gap-2 px-3 py-2 rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface hover:border-light-primary dark:hover:border-dark-primary text-xs font-semibold transition-colors whitespace-nowrap"
          >
            <Users className="w-4 h-4 text-light-primary dark:text-dark-primary" />
            <span>Team</span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('settings')}
            aria-current={route === 'settings' ? 'page' : undefined}
            className={`flex-1 inline-flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
              route === 'settings'
                ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container dark:hover:bg-dark-surface-container hover:text-light-on-surface dark:hover:text-dark-on-surface'
            }`}
          >
            <Settings className="w-4 h-4" />
            <span>Settings</span>
          </button>
        </div>
      </div>
    </aside>
  );
}
