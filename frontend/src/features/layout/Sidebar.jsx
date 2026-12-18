import { NavLink } from "react-router-dom";
import { X } from "lucide-react";
import { useUiStore } from "../../stores/ui.store";
import { useMe } from "../../hooks/useAuth";
import { ARTIST_NAV_ITEM, LIBRARY_NAV_ITEMS, PRIMARY_NAV_ITEMS } from "./navConfig";
import { ThemeToggle } from "../../components/ui/ThemeToggle";
import { RuVibeLogo } from "../../components/ui/RuVibeLogo";

function NavSection({ items, collapsed, onNavigate }) {
  return (
    <ul className="space-y-1">
      {items.map((item) => {
        const Icon = item.icon;
        return (
          <li key={item.to}>
            <NavLink
              to={item.to}
              end={item.to === "/"}
              onClick={onNavigate}
              title={collapsed ? item.label : undefined}
              className={({ isActive }) =>
                `flex h-10 items-center gap-3 rounded-[8px] px-3 text-sm font-medium transition-colors ${
                  isActive
                    ? "bg-[var(--accent-primary)] text-[var(--accent-on-primary)]"
                    : "text-[var(--text-secondary)] hover:bg-[var(--bg-skeleton)] hover:text-[var(--text-primary)]"
                } ${collapsed ? "justify-center px-0" : ""}`
              }
            >
              <Icon className="h-4 w-4 shrink-0" />
              {!collapsed ? <span className="truncate">{item.label}</span> : null}
            </NavLink>
          </li>
        );
      })}
    </ul>
  );
}

export function Sidebar() {
  const { data: user } = useMe();
  const isSidebarCollapsed = useUiStore((s) => s.isSidebarCollapsed);
  const isMobileMenuOpen = useUiStore((s) => s.isMobileMenuOpen);
  const setMobileMenuOpen = useUiStore((s) => s.setMobileMenuOpen);

  const libraryItems =
    user?.role === "artist" ? [...LIBRARY_NAV_ITEMS, ARTIST_NAV_ITEM] : LIBRARY_NAV_ITEMS;

  return (
    <>
      {/* Desktop (>=1200px always expanded) & Tablet (768-1199px collapsible) */}
      <aside
        aria-label="Primary navigation"
        className={`hidden h-full shrink-0 flex-col overflow-y-auto border-r border-[var(--border-subtle)] bg-[var(--bg-sidebar)] p-3 md:flex ${
          isSidebarCollapsed ? "md:w-[72px] min-[1200px]:w-[224px]" : "md:w-[224px]"
        }`}
      >
        <div className="space-y-5">
          <NavSection items={PRIMARY_NAV_ITEMS} collapsed={isSidebarCollapsed} />
          <div className="border-t border-[var(--border-subtle)] pt-4">
            <NavSection items={libraryItems} collapsed={isSidebarCollapsed} />
          </div>
        </div>
      </aside>

      {/* Mobile Drawer (<768px) */}
      {isMobileMenuOpen ? (
        <div
          className="fixed inset-0 z-50 flex bg-black/40 md:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Mobile navigation"
          onClick={(e) => {
            if (e.target === e.currentTarget) setMobileMenuOpen(false);
          }}
        >
          <aside className="flex h-full w-64 flex-col bg-[var(--bg-sidebar)] p-4 shadow-xl">
            <div className="mb-5 flex items-center justify-between border-b border-[var(--border-subtle)] pb-3">
              <div className="flex items-center gap-2">
                <RuVibeLogo className="h-7 w-7 rounded-[6px]" />
                <span className="text-base font-bold text-[var(--text-primary)]">RuVibe</span>
              </div>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close navigation menu"
                className="rounded-full p-1 text-[var(--text-secondary)] hover:bg-[var(--bg-skeleton)] hover:text-[var(--text-primary)]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="space-y-5 overflow-y-auto">
              <NavSection
                items={PRIMARY_NAV_ITEMS}
                collapsed={false}
                onNavigate={() => setMobileMenuOpen(false)}
              />
              <div className="border-t border-[var(--border-subtle)] pt-4">
                <NavSection
                  items={libraryItems}
                  collapsed={false}
                  onNavigate={() => setMobileMenuOpen(false)}
                />
              </div>
              <div className="border-t border-[var(--border-subtle)] pt-4">
                <ThemeToggle showLabel />
              </div>
            </div>
          </aside>
        </div>
      ) : null}
    </>
  );
}
