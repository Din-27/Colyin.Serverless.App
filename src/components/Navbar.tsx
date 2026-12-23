"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter, usePathname } from "next/navigation";
import {
  Activity,
  LogOut,
  User,
  FolderKanban,
  BookOpen,
  ChevronDown,
  Settings,
} from "lucide-react";
import { ThemeToggle } from "@/components/ThemeToggle";
import { ColyinLogo } from "@/components/ColyinLogo";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";

export function Navbar() {
  const [online, setOnline] = useState<boolean | null>(null);
  const [user, setUser] = useState<{
    id: string;
    email: string;
    name: string;
    role: string;
  } | null>(null);
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    fetch("/api/system/status")
      .then((res) => res.json())
      .then((data) => {
        setOnline(!!data?.status?.online);
      })
      .catch(() => setOnline(false));

    fetch("/api/auth/me")
      .then((res) => res.json())
      .then((data) => {
        if (data.authenticated && data.user) {
          setUser(data.user);
        } else {
          setUser(null);
        }
      })
      .catch(() => setUser(null));
  }, [pathname]);

  const handleLogout = async () => {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      setUser(null);
      router.push("/login");
      router.refresh();
    } catch (err) {
      console.error("Logout failed:", err);
    }
  };

  if (pathname === "/login") {
    return null;
  }

  const navItems = [
    { href: "/", label: "Projects", icon: FolderKanban, exact: true },
    { href: "/overview", label: "Overview", icon: Activity, exact: false },
    { href: "/settings", label: "Settings & MCP", icon: Settings, exact: false },
    { href: "/docs", label: "Docs", icon: BookOpen, exact: false },
  ];

  return (
    <aside className="sticky top-0 z-40 w-full md:w-60 md:h-screen shrink-0 border-b md:border-b-0 md:border-r border-border bg-background transition-colors flex flex-row md:flex-col justify-between px-4 py-3 md:p-4">
      {/* Top: Brand & Vertical Navigation */}
      <div className="flex flex-row md:flex-col items-center md:items-stretch gap-4 md:gap-6">
        <Link href="/" className="group flex items-center transition-opacity hover:opacity-90 px-1">
          <ColyinLogo size={30} showText={true} />
        </Link>

        {user && (
          <nav className="flex flex-row md:flex-col items-center md:items-stretch gap-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = item.exact
                ? pathname === item.href
                : pathname.startsWith(item.href);

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium transition-colors",
                    isActive
                      ? "bg-secondary text-foreground font-semibold"
                      : "text-muted-foreground hover:text-foreground hover:bg-accent/60"
                  )}
                >
                  <Icon className={cn("w-4 h-4 shrink-0", isActive ? "text-foreground" : "text-muted-foreground")} />
                  <span className="hidden sm:inline">{item.label}</span>
                </Link>
              );
            })}
          </nav>
        )}
      </div>

      {/* Bottom: Engine Status, Theme Toggle & User Info */}
      <div className="flex flex-row md:flex-col items-center md:items-stretch gap-2.5">
        <div
          className={cn(
            "hidden sm:inline-flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs font-mono font-medium border transition-colors",
            online === true
              ? "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-400 dark:border-emerald-800/60"
              : online === false
                ? "bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/60 dark:text-rose-400 dark:border-rose-800/60"
                : "bg-secondary text-foreground border-border"
          )}
          title={online ? "Docker Engine is connected & healthy" : "Docker Engine unreachable"}
        >
          <span className="relative flex h-2 w-2 shrink-0">
            {online && (
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
            )}
            <span
              className={cn(
                "relative inline-flex rounded-full h-2 w-2",
                online === true ? "bg-emerald-500" : online === false ? "bg-rose-500" : "bg-muted-foreground"
              )}
            />
          </span>
          <span className="truncate">{online ? "Engine Ready" : online === false ? "Engine Offline" : "Checking..."}</span>
        </div>

        <div className="flex items-center justify-between gap-2 md:pt-2 md:border-t md:border-border">
          <ThemeToggle />

          {user && (
            <DropdownMenu>
              <DropdownMenuTrigger className="flex items-center gap-2 p-1.5 rounded-lg hover:bg-accent/80 transition-colors border border-transparent hover:border-border text-left min-w-0 flex-1">
                <div className="w-7 h-7 rounded-full bg-secondary flex items-center justify-center text-foreground font-semibold text-xs border border-border shrink-0">
                  {user.name ? user.name.slice(0, 2).toUpperCase() : <User className="w-3.5 h-3.5" />}
                </div>
                <div className="hidden md:flex flex-col text-left min-w-0 flex-1">
                  <span className="text-xs font-semibold text-foreground leading-tight truncate">
                    {user.name || user.email}
                  </span>
                  <span className="text-[10px] text-muted-foreground capitalize truncate">
                    {user.role?.toLowerCase()}
                  </span>
                </div>
                <ChevronDown className="w-3 h-3 text-muted-foreground opacity-60 shrink-0" />
              </DropdownMenuTrigger>

              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuLabel>
                  <div className="flex flex-col space-y-1">
                    <p className="text-xs font-semibold leading-none text-foreground">{user.name || "User"}</p>
                    <p className="text-[11px] leading-none text-muted-foreground truncate">{user.email}</p>
                  </div>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={() => router.push("/settings")}>
                  <Settings className="w-3.5 h-3.5 text-muted-foreground" />
                  <span>Settings &amp; MCP</span>
                </DropdownMenuItem>
                <DropdownMenuItem onClick={handleLogout} variant="destructive">
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Log Out</span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </div>
      </div>
    </aside>
  );
}
