"use client";

import React, { useEffect, useState } from "react";
import { Server, Cpu, MemoryStick, HardDrive, RefreshCw } from "lucide-react";
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";

interface MetricsResponse {
  success: boolean;
  system: {
    hostname: string;
    platform: string;
    arch: string;
    uptimeSec: number;
    loadAvg: number[];
  };
  metrics: {
    cpu: {
      cores?: number;
      model?: string;
      usagePercent?: number;
      [key: string]: any;
    };
    memory: {
      totalGb?: number;
      usedGb?: number;
      freeGb?: number;
      usagePercent?: number;
      [key: string]: any;
    };
    disk: {
      totalGb?: number;
      usedGb?: number;
      freeGb?: number;
      usagePercent?: number;
      [key: string]: any;
    };
  };
}

function formatUptime(seconds: number): string {
  const days = Math.floor(seconds / 86400);
  const hours = Math.floor((seconds % 86400) / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  const parts: string[] = [];
  if (days > 0) parts.push(`${days}d`);
  if (hours > 0) parts.push(`${hours}h`);
  parts.push(`${mins}m`);
  return parts.join(" ");
}

export function TabServerSpecs() {
  const [data, setData] = useState<MetricsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchSpecs = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/system/metrics");
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.error || "Failed to load server specifications");
      }
      setData(json);
    } catch (err: any) {
      setError(err.message || "Gagal memuat spesifikasi server");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSpecs();
  }, []);

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between gap-4">
        <div>
          <CardTitle className="flex items-center gap-2 text-base">
            <Server className="w-4 h-4 text-muted-foreground" />
            <span>Server Specifications</span>
          </CardTitle>
          <CardDescription>
            Informasi hardware, sistem operasi, dan kapasitas resource server saat ini.
          </CardDescription>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={fetchSpecs}
          disabled={loading}
          className="h-8 gap-1.5 text-xs"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
          <span>Refresh</span>
        </Button>
      </CardHeader>

      <CardContent className="space-y-4">
        {error && (
          <div className="p-3 rounded-lg bg-destructive/10 border border-destructive/20 text-xs text-destructive">
            {error}
          </div>
        )}

        {loading && !data ? (
          <div className="p-8 text-center text-xs text-muted-foreground">
            Memuat spesifikasi server...
          </div>
        ) : data ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* System Info */}
            <div className="p-4 rounded-xl border border-border bg-muted/30 space-y-2.5 sm:col-span-2">
              <div className="text-xs font-semibold text-foreground uppercase tracking-wider">
                Host & OS
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                <div>
                  <div className="text-muted-foreground">Hostname</div>
                  <div className="font-mono font-medium text-foreground mt-0.5 truncate">
                    {data.system.hostname}
                  </div>
                </div>
                <div>
                  <div className="text-muted-foreground">Platform / Arch</div>
                  <div className="font-mono font-medium text-foreground mt-0.5">
                    {data.system.platform} ({data.system.arch})
                  </div>
                </div>
                <div>
                  <div className="text-muted-foreground">Uptime</div>
                  <div className="font-mono font-medium text-foreground mt-0.5">
                    {formatUptime(data.system.uptimeSec)}
                  </div>
                </div>
                <div>
                  <div className="text-muted-foreground">Load Avg</div>
                  <div className="font-mono font-medium text-foreground mt-0.5">
                    {data.system.loadAvg.map((v) => v.toFixed(2)).join(", ")}
                  </div>
                </div>
              </div>
            </div>

            {/* CPU */}
            <div className="p-4 rounded-xl border border-border bg-muted/30 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                  <Cpu className="w-3.5 h-3.5 text-muted-foreground" />
                  CPU
                </span>
                {data.metrics.cpu.usagePercent !== undefined && (
                  <span className="text-xs font-mono font-semibold text-foreground">
                    {data.metrics.cpu.usagePercent.toFixed(1)}%
                  </span>
                )}
              </div>
              <div className="text-xs text-muted-foreground space-y-1">
                {data.metrics.cpu.model && (
                  <div className="truncate text-foreground font-medium" title={data.metrics.cpu.model}>
                    {data.metrics.cpu.model}
                  </div>
                )}
                {data.metrics.cpu.cores !== undefined && (
                  <div>Cores: <span className="font-mono text-foreground">{data.metrics.cpu.cores} vCPU</span></div>
                )}
              </div>
            </div>

            {/* Memory */}
            <div className="p-4 rounded-xl border border-border bg-muted/30 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                  <MemoryStick className="w-3.5 h-3.5 text-muted-foreground" />
                  Memory (RAM)
                </span>
                {data.metrics.memory.usagePercent !== undefined && (
                  <span className="text-xs font-mono font-semibold text-foreground">
                    {data.metrics.memory.usagePercent.toFixed(1)}%
                  </span>
                )}
              </div>
              <div className="text-xs text-muted-foreground space-y-1">
                {data.metrics.memory.totalGb !== undefined && (
                  <div>
                    Total: <span className="font-mono text-foreground">{data.metrics.memory.totalGb.toFixed(2)} GB</span>
                  </div>
                )}
                {data.metrics.memory.usedGb !== undefined && data.metrics.memory.freeGb !== undefined && (
                  <div>
                    Used / Free:{" "}
                    <span className="font-mono text-foreground">
                      {data.metrics.memory.usedGb.toFixed(2)} GB / {data.metrics.memory.freeGb.toFixed(2)} GB
                    </span>
                  </div>
                )}
              </div>
            </div>

            {/* Disk */}
            <div className="p-4 rounded-xl border border-border bg-muted/30 space-y-2 sm:col-span-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                  <HardDrive className="w-3.5 h-3.5 text-muted-foreground" />
                  Storage (Disk)
                </span>
                {data.metrics.disk.usagePercent !== undefined && (
                  <span className="text-xs font-mono font-semibold text-foreground">
                    {data.metrics.disk.usagePercent.toFixed(1)}%
                  </span>
                )}
              </div>
              <div className="text-xs text-muted-foreground flex flex-wrap gap-4">
                {data.metrics.disk.totalGb !== undefined && (
                  <div>
                    Total: <span className="font-mono text-foreground">{data.metrics.disk.totalGb.toFixed(2)} GB</span>
                  </div>
                )}
                {data.metrics.disk.usedGb !== undefined && (
                  <div>
                    Used: <span className="font-mono text-foreground">{data.metrics.disk.usedGb.toFixed(2)} GB</span>
                  </div>
                )}
                {data.metrics.disk.freeGb !== undefined && (
                  <div>
                    Free: <span className="font-mono text-foreground">{data.metrics.disk.freeGb.toFixed(2)} GB</span>
                  </div>
                )}
              </div>
            </div>
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}
