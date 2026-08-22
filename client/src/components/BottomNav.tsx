import React from 'react';
import { NavLink } from 'react-router-dom';
import { LayoutDashboard, CheckSquare, ListTodo, Search } from 'lucide-react';

export const BottomNav: React.FC = () => {
  const navItems = [
    { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { to: '/review', label: 'Review', icon: CheckSquare },
    { to: '/problems', label: 'Problems', icon: ListTodo },
    { to: '/search', label: 'Search', icon: Search },
  ];

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-45 h-[64px] border-t border-border bg-bg-surface px-6 pb-[env(safe-area-inset-bottom)] flex items-center justify-between">
      {navItems.map(({ to, label, icon: Icon }) => (
        <NavLink
          key={to}
          to={to}
          className={({ isActive }) =>
            `flex flex-col items-center justify-center flex-1 py-2 text-[10px] transition-colors ${
              isActive ? 'text-accent' : 'text-text-muted hover:text-text-secondary'
            }`
          }
        >
          {({ isActive }) => (
            <>
              <Icon className="w-5 h-5 mb-1" strokeWidth={1.5} />
              {isActive && <span className="font-semibold">{label}</span>}
            </>
          )}
        </NavLink>
      ))}
    </nav>
  );
};
