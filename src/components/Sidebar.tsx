import {
  LayoutDashboard,
  FilePlus2,
  FileCheck2,
  Info,
  Settings,
  X,
} from 'lucide-react';
import type { ViewId } from '../types';
import { BrandMark } from './BrandMark';

interface SidebarProps {
  activeView: ViewId;
  onSelectView: (view: ViewId) => void;
  hasActiveAnalysis: boolean;
  totalAnalyses: number;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

const NAV_ITEMS: Array<{
  id: ViewId;
  label: string;
  icon: typeof LayoutDashboard;
}> = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'analyze', label: 'New Analysis', icon: FilePlus2 },
  { id: 'results', label: 'Analysis Results', icon: FileCheck2 },
  { id: 'about', label: 'About ReqProof AI', icon: Info },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export function Sidebar({
  activeView,
  onSelectView,
  hasActiveAnalysis,
  totalAnalyses,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  const handleNav = (view: ViewId) => {
    onSelectView(view);
    onCloseMobile();
  };

  const navContent = (
    <div className="flex h-full flex-col bg-[#0B1F3A] text-white">
      <div className="flex items-center justify-between border-b border-white/10 px-6 py-5">
        <button
          type="button"
          onClick={() => handleNav('dashboard')}
          className="flex items-center gap-3 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#079669]"
        >
          <BrandMark size={32} className="shrink-0" />
          <div className="min-w-0">
            <div className="font-display text-base font-bold tracking-tight text-white whitespace-nowrap">
              ReqProof AI
            </div>
            <div className="text-[11px] leading-tight text-slate-300 tracking-[0.01em] whitespace-nowrap">
              Evidence-based briefs
            </div>
          </div>
        </button>
        <button
          type="button"
          onClick={onCloseMobile}
          className="rounded-md p-1.5 text-slate-300 transition-colors hover:bg-white/10 hover:text-white lg:hidden"
          aria-label="Close navigation menu"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <nav className="flex-1 space-y-1 px-3 py-5" aria-label="Main navigation">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeView === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleNav(item.id)}
              className={`group flex w-full items-center justify-between rounded-lg px-3.5 py-2.5 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                isActive
                  ? 'bg-[#079669] text-white'
                  : 'text-slate-200 hover:bg-white/10 hover:text-white'
              }`}
            >
              <span className="flex items-center gap-3 min-w-0">
                <Icon
                  className={`h-4 w-4 shrink-0 ${
                    isActive
                      ? 'text-white'
                      : 'text-slate-400 group-hover:text-white'
                  }`}
                />
                <span className="truncate">{item.label}</span>
              </span>
              {item.id === 'results' && hasActiveAnalysis && (
                <span
                  className={`text-xs font-mono tabular-nums ${
                    isActive ? 'text-white/90' : 'text-slate-400'
                  }`}
                >
                  Open
                </span>
              )}
              {item.id === 'dashboard' && totalAnalyses > 0 && (
                <span
                  className={`text-xs font-mono tabular-nums ${
                    isActive ? 'text-white/90' : 'text-slate-400'
                  }`}
                >
                  {totalAnalyses}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      <div className="border-t border-white/10 px-5 py-4">
        <p className="text-xs leading-relaxed text-slate-300">
          Every Requirement Needs Evidence.
        </p>
        <p className="mt-1 text-[11px] text-slate-400">
          Round 2 · Draft Brief Analysis
        </p>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden w-64 shrink-0 lg:sticky lg:top-0 lg:block lg:h-screen">
        {navContent}
      </aside>

      {mobileOpen && (
        <div
          className="fixed inset-0 z-50 flex lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Mobile navigation"
        >
          <div
            className="fixed inset-0 bg-[#071529]/60 backdrop-blur-[1px]"
            onClick={onCloseMobile}
          />
          <div className="relative z-10 w-64 max-w-[82vw] h-full shadow-2xl">
            {navContent}
          </div>
        </div>
      )}
    </>
  );
}
