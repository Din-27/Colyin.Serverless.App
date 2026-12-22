"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import Link from "next/link";
import { Server, Database, RotateCcw, ExternalLink, Lock, Globe } from "lucide-react";
import { StatusBadge } from "@/components/StatusBadge";
import { Button } from "@/components/ui/button";
import { formatAccessUrl } from "@/lib/engine/domains";

interface NodePos {
  x: number;
  y: number;
}

interface TopologyEdge {
  appId: string;
  addonId: string;
  status: "ACTIVE" | "CONFIGURED";
  reason: string;
}

const NODE_WIDTH = 270;
const NODE_HEIGHT = 112;

export function ProjectCanvasBoard({
  projectId,
  applications,
  addons,
}: {
  projectId: string;
  applications: any[];
  addons: any[];
}) {
  const storageKey = `project-canvas-pos-${projectId}`;
  const containerRef = useRef<HTMLDivElement>(null);

  const buildDefaultPositions = useCallback((): Record<string, NodePos> => {
    const pos: Record<string, NodePos> = {};
    applications.forEach((app, idx) => {
      pos[`app-${app.id}`] = { x: 40, y: 40 + idx * 145 };
    });
    addons.forEach((addon, idx) => {
      pos[`addon-${addon.id}`] = { x: 460, y: 40 + idx * 145 };
    });
    return pos;
  }, [applications, addons]);

  const [positions, setPositions] = useState<Record<string, NodePos>>(buildDefaultPositions);
  const [edges, setEdges] = useState<TopologyEdge[]>([]);
  const [dragging, setDragging] = useState<{
    key: string;
    startX: number;
    startY: number;
    origX: number;
    origY: number;
  } | null>(null);

  // Load saved positions
  useEffect(() => {
    try {
      const saved = localStorage.getItem(storageKey);
      if (saved) {
        const parsed = JSON.parse(saved);
        setPositions({ ...buildDefaultPositions(), ...parsed });
      } else {
        setPositions(buildDefaultPositions());
      }
    } catch {
      setPositions(buildDefaultPositions());
    }
  }, [storageKey, buildDefaultPositions]);

  // Fetch topology edges (Env + TCP)
  useEffect(() => {
    let active = true;
    const loadTopology = async () => {
      try {
        const res = await fetch(`/api/projects/${projectId}/topology`, { cache: "no-store" });
        const data = await res.json();
        if (active && data.success) {
          setEdges(data.edges || []);
        }
      } catch {}
    };
    loadTopology();
    const timer = setInterval(loadTopology, 10000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [projectId]);

  const handlePointerDown = (key: string, e: React.PointerEvent) => {
    if ((e.target as HTMLElement).closest("a, button")) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const current = positions[key] || { x: 40, y: 40 };
    setDragging({
      key,
      startX: e.clientX,
      startY: e.clientY,
      origX: current.x,
      origY: current.y,
    });
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!dragging) return;
    const dx = e.clientX - dragging.startX;
    const dy = e.clientY - dragging.startY;
    const nextX = Math.max(12, dragging.origX + dx);
    const nextY = Math.max(12, dragging.origY + dy);
    setPositions((prev) => ({
      ...prev,
      [dragging.key]: { x: nextX, y: nextY },
    }));
  };

  const handlePointerUp = () => {
    if (!dragging) return;
    try {
      localStorage.setItem(storageKey, JSON.stringify(positions));
    } catch {}
    setDragging(null);
  };

  const handleResetLayout = () => {
    const defaults = buildDefaultPositions();
    setPositions(defaults);
    try {
      localStorage.setItem(storageKey, JSON.stringify(defaults));
    } catch {}
  };

  const maxY = Math.max(
    520,
    ...Object.values(positions).map((p) => p.y + NODE_HEIGHT + 60)
  );

  return (
    <div className="space-y-3">
      {/* Canvas Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
        <div className="flex items-center gap-4">
          <span className="flex items-center gap-1.5">
            <span className="w-4 h-0.5 bg-emerald-500 inline-block" />
            <span>Active TCP Connection</span>
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-4 h-0.5 border-t-2 border-dashed border-muted-foreground/60 inline-block" />
            <span>Env Configured</span>
          </span>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={handleResetLayout}
          className="h-7 px-2.5 text-xs gap-1.5 cursor-pointer"
        >
          <RotateCcw className="w-3 h-3" />
          <span>Reset Layout</span>
        </Button>
      </div>

      {/* Interactive Drag & Drop Canvas */}
      <div
        ref={containerRef}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        style={{ minHeight: `${maxY}px` }}
        className="relative w-full overflow-auto rounded-xl border border-border bg-background/60 select-none"
      >
        {/* SVG Connection Lines */}
        <svg className="absolute inset-0 w-full h-full pointer-events-none" style={{ minWidth: 820, minHeight: maxY }}>
          {edges.map((edge) => {
            const from = positions[`app-${edge.appId}`];
            const to = positions[`addon-${edge.addonId}`];
            if (!from || !to) return null;

            const x1 = from.x + NODE_WIDTH;
            const y1 = from.y + NODE_HEIGHT / 2;
            const x2 = to.x;
            const y2 = to.y + NODE_HEIGHT / 2;
            const cx1 = x1 + Math.max(60, Math.abs(x2 - x1) * 0.45);
            const cx2 = x2 - Math.max(60, Math.abs(x2 - x1) * 0.45);
            const pathD = `M ${x1} ${y1} C ${cx1} ${y1}, ${cx2} ${y2}, ${x2} ${y2}`;
            const isActive = edge.status === "ACTIVE";

            return (
              <g key={`${edge.appId}-${edge.addonId}`}>
                <path
                  d={pathD}
                  fill="none"
                  stroke={isActive ? "#10b981" : "currentColor"}
                  strokeOpacity={isActive ? 0.85 : 0.35}
                  strokeWidth={isActive ? 2.5 : 1.75}
                  strokeDasharray={isActive ? "6 4" : "4 4"}
                  className={isActive ? "animate-[dash_1.5s_linear_infinite]" : ""}
                />
                <circle cx={x1} cy={y1} r={3.5} fill={isActive ? "#10b981" : "currentColor"} fillOpacity={0.7} />
                <circle cx={x2} cy={y2} r={3.5} fill={isActive ? "#10b981" : "currentColor"} fillOpacity={0.7} />
              </g>
            );
          })}
        </svg>

        {/* Application Nodes */}
        {applications.map((app) => {
          const pos = positions[`app-${app.id}`] || { x: 40, y: 40 };
          const latestDeploy = app.deployments?.[0];
          const primaryDomain = app.domains?.find((d: any) => d.isPrimary) || app.domains?.[0];
          const accessUrl = formatAccessUrl(primaryDomain?.host, app.internalPort);

          return (
            <div
              key={`app-${app.id}`}
              onPointerDown={(e) => handlePointerDown(`app-${app.id}`, e)}
              style={{
                left: `${pos.x}px`,
                top: `${pos.y}px`,
                width: `${NODE_WIDTH}px`,
              }}
              className="absolute rounded-xl border border-border bg-card p-3.5 shadow-sm hover:shadow-md hover:border-foreground/30 transition-shadow cursor-grab active:cursor-grabbing"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <Server className="w-4 h-4 text-primary shrink-0" />
                  <Link
                    href={`/apps/${app.id}`}
                    className="font-semibold text-sm text-foreground hover:text-primary truncate"
                  >
                    {app.name}
                  </Link>
                </div>
                <StatusBadge status={latestDeploy?.status || "STOPPED"} />
              </div>
              <div className="mt-2 flex items-center justify-between text-[11px] font-mono text-muted-foreground">
                <span>Port {app.internalPort}</span>
                <a
                  href={accessUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center gap-1 text-foreground hover:underline truncate max-w-[140px]"
                >
                  <Globe className="w-3 h-3 shrink-0" />
                  <span className="truncate">{primaryDomain?.host || `:${app.internalPort}`}</span>
                  <ExternalLink className="w-2.5 h-2.5 shrink-0 opacity-60" />
                </a>
              </div>
            </div>
          );
        })}

        {/* Addon / Database Nodes */}
        {addons.map((addon) => {
          const pos = positions[`addon-${addon.id}`] || { x: 460, y: 40 };

          return (
            <div
              key={`addon-${addon.id}`}
              onPointerDown={(e) => handlePointerDown(`addon-${addon.id}`, e)}
              style={{
                left: `${pos.x}px`,
                top: `${pos.y}px`,
                width: `${NODE_WIDTH}px`,
              }}
              className="absolute rounded-xl border border-border bg-card p-3.5 shadow-sm hover:shadow-md hover:border-emerald-500/40 transition-shadow cursor-grab active:cursor-grabbing"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <Database className="w-4 h-4 text-emerald-500 shrink-0" />
                  <Link
                    href={`/addons/${addon.id}`}
                    className="font-semibold text-sm text-foreground hover:text-emerald-500 truncate"
                  >
                    {addon.name}
                  </Link>
                </div>
                <StatusBadge status={addon.status} />
              </div>
              <div className="mt-2 flex items-center justify-between text-[11px] font-mono text-muted-foreground">
                <span className="truncate">{addon.internalHost}:{addon.internalPort}</span>
                <span className="flex items-center gap-1 shrink-0">
                  <Lock className="w-2.5 h-2.5" />
                  {addon.type}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
