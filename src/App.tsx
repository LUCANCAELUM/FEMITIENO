import React, { useEffect, useState } from 'react';
import { BookOpen, Calendar, LucideIcon, MessageCircle, Sun, User } from 'lucide-react';
import { tr } from './core/i18n';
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

  const onboarded = prefFlag('onboarded');
  if (!onboarded) {
    return <OnboardingScreen dark={isDark} />;
  }

  if (overlay === 'checkin') {
    return <CheckInScreen onClose={() => setOverlay('none')} />;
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

  return (
    <div className="min-h-screen flex flex-col sm:flex-row">
      {/* Tablet side rail (sm..lg) & Desktop expanded sidebar (lg+) */}
      <aside
        className="hidden sm:flex flex-col border-r shrink-0 py-4 px-2 lg:px-4 lg:w-56"
        style={{ backgroundColor: 'var(--femi-nav)', borderColor: 'var(--femi-border)' }}
      >
        <div className="hidden lg:block px-3 pb-4 text-sm font-semibold tracking-[0.2em]" style={{ color: 'var(--femi-primary)' }}>
          FEMITIENO
        </div>
        <nav className="space-y-1.5" aria-label="Primary navigation">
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
                className="w-full flex flex-col lg:flex-row items-center lg:gap-3 px-3 py-2.5 rounded-2xl text-xs lg:text-sm font-medium transition-colors cursor-pointer"
                style={{
                  backgroundColor: active ? 'var(--femi-primary-soft)' : 'transparent',
                  color: active ? 'var(--femi-primary)' : 'var(--femi-on-surface)',
                }}
              >
                <Icon size={20} />
                <span className="mt-1 lg:mt-0">{item.label}</span>
              </button>
            );
          })}
        </nav>
      </aside>

      {/* Main content constrained to 900px centered */}
      <main className="flex-1 min-w-0 pb-20 sm:pb-4">
        <div className="max-w-[900px] mx-auto px-4">{renderMainContent()}</div>
      </main>

      {/* Mobile bottom navigation bar */}
      <nav
        aria-label="Mobile navigation"
        className="sm:hidden fixed bottom-0 left-0 right-0 z-30 border-t grid grid-cols-5 py-1.5"
        style={{ backgroundColor: 'var(--femi-nav)', borderColor: 'var(--femi-border)' }}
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
              className="flex flex-col items-center justify-center py-1 text-[11px] font-medium cursor-pointer"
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
    </div>
  );
};

export function App() {
  return (
    <StoreProvider>
      <AppShell />
    </StoreProvider>
  );
}

export default App;
