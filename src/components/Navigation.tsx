import React from 'react';
import { CalendarDays, Clock, Home, User } from 'lucide-react';
import { MainTab } from '../types/fitness';

interface NavigationProps {
  activeTab: MainTab;
  onSelectTab: (tab: MainTab) => void;
  onQuickAction: () => void;
}

const ITEMS: Array<{ id: MainTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'home', label: 'Início', icon: Home },
  { id: 'calendar', label: 'Calendário', icon: CalendarDays },
  { id: 'history', label: 'Histórico', icon: Clock },
  { id: 'profile', label: 'Perfil', icon: User },
];

export const DesktopHeader: React.FC<NavigationProps> = ({
  activeTab,
  onSelectTab,
  onQuickAction,
}) => {
  return (
    <header className="hidden md:flex sticky top-0 z-30 bg-[#FFFBFD]/90 backdrop-blur-md border-b border-[#EFE3EA]">
      <div className="w-full max-w-5xl mx-auto px-6 h-16 flex items-center justify-between gap-8">
        <button
          type="button"
          onClick={() => onSelectTab('home')}
          className="font-display text-xl font-semibold text-[#C95B84] tracking-tight whitespace-nowrap shrink-0"
        >
          Florescer
        </button>

        <nav className="flex items-center gap-7" aria-label="Navegação principal">
          {ITEMS.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`text-sm font-medium transition-colors whitespace-nowrap shrink-0 py-1 ${
                  isActive
                    ? 'text-[#C95B84] border-b-2 border-[#C95B84]'
                    : 'text-[#6E5D6B] hover:text-[#3B2D39] border-b-2 border-transparent'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        <button
          type="button"
          onClick={onQuickAction}
          className="px-4 py-2 rounded-xl bg-[#FDF3F7] text-[#C95B84] hover:bg-[#FBE6EE] text-sm font-medium transition-colors whitespace-nowrap shrink-0"
        >
          Meu jardim
        </button>
      </div>
    </header>
  );
};

export const MobileBottomNav: React.FC<Omit<NavigationProps, 'onQuickAction'>> = ({
  activeTab,
  onSelectTab,
}) => {
  return (
    <nav
      className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-[#EFE3EA] pb-[env(safe-area-inset-bottom)]"
      aria-label="Navegação inferior"
    >
      <div className="grid grid-cols-4 h-16">
        {ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              className={`flex flex-col items-center justify-center gap-1 min-h-[44px] transition-colors ${
                isActive ? 'text-[#C95B84]' : 'text-[#7F6D7C]'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span className="text-[11px] font-medium leading-none">{item.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};
