import { useState } from 'react';
import { Menu } from 'lucide-react';
import type { ViewId } from '../types';

interface TopBarProps {
  activeView: ViewId;
  workspaceName: string;
  reviewerName: string;
  onOpenMobileMenu: () => void;
  onStartNewAnalysis: () => void;
}

const VIEW_TITLES: Record<ViewId, string> = {
  dashboard: 'Dashboard',
  analyze: 'New Analysis',
  results: 'Analysis Results',
  about: 'About ReqProof AI',
  settings: 'Settings',
};

const AVATAR_URL = '/src/assets/images/profile_architect_avatar_1797997023848.jpg';

export function TopBar({
  activeView,
  workspaceName,
  reviewerName,
  onOpenMobileMenu,
  onStartNewAnalysis,
}: TopBarProps) {
  const [imgFailed, setImgFailed] = useState(false);

  const initials = reviewerName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('') || 'EV';

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-[#DCE3EC] bg-white px-4 sm:px-6 lg:px-8">
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          className="rounded-lg p-2 text-[#0B1F3A] transition-colors hover:bg-[#F3F6F9] lg:hidden shrink-0"
          aria-label="Open navigation menu"
        >
          <Menu className="h-5 w-5" />
        </button>

        <div className="flex items-center gap-2 text-sm min-w-0">
          <span className="hidden text-[#69788B] sm:inline whitespace-nowrap shrink-0 truncate max-w-[200px]">
            {workspaceName}
          </span>
          <span className="hidden text-[#CBD5E1] sm:inline" aria-hidden="true">
            /
          </span>
          <span className="font-display font-semibold text-[#0B1F3A] whitespace-nowrap shrink-0">
            {VIEW_TITLES[activeView]}
          </span>
        </div>
      </div>

      <div className="flex items-center gap-4 shrink-0">
        {activeView !== 'analyze' && (
          <button
            type="button"
            onClick={onStartNewAnalysis}
            className="hidden sm:inline-flex items-center justify-center rounded-lg bg-[#079669] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#057A55] whitespace-nowrap shrink-0 cursor-pointer"
          >
            New Analysis
          </button>
        )}

        <div className="flex items-center gap-2.5 pl-1 shrink-0">
          {!imgFailed ? (
            <img
              src={AVATAR_URL}
              alt={reviewerName}
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className="h-8 w-8 rounded-full object-cover object-top border border-[#DCE3EC]"
            />
          ) : (
            <div
              className="flex h-8 w-8 items-center justify-center rounded-full bg-[#0B1F3A] text-xs font-semibold text-white"
              aria-hidden="true"
            >
              {initials}
            </div>
          )}
          <span className="hidden md:inline text-sm font-medium text-[#0B1F3A] whitespace-nowrap">
            {reviewerName}
          </span>
        </div>
      </div>
    </header>
  );
}
