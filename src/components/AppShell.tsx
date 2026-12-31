"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  FolderKanban,
  Activity,
  BookOpen,
  Settings,
  LogOut,
  User,
  Menu,
  X,
  PanelLeftClose,
  PanelLeftOpen,
} from "lucide-react";
import { ColyinLogo } from "@/components/ColyinLogo";
import { ThemeToggle } from "@/components/ThemeToggle";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuLabel,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [online, setOnline] = useState<boolean | null>(null);
  const [user, setUser] = useState<any>(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);

  const isAuthPage =
    pathname === "/login" ||
    pathname === "/setup" ||
    pathname.startsWith("/docs") ||
    pathname.startsWith("/landing");

  useEffect(() => {
    if (isAuthPage) return;

    fetch("/api/auth/me")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.success && d.user) setUser(d.user);
      })
      .catch(() => {});

    const checkStatus = async () => {
      try {
        const res = await fetch("/api/system/status");
        const data = await res.json();
        setOnline(data.online);
      } catch {
        setOnline(false);
      }
    };
    checkStatus();
    const timer = setInterval(checkStatus, 15000);
    return () => clearInterval(timer);
  }, [isAuthPage]);

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    setUser(null);
    router.push("/login");
    router.refresh();
  };

  if (isAuthPage) {
    return <>{children}</>;
  }

  const navGroups = [
    {
      title: "Platform",
      items: [
        { href: "/", label: "Projects", icon: FolderKanban, exact: true, external: false },
        { href: "/overview", label: "Overview", icon: Activity, exact: false, external: false },
        { href: "/docs", label: "Docs", icon: BookOpen, exact: false, external: false },
      ],
    },
    {
      title: "Account",
      items: [{ href: "/settings", label: "Settings", icon: Settings, exact: false, external: false }],
    },
  ];

  const SidebarContent = ({ isCollapsed = false }: { isCollapsed?: boolean }) => (
    <div className="flex flex-col h-full">
      <div
        className={cn(
          "h-14 flex items-center border-b border-border shrink-0",
          isCollapsed ? "justify-center px-2" : "px-4"
        )}
      >
        <Link href="/" onClick={() => setMobileOpen(false)} className="flex items-center">
          <ColyinLogo size={28} showText={!isCollapsed} />
        </Link>
      </div>

      <nav className="flex-1 px-2.5 py-4 space-y-6 overflow-y-auto">
        {navGroups.map((group) => (
          <div key={group.title} className="space-y-1">
            {!isCollapsed && (
              <div className="px-3 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                {group.title}
              </div>
            )}
            {group.items.map((item) => {
              const Icon = item.icon;
              const isActive = item.exact
                ? pathname === item.href
                : pathname.startsWith(item.href);

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  target={item.external ? "_blank" : undefined}
                  rel={item.external ? "noopener noreferrer" : undefined}
                  onClick={() => setMobileOpen(false)}
                  title={isCollapsed ? item.label : undefined}
                  className={cn(
                    "flex items-center rounded-lg text-xs font-medium transition-colors",
                    isCollapsed ? "justify-center p-2.5" : "gap-2.5 px-3 py-2",
                    isActive
                      ? "bg-primary/10 text-primary font-semibold"
                      : "text-muted-foreground hover:text-foreground hover:bg-accent/60"
                  )}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  {!isCollapsed && <span>{item.label}</span>}
                </Link>
              );
            })}
          </div>
        ))}
      </nav>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-background text-foreground">
      {/* Desktop Left Sidebar */}
      <aside
        className={cn(
          "hidden lg:block shrink-0 border-r border-border bg-card/50 sticky top-0 h-screen transition-all duration-200",
          collapsed ? "w-16" : "w-60"
        )}
      >
        <SidebarContent isCollapsed={collapsed} />
      </aside>

      {/* Mobile Sidebar Overlay */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/50"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative w-64 max-w-[80vw] bg-background border-r border-border h-full z-10">
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              className="absolute top-3.5 right-3 p-1.5 rounded-lg text-muted-foreground hover:text-foreground"
              aria-label="Close menu"
            >
              <X className="w-4 h-4" />
            </button>
            <SidebarContent />
          </aside>
        </div>
      )}

      {/* Right Main Column */}
      <div className="flex-1 min-w-0 flex flex-col min-h-screen">
        {/* Top Header */}
        <header className="sticky top-0 z-40 h-14 border-b border-border bg-background/95 backdrop-blur px-4 sm:px-6 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-accent"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={() => setCollapsed((prev) => !prev)}
              className="hidden lg:inline-flex p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-accent cursor-pointer"
              aria-label={collapsed ? "Expand sidebar" : "Minimize sidebar"}
              title={collapsed ? "Expand sidebar" : "Minimize sidebar"}
            >
              {collapsed ? (
                <PanelLeftOpen className="w-4 h-4" />
              ) : (
                <PanelLeftClose className="w-4 h-4" />
              )}
            </button>
          </div>

          <div className="flex items-center gap-3">
            {/* Engine Status Dot (Icon Only) */}
            <div
              className={cn(
                "inline-flex items-center justify-center w-8 h-8 rounded-full border transition-colors shadow-xs",
                online === true
                  ? "bg-emerald-50 border-emerald-200 dark:bg-emerald-950/60 dark:border-emerald-800/60"
                  : online === false
                    ? "bg-rose-50 border-rose-200 dark:bg-rose-950/60 dark:border-rose-800/60"
                    : "bg-secondary border-border"
              )}
              title={
                online === true
                  ? "Engine Ready: Docker Engine is connected & healthy"
                  : online === false
                    ? "Engine Offline: Docker Engine unreachable"
                    : "Checking Docker Engine..."
              }
              aria-label={
                online === true
                  ? "Engine Ready"
                  : online === false
                    ? "Engine Offline"
                    : "Checking Docker Engine"
              }
            >
              <span className="relative flex h-2.5 w-2.5">
                {online && (
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                )}
                <span
                  className={cn(
                    "relative inline-flex rounded-full h-2.5 w-2.5",
                    online === true ? "bg-emerald-500" : online === false ? "bg-rose-500" : "bg-muted-foreground"
                  )}
                />
              </span>
            </div>

            <ThemeToggle />

            {user && (
              <DropdownMenu>
                <DropdownMenuTrigger className="flex items-center gap-2 p-1.5 rounded-lg hover:bg-accent/80 transition-colors border border-transparent hover:border-border text-left">
                  <div className="w-7 h-7 rounded-full bg-secondary flex items-center justify-center text-foreground font-semibold text-xs border border-border">
                    {user.name ? user.name.slice(0, 2).toUpperCase() : <User className="w-3.5 h-3.5" />}
                  </div>
                  <span className="hidden sm:inline text-xs font-medium text-foreground truncate max-w-[140px]">
                    {user.name || user.email}
                  </span>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-48">
                  <DropdownMenuLabel className="text-xs font-normal text-muted-foreground truncate">
                    {user.email}
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={() => router.push("/settings")} className="text-xs cursor-pointer gap-2">
                    <Settings className="w-3.5 h-3.5" />
                    <span>Settings</span>
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    onClick={handleLogout}
                    className="text-xs text-destructive focus:text-destructive cursor-pointer gap-2"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>Logout</span>
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            )}
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 py-6">
          {children}
        </main>

        {/* Footer */}
        <footer className="w-full border-t border-border/70 py-5 text-xs text-muted-foreground mt-auto bg-background/50">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="font-semibold text-foreground">Colyin</span>
              <span>&bull;</span>
              <span>Self-Hosted Serverless Engine</span>
            </div>
            <div className="text-muted-foreground text-[11px]">
              &copy; {new Date().getFullYear()} Colyin Platform. All rights reserved.
            </div>
          </div>
        </footer>
      </div>
    </div>
  );
}
