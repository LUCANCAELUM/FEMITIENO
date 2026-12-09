import React, { useEffect, useRef, useState } from 'react';
import { BookOpen, Calendar, LucideIcon, MessageCircle, Sun, User } from 'lucide-react';
import { tr } from './core/i18n';
import { AppErrorBoundary, FirebaseProvider } from './core/AuthContext';
import { StoreProvider, useStore } from './core/store';
import { LogSheetModal } from './components/LogSheetModal';
import { OnboardingScreen } from './components/OnboardingScreen';
import { Toast } from './components/Widgets';
import { CheckInScreen } from './screens/CheckInScreen';
import { CompanionScreen } from './screens/CompanionScreen';
import { CycleScreen } from './screens/CycleScreen';
import { LearnScreen } from './screens/LearnScreen';
import {
  ClinicPrepScreen,
  EmergencyScreen,
  PostpartumScreen,
  PregnancyScreen,
} from './screens/PregnancyEmergencyScreens';
import { ProfileScreen, ProfileSubPage } from './screens/ProfileScreen';
import { TodayScreen } from './screens/TodayScreen';

type MainTab = 'today' | 'cycle' | 'learn' | 'companion' | 'profile';
type OverlayRoute = 'none' | 'checkin' | 'pregnancy' | 'clinicPrep' | 'postpartum' | 'emergency';

interface NavHistoryState {
  femitienoNav: true;
  tab: MainTab;
  overlay: OverlayRoute;
  profileSub: ProfileSubPage;
  logDateKey: string | null;
}

