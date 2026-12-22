"use client";

import React from "react";
import { ExternalLink, RotateCcw, Radio, Globe, MoreVertical } from "lucide-react";
import { CopyButton } from "@/components/CopyButton";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
} from "@/components/ui/dropdown-menu";
import { useAppConsole } from "./AppConsoleContext";

export function TopAccessBanner() {
  const {
    app,
    activeDeployment,
    isJustDeployed,
    primaryDomain,
    accessUrl,
    localDirectUrl,
    isHttps,
    isLocalhost,
    handleAction,
    actionLoading,
    setActiveTab,
  } = useAppConsole();

  if (activeDeployment?.status !== "ACTIVE" && !isJustDeployed) {
    return null;
  }

  return (
    <div className="p-4 rounded-xl border border-border bg-card shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-4 animate-in fade-in">
      <div className="min-w-0">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-xs font-bold text-foreground">Application is Live &amp; Reachable</span>
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 shadow-xs">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
            ONLINE
          </span>
          {isJustDeployed && (
            <span className="text-[10px] text-muted-foreground font-semibold px-2 py-0.5 rounded-full bg-secondary border border-border shadow-xs">
              Just Deployed!
            </span>
          )}
        </div>

        {/* Clean Endpoint URLs */}
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 mt-2 text-xs">
          {primaryDomain && (
            <div className="flex items-center gap-1.5">
              <a
                href={accessUrl}
                target="_blank"
                rel="noreferrer"
                className="font-mono font-semibold text-foreground hover:underline truncate max-w-md"
              >
                {accessUrl}
              </a>
              <CopyButton text={accessUrl} label="Copy Link" />
            </div>
          )}

          {!isHttps && (
            <>
              <div className="flex items-center gap-1.5 border-l border-border pl-3">
                <a
                  href={localDirectUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="font-mono text-muted-foreground hover:text-foreground hover:underline"
                >
                  :{app.internalPort}
                </a>
                <CopyButton text={localDirectUrl} label="Copy" />
              </div>

              <div className="hidden xl:flex items-center gap-1.5 border-l border-border pl-3">
                <span className="text-[11px] text-muted-foreground font-mono">
                  http://{app.slug}:{app.internalPort}
                </span>
                <CopyButton text={`http://${app.slug}:${app.internalPort}`} label="Copy" />
              </div>
            </>
          )}
        </div>
      </div>

      {/* Action Buttons: Primary Open + Options Dropdown */}
      <div className="flex items-center gap-2 shrink-0">
        <a
          href={accessUrl}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1.5 px-3 h-8 rounded-lg bg-primary hover:bg-primary/90 text-primary-foreground text-xs font-semibold shadow-xs transition cursor-pointer"
        >
          <ExternalLink className="w-3.5 h-3.5" />
          <span>Open</span>
        </a>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              className="inline-flex items-center justify-center w-8 h-8 rounded-lg border border-border bg-secondary hover:bg-accent text-foreground transition cursor-pointer shadow-xs"
              aria-label="More options"
            >
              <MoreVertical className="w-4 h-4" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-48">
            <DropdownMenuItem
              onClick={() => handleAction("restart")}
              disabled={actionLoading !== null}
              className="gap-2 text-xs cursor-pointer"
            >
              <RotateCcw className={`w-3.5 h-3.5 ${actionLoading === "restart" ? "animate-spin text-primary" : ""}`} />
              <span>{actionLoading === "restart" ? "Restarting..." : "Restart Service"}</span>
            </DropdownMenuItem>
            {!isHttps && (
              <DropdownMenuItem
                onClick={() => window.open(localDirectUrl, "_blank", "noopener,noreferrer")}
                className="gap-2 text-xs cursor-pointer"
              >
                <Radio className="w-3.5 h-3.5" />
                <span>Direct Port :{app.internalPort}</span>
              </DropdownMenuItem>
            )}
            {isLocalhost && !isHttps && (
              <DropdownMenuItem
                onClick={() => setActiveTab("settings")}
                className="gap-2 text-xs cursor-pointer"
              >
                <Globe className="w-3.5 h-3.5" />
                <span>Custom Domains</span>
              </DropdownMenuItem>
            )}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </div>
  );
}

