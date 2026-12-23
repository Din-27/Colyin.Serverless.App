"use client";

import React, { useEffect, useState } from "react";
import { ShieldCheck, Save } from "lucide-react";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

interface SecurityConfig {
  noNewPrivileges: boolean;
  dropAllCaps: boolean;
  readOnlyRootfs: boolean;
  pidsLimit: number;
}

export function SecuritySettingsCard({
  resourceType,
  resourceId,
}: {
  resourceType: "app" | "addon";
  resourceId: string;
}) {
  const endpoint =
    resourceType === "app"
      ? `/api/apps/${resourceId}/security`
      : `/api/addons/${resourceId}/security`;

  const [config, setConfig] = useState<SecurityConfig>({
    noNewPrivileges: true,
    dropAllCaps: true,
    readOnlyRootfs: false,
    pidsLimit: 512,
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string } | null>(null);

  useEffect(() => {
    let active = true;
    fetch(endpoint)
      .then((res) => res.json())
      .then((data) => {
        if (active && data.success && data.security) {
          setConfig(data.security);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [endpoint]);

  const handleSave = async () => {
    setSaving(true);
    setFeedback(null);
    try {
      const res = await fetch(endpoint, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(config),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Gagal menyimpan pengaturan security");
      }
      setConfig(data.security);
      setFeedback({
        type: "success",
        text: "Konfigurasi security disimpan. Redeploy / restart container untuk menerapkan.",
      });
    } catch (err: any) {
      setFeedback({ type: "error", text: err.message });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between gap-4">
        <div>
          <CardTitle className="flex items-center gap-2 text-base">
            <ShieldCheck className="w-4 h-4 text-muted-foreground" />
            <span>Container Security Hardening</span>
          </CardTitle>
          <CardDescription>
            Kustomisasi isolasi dan batasan keamanan kernel untuk container {resourceType === "app" ? "aplikasi" : "addon"} ini.
          </CardDescription>
        </div>
        <Button
          size="sm"
          onClick={handleSave}
          disabled={loading || saving}
          className="h-8 gap-1.5 text-xs shrink-0"
        >
          <Save className="w-3.5 h-3.5" />
          <span>{saving ? "Saving..." : "Save Security"}</span>
        </Button>
      </CardHeader>

      <CardContent className="space-y-4">
        {feedback && (
          <div
            className={`p-3 rounded-lg border text-xs ${
              feedback.type === "success"
                ? "bg-emerald-500/10 border-emerald-500/20 text-emerald-600 dark:text-emerald-400"
                : "bg-destructive/10 border-destructive/20 text-destructive"
            }`}
          >
            {feedback.text}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <label className="flex items-start gap-3 p-3 rounded-lg border border-border bg-muted/20 cursor-pointer">
            <input
              type="checkbox"
              checked={config.noNewPrivileges}
              onChange={(e) => setConfig({ ...config, noNewPrivileges: e.target.checked })}
              className="mt-0.5"
            />
            <div>
              <div className="font-semibold text-foreground">No New Privileges</div>
              <div className="text-muted-foreground mt-0.5">
                Mencegah proses di dalam container mendapatkan hak akses root baru.
              </div>
            </div>
          </label>

          <label className="flex items-start gap-3 p-3 rounded-lg border border-border bg-muted/20 cursor-pointer">
            <input
              type="checkbox"
              checked={config.dropAllCaps}
              onChange={(e) => setConfig({ ...config, dropAllCaps: e.target.checked })}
              className="mt-0.5"
            />
            <div>
              <div className="font-semibold text-foreground">Drop All Capabilities</div>
              <div className="text-muted-foreground mt-0.5">
                Menghapus seluruh Linux capabilities (`CapDrop: ALL`) untuk meminimalkan attack surface.
              </div>
            </div>
          </label>

          <label className="flex items-start gap-3 p-3 rounded-lg border border-border bg-muted/20 cursor-pointer">
            <input
              type="checkbox"
              checked={config.readOnlyRootfs}
              onChange={(e) => setConfig({ ...config, readOnlyRootfs: e.target.checked })}
              className="mt-0.5"
            />
            <div>
              <div className="font-semibold text-foreground">Read-Only Root Filesystem</div>
              <div className="text-muted-foreground mt-0.5">
                Mengunci filesystem root container agar tidak bisa dimodifikasi saat runtime.
              </div>
            </div>
          </label>

          <div className="p-3 rounded-lg border border-border bg-muted/20 space-y-1.5">
            <div className="font-semibold text-foreground">PIDs Limit</div>
            <input
              type="number"
              min={32}
              max={8192}
              value={config.pidsLimit}
              onChange={(e) =>
                setConfig({ ...config, pidsLimit: Math.max(32, Number(e.target.value) || 512) })
              }
              className="w-full px-2.5 py-1.5 rounded-md bg-background border border-input text-xs font-mono text-foreground"
            />
            <div className="text-muted-foreground">
              Batas maksimal proses (mencegah fork bomb, default 512).
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