const AppShell: React.FC = () => {
  const { locale, prefFlag, prefStr } = useStore();
  const [tab, setTab] = useState<MainTab>('today');
  const [overlay, setOverlay] = useState<OverlayRoute>('none');
  const [profileSub, setProfileSub] = useState<ProfileSubPage>('main');
  const [logDateKey, setLogDateKey] = useState<string | null>(null);
  const [lessonJump, setLessonJump] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [systemDark, setSystemDark] = useState(
    () => typeof window !== 'undefined' && window.matchMedia('(prefers-color-scheme: dark)').matches
  );
  const didMountNavRef = useRef(false);
  const fromPopRef = useRef(false);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = () => setSystemDark(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const themePref = prefStr('theme', 'system');
  const isDark = themePref === 'dark' || (themePref === 'system' && systemDark);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark);
  }, [isDark]);

  useEffect(() => {
    const initial: NavHistoryState = {
      femitienoNav: true,
      tab: 'today',
      overlay: 'none',
      profileSub: 'main',
      logDateKey: null,
    };
    window.history.replaceState(initial, '');

    const onPopState = (ev: PopStateEvent) => {
      const st = ev.state as Partial<NavHistoryState> | null;
      if (!st?.femitienoNav) return;
      fromPopRef.current = true;
      setTab(st.tab ?? 'today');
      setOverlay(st.overlay ?? 'none');
      setProfileSub(st.profileSub ?? 'main');
      setLogDateKey(st.logDateKey ?? null);
    };

    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  useEffect(() => {
    if (!didMountNavRef.current) {
      didMountNavRef.current = true;
      return;
    }
    if (fromPopRef.current) {
      fromPopRef.current = false;
      return;
    }
    const next: NavHistoryState = {
      femitienoNav: true,
      tab,
      overlay,
      profileSub,
      logDateKey,
    };
    window.history.pushState(next, '');
  }, [tab, overlay, profileSub, logDateKey]);

  const mobileFrame = (children: React.ReactNode) => (
    <div className="min-h-[100dvh] w-full flex justify-center sm:bg-black/5 dark:sm:bg-black/30">
      <div
        className="w-full max-w-[460px] min-h-[100dvh] flex flex-col relative sm:border-x sm:shadow-xl"
        style={{
          backgroundColor: 'var(--femi-surface)',
          borderColor: 'var(--femi-border)',
          paddingTop: 'env(safe-area-inset-top)',
        }}
      >
        {children}
      </div>
    </div>
  );

  const onboarded = prefFlag('onboarded');
  if (!onboarded) {
    return mobileFrame(<OnboardingScreen dark={isDark} />);
  }

  if (overlay === 'checkin') {
    return mobileFrame(<CheckInScreen onClose={() => setOverlay('none')} />);
  }

  const navItems: { id: MainTab; label: string; icon: LucideIcon }[] = [
    { id: 'today', label: tr('Today', locale), icon: Sun },
    { id: 'cycle', label: tr('Cycle', locale), icon: Calendar },
    { id: 'learn', label: tr('Learn', locale), icon: BookOpen },
    { id: 'companion', label: tr('Companion', locale), icon: MessageCircle },
    { id: 'profile', label: tr('Profile', locale), icon: User },
  ];

  const renderMainContent = () => {
    if (overlay === 'pregnancy') {
      return (
        <PregnancyScreen
          dark={isDark}
          onBack={() => setOverlay('none')}
          onOpenClinicPrep={() => setOverlay('clinicPrep')}
          onOpenPostpartum={() => setOverlay('postpartum')}
          onToast={setToast}
        />
      );
    }
    if (overlay === 'clinicPrep') {
      return (
        <ClinicPrepScreen
          onBack={() => setOverlay('pregnancy')}
          onOpenEmergency={() => setOverlay('emergency')}
        />
      );
    }
    if (overlay === 'postpartum') {
      return (
        <PostpartumScreen
          onBack={() => setOverlay('pregnancy')}
          onOpenLog={(dk) => setLogDateKey(dk)}
        />
      );
    }
    if (overlay === 'emergency') {
      return <EmergencyScreen onBack={() => setOverlay('none')} onToast={setToast} />;
    }

    switch (tab) {
      case 'today':
        return (
          <TodayScreen
            dark={isDark}
            onOpenLog={(dk) => setLogDateKey(dk)}
            onOpenCheckIn={() => setOverlay('checkin')}
            onOpenPregnancy={() => setOverlay('pregnancy')}
            onOpenEmergency={() => setOverlay('emergency')}
          />
        );
      case 'cycle':
        return (
          <CycleScreen
            onOpenLog={(dk) => setLogDateKey(dk)}
            onOpenPassport={() => {
              setTab('profile');
              setProfileSub('passport');
            }}
          />
        );
      case 'learn':
        return (
          <LearnScreen
            initialLessonId={lessonJump}
            onClearInitialLesson={() => setLessonJump(null)}
            onToast={setToast}
          />
        );
      case 'companion':
        return (
          <CompanionScreen
            onOpenCheckIn={() => setOverlay('checkin')}
            onOpenLesson={(id) => {
              setLessonJump(id);
              setTab('learn');
            }}
            onToast={setToast}
          />
        );
      case 'profile':
        return (
          <ProfileScreen
            subPage={profileSub}
            setSubPage={setProfileSub}
            onOpenPregnancy={() => setOverlay('pregnancy')}
            onOpenEmergency={() => setOverlay('emergency')}
            onToast={setToast}
          />
        );
    }
  };

  return mobileFrame(
    <>
      <main
        className="flex-1 min-w-0 px-4"
        style={{ paddingBottom: 'calc(5.25rem + env(safe-area-inset-bottom))' }}
      >
        {renderMainContent()}
      </main>

      {/* Mobile bottom navigation bar */}
      <nav
        aria-label="Mobile navigation"
        className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-[460px] z-30 border-t grid grid-cols-5 pt-1.5"
        style={{
          backgroundColor: 'var(--femi-nav)',
          borderColor: 'var(--femi-border)',
          paddingBottom: 'calc(0.45rem + env(safe-area-inset-bottom))',
        }}
      >
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = tab === item.id && overlay === 'none';
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setOverlay('none');
                setTab(item.id);
                if (item.id === 'profile') setProfileSub('main');
              }}
              className="flex flex-col items-center justify-center min-h-[48px] py-1 text-[11px] font-medium cursor-pointer"
              style={{ color: active ? 'var(--femi-primary)' : 'var(--femi-muted)' }}
            >
              <span
                className="px-3 py-1 rounded-full"
                style={{ backgroundColor: active ? 'var(--femi-primary-soft)' : 'transparent' }}
              >
                <Icon size={18} />
              </span>
              <span className="mt-0.5">{item.label}</span>
            </button>
          );
        })}
      </nav>

      {logDateKey && (
        <LogSheetModal
          dateKey={logDateKey}
          onClose={() => setLogDateKey(null)}
          onSaved={(msg) => setToast(msg)}
        />
      )}

      <Toast message={toast} onDone={() => setToast(null)} />
    </>
  );
};

export function App() {
  return (
    <AppErrorBoundary>
      <StoreProvider>
        <FirebaseProvider>
          <AppShell />
        </FirebaseProvider>
      </StoreProvider>
    </AppErrorBoundary>
  );
}

export default App;
