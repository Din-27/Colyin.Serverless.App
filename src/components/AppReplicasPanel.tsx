"use client";

import React, { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Copy, ArrowRightLeft, RefreshCw, ExternalLink, Server } from "lucide-react";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

interface ReplicaItem {
  id: string;
  name: string;
  slug: string;
  branch: string;
  internalPort: number;
  domains: Array<{ id: string; domain: string }>;
  latestDeployment: {
    id: string;
    status: string;
    hostPort: number | null;
    createdAt: string;
  } | null;
}

export function AppReplicasPanel({ appId }: { appId: string }) {
  const router = useRouter();
  const [replicas, setReplicas] = useState<ReplicaItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [replicating, setReplicating] = useState(false);
  const [switchingId, setSwitchingId] = useState<string | null>(null);
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const loadReplicas = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/apps/${appId}/replicate`);
      const data = await res.json();
      if (data.success) {
        setReplicas(data.replicas || []);
      }
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, [appId]);

  useEffect(() => {
    loadReplicas();
  }, [loadReplicas]);

  const handleReplicate = async () => {
    setReplicating(true);
    setMessage(null);
    try {
      const res = await fetch(`/api/apps/${appId}/replicate`, { method: "POST" });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Gagal mereplikasi aplikasi");
      }
      setMessage({
        type: "success",
        text: `Replika "${data.replica.name}" berhasil dibuat. Silakan deploy replika tersebut agar siap digunakan sebagai failover.`,
      });
      await loadReplicas();
    } catch (err: any) {
      setMessage({ type: "error", text: err.message });
    } finally {
      setReplicating(false);
    }
  };

  const handleSwitch = async (targetAppId: string, targetName: string) => {
    setSwitchingId(targetAppId);
    setMessage(null);
    try {
      const res = await fetch(`/api/apps/${appId}/switch`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ targetAppId }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Gagal melakukan switch server");
      }
      setMessage({
        type: "success",
        text: `Traffic/domain (${data.movedDomains} domain) berhasil dialihkan ke "${targetName}".`,
      });
      await loadReplicas();
      router.refresh();
    } catch (err: any) {
      setMessage({ type: "error", text: err.message });
    } finally {
      setSwitchingId(null);
    }
  };

  return (
    <Card>
      <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <CardTitle className="flex items-center gap-2 text-base">
            <Server className="w-4 h-4 text-muted-foreground" />
            <span>Replicas & Server Failover</span>
          </CardTitle>
          <CardDescription>
            Buat replika aplikasi yang sama atau alihkan traffic/domain ke server replika yang sehat jika server utama mengalami error.
          </CardDescription>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <Button
            variant="outline"
            size="sm"
            onClick={loadReplicas}
            disabled={loading}
            className="h-8 gap-1.5 text-xs"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
            <span>Refresh</span>
          </Button>
          <Button
            size="sm"
            onClick={handleReplicate}
            disabled={replicating}
            className="h-8 gap-1.5 text-xs"
          >
            <Copy className="w-3.5 h-3.5" />
            <span>{replicating ? "Replicating..." : "Replicate App"}</span>
          </Button>
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        {message && (
          <div
            className={`p-3 rounded-lg border text-xs ${
              message.type === "success"
                ? "bg-emerald-500/10 border-emerald-500/20 text-emerald-600 dark:text-emerald-400"
                : "bg-destructive/10 border-destructive/20 text-destructive"
            }`}
          >
            {message.text}
          </div>
        )}

        {loading && replicas.length === 0 ? (
          <div className="p-8 text-center text-xs text-muted-foreground">
            Memuat daftar replika...
          </div>
        ) : replicas.length === 0 ? (
          <div className="p-8 text-center text-xs text-muted-foreground border border-dashed border-border rounded-lg">
            Belum ada replika untuk aplikasi ini.
          </div>
        ) : (
          <div className="divide-y divide-border rounded-lg border border-border overflow-hidden">
            {replicas.map((rep) => {
              const isCurrent = rep.id === appId;
              const status = rep.latestDeployment?.status || "NOT_DEPLOYED";
              const isHealthy = status === "RUNNING";

              return (
                <div
                  key={rep.id}
                  className="p-3.5 bg-card hover:bg-muted/30 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-sm text-foreground truncate">
                        {rep.name}
                      </span>
                      {isCurrent && (
                        <Badge variant="secondary" className="text-[10px]">
                          Current
                        </Badge>
                      )}
                      <Badge
                        variant={isHealthy ? "default" : status === "FAILED" ? "destructive" : "outline"}
                        className="text-[10px]"
                      >
                        {status}
                      </Badge>
                    </div>
                    <div className="text-xs text-muted-foreground flex flex-wrap items-center gap-3">
                      <span>Branch: <span className="font-mono text-foreground">{rep.branch}</span></span>
                      <span>Port: <span className="font-mono text-foreground">{rep.latestDeployment?.hostPort || rep.internalPort}</span></span>
                      <span>Domains: <span className="font-mono text-foreground">{rep.domains.length}</span></span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {!isCurrent && (
                      <>
                        <Link
                          href={`/apps/${rep.id}`}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-border text-xs font-medium hover:bg-accent transition-colors"
                        >
                          <ExternalLink className="w-3 h-3" />
                          <span>Open</span>
                        </Link>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleSwitch(rep.id, rep.name)}
                          disabled={switchingId === rep.id}
                          className="h-7 gap-1.5 text-xs"
                        >
                          <ArrowRightLeft className="w-3 h-3" />
                          <span>{switchingId === rep.id ? "Switching..." : "Switch Server"}</span>
                        </Button>
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
