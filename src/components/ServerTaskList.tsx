"use client";

import { useState, useEffect, useCallback } from "react";
import {
  Activity,
  Container,
  Cpu,
  Hammer,
  RefreshCw,
  RotateCcw,
  Search,
  Skull,
  Square,
  MoreVertical,
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
} from "@/components/ui/dropdown-menu";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

interface ServerTaskItem {
  id: string;
  name: string;
  type: "CONTAINER" | "NATIVE_PROCESS" | "DEPLOYMENT";
  status: string;
  detail: string;
  ports?: string;
  pid?: number;
  startedAt?: string;
}

export function ServerTaskList() {
  const [tasks, setTasks] = useState<ServerTaskItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<"ALL" | "CONTAINER" | "NATIVE_PROCESS" | "DEPLOYMENT">("ALL");
  const [search, setSearch] = useState("");
  const [busyKey, setBusyKey] = useState<string | null>(null);

  const fetchTasks = useCallback(async () => {
    try {
      const res = await fetch("/api/system/tasks", { cache: "no-store" });
      const data = await res.json();
      if (data.success) {
        setTasks(data.tasks || []);
      }
    } catch {
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchTasks();
    const timer = setInterval(fetchTasks, 8000);
    return () => clearInterval(timer);
  }, [fetchTasks]);

  const handleAction = async (
    task: ServerTaskItem,
    action: "kill" | "stop" | "restart"
  ) => {
    const key = `${task.id}-${action}`;
    setBusyKey(key);
    try {
      await fetch("/api/system/tasks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: task.id, type: task.type, action }),
      });
      await fetchTasks();
    } finally {
      setBusyKey(null);
    }
  };

  const filtered = tasks.filter((t) => {
    if (filter !== "ALL" && t.type !== filter) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      return (
        t.name.toLowerCase().includes(q) ||
        t.detail.toLowerCase().includes(q) ||
        t.id.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const typeBadge = (type: ServerTaskItem["type"]) => {
    if (type === "CONTAINER") {
      return (
        <Badge variant="outline" className="gap-1 text-[10px] font-mono bg-sky-500/10 text-sky-600 dark:text-sky-400 border-sky-500/30">
          <Container className="w-3 h-3" />
          Container
        </Badge>
      );
    }
    if (type === "NATIVE_PROCESS") {
      return (
        <Badge variant="outline" className="gap-1 text-[10px] font-mono bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/30">
          <Cpu className="w-3 h-3" />
          Native
        </Badge>
      );
    }
    return (
      <Badge variant="outline" className="gap-1 text-[10px] font-mono bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/30">
        <Hammer className="w-3 h-3" />
        Build
      </Badge>
    );
  };

  const statusColor = (status: string) => {
    const s = status.toUpperCase();
    if (s === "RUNNING") return "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/30";
    if (s === "BUILDING") return "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/30";
    return "bg-secondary text-muted-foreground border-border";
  };

  return (
    <Card>
      <CardHeader className="pb-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <CardTitle className="text-base flex items-center gap-2">
              <Activity className="w-4 h-4 text-primary" />
              <span>Server Task List & Process Manager ({tasks.length})</span>
            </CardTitle>
            <CardDescription className="mt-1">
              Monitor, restart, stop, atau kill container Docker, proses native, dan build yang sedang berjalan di server.
            </CardDescription>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={fetchTasks}
            className="gap-1.5 h-8 text-xs cursor-pointer shrink-0"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
            <span>Refresh</span>
          </Button>
        </div>

        {/* Search Bar */}
        <div className="pt-3">
          <div className="relative w-full sm:w-64">
            <Search className="w-3.5 h-3.5 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari task, container, port..."
              className="w-full pl-8 pr-3 py-1.5 rounded-lg bg-background border border-input text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-ring"
            />
          </div>
        </div>
      </CardHeader>

      <CardContent>
        <div className="flex flex-col md:flex-row gap-6 items-start">
          <aside className="w-full md:w-48 shrink-0 flex flex-row md:flex-col gap-1 overflow-x-auto pb-1 md:pb-0">
            {(["ALL", "CONTAINER", "NATIVE_PROCESS", "DEPLOYMENT"] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setFilter(tab)}
                className={`px-3 py-2 rounded-lg text-xs font-medium transition text-left whitespace-nowrap cursor-pointer ${
                  filter === tab
                    ? "bg-secondary text-foreground font-semibold"
                    : "text-muted-foreground hover:text-foreground hover:bg-secondary/50"
                }`}
              >
                {tab === "ALL"
                  ? "All"
                  : tab === "CONTAINER"
                  ? "Containers"
                  : tab === "NATIVE_PROCESS"
                  ? "Native"
                  : "Builds"}
              </button>
            ))}
          </aside>

          <div className="flex-1 min-w-0 w-full">
            {loading && tasks.length === 0 ? (
          <div className="p-8 text-center text-xs text-muted-foreground">
            Memuat daftar task server...
          </div>
        ) : filtered.length === 0 ? (
          <div className="p-8 text-center text-xs text-muted-foreground border border-dashed border-border rounded-lg">
            Tidak ada task atau proses yang cocok dengan filter.
          </div>
        ) : (
          <div className="divide-y divide-border rounded-lg border border-border overflow-visible">
            {filtered.map((task) => {
              const isRunning = task.status === "RUNNING" || task.status === "BUILDING";
              return (
                <div
                  key={`${task.type}-${task.id}`}
                  className="p-3.5 bg-card hover:bg-muted/30 transition-colors flex flex-col md:flex-row md:items-center justify-between gap-3"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-sm text-foreground truncate">
                        {task.name}
                      </span>
                      {typeBadge(task.type)}
                      <Badge variant="outline" className={`text-[10px] font-mono ${statusColor(task.status)}`}>
                        {task.status}
                      </Badge>
                      {task.ports && (
                        <span className="text-[11px] font-mono text-muted-foreground">
                          {task.ports}
                        </span>
                      )}
                      {task.pid && (
                        <span className="text-[11px] font-mono text-muted-foreground">
                          PID: {task.pid}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-muted-foreground font-mono truncate">
                      {task.id.slice(0, 12)} &bull; {task.detail}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {(task.type === "CONTAINER" || isRunning) && (
                      <DropdownMenu>
                        <DropdownMenuTrigger
                          disabled={busyKey !== null}
                          className="inline-flex items-center justify-center rounded-lg border border-border bg-card hover:bg-accent text-foreground h-7 w-7 cursor-pointer transition-colors disabled:opacity-50"
                          aria-label="Task actions"
                        >
                          <MoreVertical className="w-3.5 h-3.5" />
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-40">
                          {task.type === "CONTAINER" && (
                            <>
                              <DropdownMenuItem
                                onClick={() => handleAction(task, "restart")}
                                className="gap-2 text-xs cursor-pointer"
                              >
                                <RotateCcw className="w-3.5 h-3.5" />
                                <span>Restart</span>
                              </DropdownMenuItem>
                              {isRunning && (
                                <DropdownMenuItem
                                  onClick={() => handleAction(task, "stop")}
                                  className="gap-2 text-xs cursor-pointer"
                                >
                                  <Square className="w-3.5 h-3.5" />
                                  <span>Stop</span>
                                </DropdownMenuItem>
                              )}
                            </>
                          )}
                          {isRunning && (
                            <DropdownMenuItem
                              onClick={() => handleAction(task, "kill")}
                              className="gap-2 text-xs text-destructive focus:text-destructive cursor-pointer"
                            >
                              <Skull className="w-3.5 h-3.5" />
                              <span>Kill</span>
                            </DropdownMenuItem>
                          )}
                        </DropdownMenuContent>
                      </DropdownMenu>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
