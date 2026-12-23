"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter, usePathname } from "next/navigation";
import {
  Layers,
  Activity,
  LogOut,
  User,
  Shield,
  Server,
  Radio,
  FolderKanban,
  BookOpen,
  Coffee,
  ChevronDown,
  Settings,
} from "lucide-react";
import { ThemeToggle } from "@/components/ThemeToggle";
import { ColyinLogo } from "@/components/ColyinLogo";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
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
    // Check docker status
    fetch("/api/system/status")
      .then((res) => res.json())
      .then((data) => {
        setOnline(!!data?.status?.online);
      })
      .catch(() => setOnline(false));

    // Check user auth session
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

  // Hide the navbar entirely on login screen
  if (pathname === "/login") {
    return null;
  }

  const navItems = [
    { href: "/", label: "Projects", icon: FolderKanban, exact: true },
    { href: "/overview", label: "Overview", icon: Activity, exact: false },
    { href: "/docs", label: "Docs", icon: BookOpen, exact: false },
  ];

  return (
    <header className="sticky top-0 z-40 w-full border-b border-border bg-background transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-15 flex items-center justify-between">
        {/* Left: Brand & Navigation */}
        <div className="flex items-center gap-6 md:gap-8">
          <Link href="/" className="group flex items-center transition-opacity hover:opacity-90">
            <ColyinLogo size={32} showText={true} />
          </Link>

          {user && (
            <nav className="flex items-center gap-1.5">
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
                      "flex items-center gap-2 px-3 py-1.5 text-xs font-medium rounded-lg transition-all duration-150",
                      isActive
                        ? "bg-secondary text-foreground font-semibold shadow-xs border border-border/60"
                        : "text-muted-foreground hover:text-foreground hover:bg-accent/60"
                    )}
                  >
                    <Icon className={cn("w-3.5 h-3.5", isActive ? "text-foreground" : "text-muted-foreground")} />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </nav>
          )}
        </div>

        {/* Right: Engine Status, Theme Toggle & User Info */}
        <div className="flex items-center gap-3">
          {/* Docker Engine Status Indicator */}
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

          {/* User Account Dropdown using shadcn UI */}
          {user && (
            <div className="flex items-center pl-2 border-l border-border">
              <DropdownMenu>
                <DropdownMenuTrigger className="flex items-center gap-2 p-1.5 rounded-lg hover:bg-accent/80 transition-colors border border-transparent hover:border-border text-left">
                  <div className="w-7 h-7 rounded-full bg-secondary flex items-center justify-center text-foreground font-semibold text-xs border border-border">
                    {user.name ? user.name.slice(0, 2).toUpperCase() : <User className="w-3.5 h-3.5" />}
                  </div>
                  <div className="hidden md:flex flex-col text-left">
                    <span className="text-xs font-semibold text-foreground leading-tight truncate max-w-[120px]">
                      {user.name || user.email}
                    </span>
                    <span className="text-[10px] text-muted-foreground capitalize">
                      {user.role?.toLowerCase()}
                    </span>
                  </div>
                  <ChevronDown className="w-3 h-3 text-muted-foreground opacity-60 ml-0.5" />
                </DropdownMenuTrigger>

                <DropdownMenuContent align="end" className="w-56">
                  <DropdownMenuLabel>
                    <div className="flex flex-col space-y-1">
                      <p className="text-xs font-semibold leading-none text-foreground">{user.name || "User"}</p>
                      <p className="text-[11px] leading-none text-muted-foreground truncate">{user.email}</p>
                    </div>
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={() => router.push("/")}>
                    <FolderKanban className="w-3.5 h-3.5 text-muted-foreground" />
                    <span>Projects</span>
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => router.push("/overview")}>
                    <Activity className="w-3.5 h-3.5 text-muted-foreground" />
                    <span>System Overview</span>
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => router.push("/settings")}>
                    <Settings className="w-3.5 h-3.5 text-muted-foreground" />
                    <span>Settings &amp; MCP</span>
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={handleLogout} variant="destructive">
                    <LogOut className="w-3.5 h-3.5" />
                    <span>Log Out</span>
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
