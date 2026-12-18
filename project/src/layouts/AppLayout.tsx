import { useCallback, useRef } from 'react';
import { Link, Outlet, useLocation, useNavigate } from 'react-router';

import { useDocumentLanguage } from '../libs/i18n/useDocumentLanguage';
import { useStrings } from '../libs/i18n/useStrings';
import { buildPath } from '../libs/routing/buildPath';
import { ROUTES } from '../libs/routing/constants/routes';
import type { AppSection } from '../libs/routing/constants/sections';
import { findSection } from '../libs/routing/findSection';
import { hasHistoryBehind } from '../libs/routing/hasHistoryBehind';
import { useTelegramBackButton } from '../libs/telegram/useTelegramBackButton';
import './appLayout.css';
import { useKeepFocusOutOfBars } from './useKeepFocusOutOfBars';

export function AppLayout() {
  const strings = useStrings();
  useDocumentLanguage();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const isWelcome = pathname === ROUTES.welcome;
  const section = findSection(pathname);
  const tabs = [
    { section: 'chapter', to: buildPath('home'), label: strings.tabChapter },
    { section: 'map', to: buildPath('map'), label: strings.tabMap },
    { section: 'reference', to: buildPath('reference'), label: strings.referenceTitle },
    { section: 'progress', to: buildPath('progress'), label: strings.tabProgress },
  ] satisfies { section: AppSection; to: string; label: string }[];
  const goBack = useCallback(
    () => void (hasHistoryBehind() ? navigate(-1) : navigate(buildPath('home'), { replace: true })),
    [navigate],
  );
  useTelegramBackButton(pathname !== ROUTES.home && pathname !== ROUTES.welcome, goBack);
  const headerRef = useRef<HTMLElement>(null);
  const tabsRef = useRef<HTMLElement>(null);
  useKeepFocusOutOfBars(headerRef, tabsRef);
  return (
    <div className="app-layout" data-tabs={!isWelcome}>
      <header className="app-layout-header" ref={headerRef}>
        <Link className="app-layout-home" to={buildPath('home')}>
          {strings.appTitle}
        </Link>
        {/* Before the first answers every link would only lead back here. */}
        {!isWelcome && (
          <nav aria-label={strings.tools}>
            <Link to={buildPath('search')}>{strings.search}</Link>
            <Link to={buildPath('settings')}>{strings.settings}</Link>
          </nav>
        )}
      </header>
      <main className="app-layout-main">
        <Outlet />
      </main>
      <footer className="app-layout-footer">{strings.unofficial}</footer>
      {!isWelcome && (
        <nav className="app-layout-tabs" aria-label={strings.sections} ref={tabsRef}>
          {tabs.map((tab) => (
            <Link key={tab.section} to={tab.to} aria-current={section === tab.section ? 'page' : undefined}>
              {tab.label}
            </Link>
          ))}
        </nav>
      )}
    </div>
  );
}
