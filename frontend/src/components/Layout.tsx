import { Outlet, NavLink } from 'react-router-dom'
import { LayoutDashboard, Users, ListTodo, Activity, BookOpen, CalendarDays, Network, Settings, LogOut } from 'lucide-react'
import { useAuth } from '../context/AuthContext'

export default function Layout() {
  const { userEmail, logout } = useAuth()

  return (
    <div className="min-h-screen flex flex-col bg-bg font-dm">
      {/* Header */}
      <header className="border-b border-border sticky top-0 z-10 bg-bg/95 backdrop-blur-md">
        <div className="flex items-center px-6 py-3">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-accent/20 border border-accent/30 flex items-center justify-center">
              <Activity size={16} className="text-accent" />
            </div>
            <span className="font-syne font-700 text-text-primary tracking-tight text-lg">
              Performance
              <span className="text-accent">.</span>
            </span>
          </div>
        </div>
      </header>

      <div className="flex flex-1">
        {/* Sidebar */}
        <nav className="w-52 border-r border-border bg-surface/50 flex flex-col py-4 px-3">
          <div className="flex flex-col gap-1">
            {[
              { to: '/', label: 'Дашборд', icon: LayoutDashboard, end: true },
              { to: '/employees', label: 'Сотрудники', icon: Users, end: false },
              { to: '/tasks', label: 'Задачи', icon: ListTodo, end: false },
            ].map(({ to, label, icon: Icon, end }) => (
              <NavLink
                key={to}
                to={to}
                end={end}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-150 ${
                    isActive
                      ? 'bg-accent/10 text-accent border border-accent/15'
                      : 'text-text-muted hover:text-text-primary hover:bg-surface-2'
                  }`
                }
              >
                <Icon size={16} />
                {label}
              </NavLink>
            ))}
          </div>

          <div className="my-3 border-t border-border" />

          <p className="px-3 mb-1.5 text-[10px] font-semibold uppercase tracking-widest text-text-muted/60 select-none">
            Справочник
          </p>
          <div className="flex flex-col gap-1">
            {[
              { to: '/structure', label: 'Структура', icon: Network, end: false },
              { to: '/methodology', label: 'Методология', icon: BookOpen, end: false },
              { to: '/periods', label: 'Периоды', icon: CalendarDays, end: false },
            ].map(({ to, label, icon: Icon, end }) => (
              <NavLink
                key={to}
                to={to}
                end={end}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-150 ${
                    isActive
                      ? 'bg-accent/10 text-accent border border-accent/15'
                      : 'text-text-muted hover:text-text-primary hover:bg-surface-2'
                  }`
                }
              >
                <Icon size={16} />
                {label}
              </NavLink>
            ))}
          </div>

          <div className="mt-auto pt-3 border-t border-border flex flex-col gap-1">
            <NavLink
              to="/admin"
              end={false}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-150 ${
                  isActive
                    ? 'bg-accent/10 text-accent border border-accent/15'
                    : 'text-text-muted hover:text-text-primary hover:bg-surface-2'
                }`
              }
            >
              <Settings size={16} />
              Администрирование
            </NavLink>

            <div className="flex items-center gap-2 px-3 py-2 mt-1">
              <div className="flex-1 min-w-0">
                <p className="text-xs text-text-muted truncate">{userEmail}</p>
              </div>
              <button
                onClick={logout}
                title="Выйти"
                className="shrink-0 p-1.5 text-text-muted/60 hover:text-danger hover:bg-danger/10 rounded-md transition-colors"
              >
                <LogOut size={14} />
              </button>
            </div>
          </div>
        </nav>

        {/* Main content */}
        <main className="flex-1 overflow-auto">
          <div className="p-6">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  )
}
