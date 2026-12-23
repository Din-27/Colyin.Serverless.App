"use client";

import React from "react";
import {
  Activity,
  GitCommit,
  Terminal,
  Key,
  Settings,
  RefreshCw,
  RotateCcw,
  Square,
  Play,
  CheckCircle2,
  AlertCircle,
  Copy,
  TerminalSquare,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { HoverCard, HoverCardTrigger, HoverCardContent } from "@/components/ui/hover-card";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
} from "@/components/ui/dropdown-menu";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  AppConsoleProvider,
  useAppConsole,
  TabKey,
} from "./app-console/AppConsoleContext";
import { TopAccessBanner } from "./app-console/TopAccessBanner";
import { TabOverview } from "./app-console/TabOverview";
import { TabDeployments } from "./app-console/TabDeployments";
import { TabDockerLogs } from "./app-console/TabDockerLogs";
import { TabEnvironment } from "./app-console/TabEnvironment";
import { TabDomainsSettings } from "./app-console/TabDomainsSettings";
import { AppReplicasPanel } from "./AppReplicasPanel";
import { SecuritySettingsCard } from "./SecuritySettingsCard";
import { ContainerTerminal } from "./ContainerTerminal";

function AppConsoleContent() {
  const {
    activeTab,
    setActiveTab,
    app,
    actionFeedback,
    setActionFeedback,
    currentAppStatus,
    actionLoading,
    handleAction,
    isDeploying,
    handleDeploy,
  } = useAppConsole();

  const tabs: Array<{ id: TabKey; label: string; icon: any; description: string }> = [
    { id: "overview", label: "Overview", icon: Activity, description: "System telemetry, CPU & memory limits, and runtime access endpoints." },
    { id: "deployments", label: "Deployments", icon: GitCommit, description: "Rollout history, Git commit hashes, and automated build pipelines." },
    { id: "logs", label: "Docker Logs", icon: Terminal, description: "Live streaming container output, build events, and stderr diagnostics." },
    { id: "terminal", label: "Terminal", icon: TerminalSquare, description: "Interactive container CLI shell for debugging and maintenance." },
    { id: "env", label: "Environment", icon: Key, description: "Encrypted environment variables and application secrets injected at runtime." },
    { id: "replicas", label: "Replicas & Failover", icon: Copy, description: "Replicate this application and switch traffic to healthy instances." },
    { id: "settings", label: "Network & Domains", icon: Settings, description: "Traefik ingress routes, SSL certificates, and cgroups resource limits." },
  ];

  return (
    <div className="space-y-6">
      {/* Top Application Access Banner */}
      <TopAccessBanner />

      {/* Action Feedback Banner with Theme Adaptive Colors */}
      {actionFeedback && (
        <div
          className={`p-3 rounded-xl border text-xs flex items-center justify-between gap-3 animate-in fade-in shadow-2xs ${
            actionFeedback.type === "success"
              ? "border-emerald-500/20 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
              : "border-destructive/20 bg-destructive/10 text-destructive"
          }`}
        >
          <div className="flex items-center gap-2">
            {actionFeedback.type === "success" ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 text-destructive shrink-0" />
            )}
            <span className="font-medium">{actionFeedback.text}</span>
          </div>
          <button
            onClick={() => setActionFeedback(null)}
            className="text-muted-foreground hover:text-foreground text-xs px-1 cursor-pointer"
          >
            &times;
          </button>
        </div>
      )}

      {/* Tab Navigation & Action Controls with Vertical Left Sidebar */}
      <Tabs value={activeTab} onValueChange={(val) => setActiveTab(val as TabKey)} className="space-y-4">
        <div className="flex items-center justify-end border-b border-border/80 pb-3">
          {/* Action Controls Group: Actions Dropdown + Redeploy */}
          <div className="flex items-center gap-2 pb-1 sm:pb-0 shrink-0">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={actionLoading !== null}
                  className="gap-1.5 text-xs h-8 cursor-pointer shadow-xs"
                >
                  <span>Actions</span>
                  <ChevronDown className="w-3.5 h-3.5 opacity-70" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-44">
                {currentAppStatus === "ACTIVE" ? (
                  <>
                    <DropdownMenuItem
                      onClick={() => handleAction("restart")}
                      className="gap-2 text-xs cursor-pointer"
                    >
                      <RotateCcw className={cn("w-3.5 h-3.5", actionLoading === "restart" && "animate-spin")} />
                      <span>{actionLoading === "restart" ? "Restarting..." : "Restart Container"}</span>
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      onClick={() => handleAction("stop")}
                      className="gap-2 text-xs text-destructive focus:text-destructive cursor-pointer"
                    >
                      <Square className="w-3.5 h-3.5" />
                      <span>{actionLoading === "stop" ? "Stopping..." : "Stop Container"}</span>
                    </DropdownMenuItem>
                  </>
                ) : (
                  <DropdownMenuItem
                    onClick={() => handleAction("start")}
                    className="gap-2 text-xs cursor-pointer"
                  >
                    <Play className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                    <span>{actionLoading === "start" ? "Starting..." : "Start Container"}</span>
                  </DropdownMenuItem>
                )}
              </DropdownMenuContent>
            </DropdownMenu>

            <Button
              variant="brand"
              size="sm"
              onClick={handleDeploy}
              disabled={isDeploying || actionLoading !== null}
              className="gap-1.5 text-xs h-8 cursor-pointer shadow-xs"
            >
              <RefreshCw className={cn("w-3.5 h-3.5", isDeploying && "animate-spin")} />
              <span>Redeploy</span>
            </Button>
          </div>
        </div>

        <div className="flex flex-col md:flex-row gap-6 items-start">
          <TabsList className="flex flex-row md:flex-col items-stretch justify-start bg-muted/60 p-1.5 rounded-xl border border-border h-auto gap-1 overflow-x-auto max-w-full w-full md:w-56 shrink-0">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              return (
                <TabsTrigger
                  key={tab.id}
                  value={tab.id}
                  className="justify-start gap-2.5 py-2 px-3 text-xs w-auto md:w-full"
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" />
                  <span>{tab.label}</span>
                </TabsTrigger>
              );
            })}
          </TabsList>

          <div className="flex-1 min-w-0 w-full">
            {/* Tab Panels */}
        <TabsContent value="overview">
          <TabOverview />
        </TabsContent>
        <TabsContent value="deployments">
          <TabDeployments />
        </TabsContent>
        <TabsContent value="logs">
          <TabDockerLogs />
        </TabsContent>
        <TabsContent value="terminal">
          <ContainerTerminal resourceType="app" resourceId={app.id} />
        </TabsContent>
        <TabsContent value="env">
          <TabEnvironment />
        </TabsContent>
        <TabsContent value="replicas">
          <AppReplicasPanel appId={app.id} />
        </TabsContent>
        <TabsContent value="settings" className="space-y-6">
          <TabDomainsSettings />
          <SecuritySettingsCard resourceType="app" resourceId={app.id} />
        </TabsContent>
          </div>
        </div>
      </Tabs>
    </div>
  );
}

export function AppConsoleTabs({
  app,
  activeDeployment,
  dockerOnline = false,
}: {
  app: any;
  activeDeployment?: any;
  dockerOnline?: boolean;
}) {
  return (
    <AppConsoleProvider
      app={app}
      activeDeployment={activeDeployment}
      dockerOnline={dockerOnline}
    >
      <AppConsoleContent />
    </AppConsoleProvider>
  );
}
