import { useCallback, useRef } from 'react';
import { Link, Outlet, useLocation, useNavigate } from 'react-router';

import { useDocumentLanguage } from '../libs/i18n/useDocumentLanguage';
import { useStrings } from '../libs/i18n/useStrings';
import type { IconName } from '../libs/kit/constants/icons';
import { Icon } from '../libs/kit/Icon';
import { VisuallyHidden } from '../libs/kit/VisuallyHidden';
import { buildPath } from '../libs/routing/buildPath';
import { ROUTES } from '../libs/routing/constants/routes';
import type { AppSection } from '../libs/routing/constants/sections';
import { findSection } from '../libs/routing/findSection';
import { hasHistoryBehind } from '../libs/routing/hasHistoryBehind';
import { useTelegramBackButton } from '../libs/telegram/useTelegramBackButton';
import { useTelegramSettingsButton } from '../libs/telegram/useTelegramSettingsButton';
import './appLayout.css';
import { useKeepFocusOutOfBars } from './useKeepFocusOutOfBars';
import { useScreenEntrance } from './useScreenEntrance';

export function AppLayout() {
  const strings = useStrings();
  useDocumentLanguage();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const isWelcome = pathname === ROUTES.welcome;
  const section = findSection(pathname);
  const tabs = [
    { section: 'chapter', to: buildPath('home'), label: strings.tabChapter, icon: 'chapter' },
    { section: 'map', to: buildPath('map'), label: strings.tabMap, icon: 'map' },
    { section: 'reference', to: buildPath('reference'), label: strings.referenceTitle, icon: 'reference' },
    { section: 'progress', to: buildPath('progress'), label: strings.tabProgress, icon: 'progress' },
  ] satisfies { section: AppSection; to: string; label: string; icon: IconName }[];
  const goBack = useCallback(
    () => void (hasHistoryBehind() ? navigate(-1) : navigate(buildPath('home'), { replace: true })),
    [navigate],
  );
  useTelegramBackButton(pathname !== ROUTES.home && pathname !== ROUTES.welcome, goBack);
  const openSettings = useCallback(() => void navigate(buildPath('settings')), [navigate]);
  useTelegramSettingsButton(!isWelcome, openSettings);
  const tabsRef = useRef<HTMLElement>(null);
  const screenRef = useRef<HTMLElement>(null);
  useScreenEntrance(screenRef, pathname, section);
  useKeepFocusOutOfBars(tabsRef);
  return (
    <div className="app-layout" data-tabs={!isWelcome}>
      {/* Before the first answers every link would only lead back here. */}
      {!isWelcome && (
        <header className="app-layout-header">
          <nav aria-label={strings.tools}>
            <Link to={buildPath('search')}>
              <Icon name="search" />
              <VisuallyHidden>{strings.search}</VisuallyHidden>
            </Link>
            <Link to={buildPath('settings')}>
              <Icon name="settings" />
              <VisuallyHidden>{strings.settings}</VisuallyHidden>
            </Link>
          </nav>
        </header>
      )}
      <main className="app-layout-main" ref={screenRef}>
        <Outlet />
      </main>
      <footer className="app-layout-footer">{strings.unofficial}</footer>
      {!isWelcome && (
        <nav className="app-layout-tabs" aria-label={strings.sections} ref={tabsRef}>
          {tabs.map((tab) => (
            <Link key={tab.section} to={tab.to} aria-current={section === tab.section ? 'page' : undefined}>
              <span className="app-layout-tab-icon">
                <Icon name={tab.icon} />
              </span>
              {tab.label}
            </Link>
          ))}
        </nav>
      )}
    </div>
  );
}
