"use client";

import React from "react";
import { Loader2, Database, Terminal, Settings, TerminalSquare } from "lucide-react";
import {
  AddonStudioProvider,
  useAddonStudio,
} from "./addon-studio/AddonStudioContext";
import { AddonConnectionCard } from "./addon-studio/AddonConnectionCard";
import { WebSqlStudio } from "./addon-studio/WebSqlStudio";
import { WebRedisStudio } from "./addon-studio/WebRedisStudio";
import { AddonSettingsCard } from "./addon-studio/AddonSettingsCard";
import { SecuritySettingsCard } from "./SecuritySettingsCard";
import { ContainerTerminal } from "./ContainerTerminal";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";

function AddonStudioContent({ addonId }: { addonId: string }) {
  const { data, loading, activeTab, setActiveTab } = useAddonStudio();

  if (loading) {
    return (
      <div className="p-12 text-center text-xs text-muted-foreground">
        <Loader2 className="w-5 h-5 animate-spin mx-auto mb-2 text-muted-foreground" />
        Loading addon configuration...
      </div>
    );
  }

  if (!data) {
    return <div className="text-xs text-rose-400">Failed to load addon data.</div>;
  }

  const isPostgres = data.type === "POSTGRESQL";
  const isRedis = data.type === "REDIS";
  const hasInteractiveStudio = isPostgres || isRedis;

  return (
    <Tabs value={activeTab} onValueChange={setActiveTab} className="flex flex-col md:flex-row gap-6 items-start">
      {/* Vertical Left Sidebar TabsList */}
      <TabsList className="flex flex-row md:flex-col items-stretch justify-start bg-muted/60 p-1.5 rounded-xl border border-border h-auto gap-1 overflow-x-auto max-w-full w-full md:w-60 shrink-0">
        <TabsTrigger value="credentials" className="justify-start gap-2.5 py-2 px-3 text-xs w-auto md:w-full">
          <Database className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
          <span>Connection & Credentials</span>
        </TabsTrigger>

        {hasInteractiveStudio && (
          <TabsTrigger value="studio" className="justify-start gap-2.5 py-2 px-3 text-xs w-auto md:w-full">
            <Terminal className="w-3.5 h-3.5 text-foreground shrink-0" />
            <span>Interactive Studio ({isPostgres ? "SQL" : "Redis"})</span>
          </TabsTrigger>
        )}

        <TabsTrigger value="settings" className="justify-start gap-2.5 py-2 px-3 text-xs w-auto md:w-full">
          <Settings className="w-3.5 h-3.5 text-amber-500 shrink-0" />
          <span>Configuration & Settings</span>
        </TabsTrigger>
        <TabsTrigger value="terminal" className="justify-start gap-2.5 py-2 px-3 text-xs w-auto md:w-full">
          <TerminalSquare className="w-3.5 h-3.5 shrink-0" />
          <span>Terminal</span>
        </TabsTrigger>
      </TabsList>

      {/* shadcn UI TabsContent */}
      <div className="flex-1 min-w-0 w-full">
        <TabsContent value="credentials">
          <AddonConnectionCard />
        </TabsContent>

        {hasInteractiveStudio && (
          <TabsContent value="studio" className="space-y-6">
            <WebSqlStudio />
            <WebRedisStudio />
          </TabsContent>
        )}

        <TabsContent value="settings" className="space-y-6">
          <AddonSettingsCard />
          <SecuritySettingsCard resourceType="addon" resourceId={addonId} />
        </TabsContent>
        <TabsContent value="terminal">
          <ContainerTerminal resourceType="addon" resourceId={addonId} />
        </TabsContent>
      </div>
    </Tabs>
  );
}

export function AddonConnectClient({ addonId }: { addonId: string }) {
  return (
    <AddonStudioProvider addonId={addonId}>
      <AddonStudioContent addonId={addonId} />
    </AddonStudioProvider>
  );
}
