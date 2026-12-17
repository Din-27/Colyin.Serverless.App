"use client";

import React, { useState, useEffect, useRef } from "react";
import { Eye, EyeOff, Trash2, Upload, FileText } from "lucide-react";
import { CopyButton } from "@/components/CopyButton";
import { useAppConsole } from "./AppConsoleContext";

export function TabEnvironment() {
  const { app } = useAppConsole();
  const appId = app.id;

  const [envs, setEnvs] = useState<Array<{ id: string; key: string; value: string }>>([]);
  const [showValues, setShowValues] = useState<Record<string, boolean>>({});
  const [loading, setLoading] = useState(true);
  const [newKey, setNewKey] = useState("");
  const [newVal, setNewVal] = useState("");
  const [showImport, setShowImport] = useState(false);
  const [importText, setImportText] = useState("");
  const [importing, setImporting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const loadEnvs = async () => {
    try {
      const res = await fetch(`/api/apps/${appId}/env`);
      const data = await res.json();
      if (data.success) {
        setEnvs(data.variables);
      }
    } catch { }
    setLoading(false);
  };

  useEffect(() => {
    loadEnvs();
  }, [appId]);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newKey.trim()) return;

    await fetch(`/api/apps/${appId}/env`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        variables: [{ key: newKey.trim(), value: newVal }],
      }),
    });

    setNewKey("");
    setNewVal("");
    loadEnvs();
  };

  const handleDelete = async (key: string) => {
    await fetch(`/api/apps/${appId}/env`, {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ key }),
    });
    loadEnvs();
  };

  const parseEnvText = (raw: string): Array<{ key: string; value: string }> => {
    const result: Array<{ key: string; value: string }> = [];
    for (const rawLine of raw.split(/\r?\n/)) {
      const line = rawLine.trim();
      if (!line || line.startsWith("#")) continue;
      const cleaned = line.startsWith("export ") ? line.slice(7).trim() : line;
      const eqIdx = cleaned.indexOf("=");
      if (eqIdx <= 0) continue;
      const key = cleaned.slice(0, eqIdx).trim();
      let value = cleaned.slice(eqIdx + 1).trim();
      if (value.startsWith('"') && value.endsWith('"') && value.length >= 2) {
        value = value.slice(1, -1).replace(/\\"/g, '"').replace(/\\n/g, "\n");
      } else if (value.startsWith("'") && value.endsWith("'") && value.length >= 2) {
        value = value.slice(1, -1).replace(/\\'/g, "'");
      }
      if (key) result.push({ key, value });
    }
    return result;
  };

  const handleBulkImport = async () => {
    const parsed = parseEnvText(importText);
    if (parsed.length === 0) return;
    setImporting(true);
    try {
      await fetch(`/api/apps/${appId}/env`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ variables: parsed }),
      });
      setImportText("");
      setShowImport(false);
      await loadEnvs();
    } finally {
      setImporting(false);
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const content = typeof ev.target?.result === "string" ? ev.target.result : "";
      setImportText(content);
    };
    reader.readAsText(file);
    e.target.value = "";
  };

  return (
    <div className="rounded-xl border border-border bg-card shadow-xs p-6 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-semibold text-foreground">Environment Variables</h3>
          <p className="text-xs text-muted-foreground mt-1">
            All secrets are encrypted at rest using AES-256-GCM. Decrypted only inside container memory.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowImport((v) => !v)}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-border bg-secondary hover:bg-accent text-foreground text-xs font-semibold cursor-pointer transition shrink-0"
        >
          <Upload className="w-3.5 h-3.5" />
          <span>{showImport ? "Close Import" : "Import .env"}</span>
        </button>
      </div>

      {showImport && (
        <div className="rounded-lg border border-border bg-background/60 p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-foreground flex items-center gap-1.5">
              <FileText className="w-3.5 h-3.5 text-primary" />
              Paste isi file <code className="font-mono">.env</code> atau upload file
            </span>
            <input
              ref={fileInputRef}
              type="file"
              accept=".env,.env.*,text/plain"
              onChange={handleFileUpload}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="px-2.5 py-1 rounded-md border border-border bg-secondary hover:bg-accent text-foreground text-[11px] font-medium cursor-pointer transition"
            >
              Pilih File .env
            </button>
          </div>
          <textarea
            rows={5}
            value={importText}
            onChange={(e) => setImportText(e.target.value)}
            placeholder={"PORT=8080\nDATABASE_URL=\"postgresql://...\"\nCORS_ORIGIN=https://example.com"}
            className="w-full px-3 py-2 rounded-lg bg-background border border-input text-foreground font-mono text-xs focus:outline-none focus:ring-1 focus:ring-ring"
          />
          <div className="flex items-center justify-between">
            <span className="text-[11px] text-muted-foreground">
              {parseEnvText(importText).length} variabel terdeteksi
            </span>
            <button
              type="button"
              disabled={importing || parseEnvText(importText).length === 0}
              onClick={handleBulkImport}
              className="px-4 py-1.5 rounded-lg bg-primary hover:bg-primary/90 text-primary-foreground text-xs font-semibold cursor-pointer transition disabled:opacity-50"
            >
              {importing ? "Importing..." : "Import Variables"}
            </button>
          </div>
        </div>
      )}

      {/* Add New Var Form */}
      <form onSubmit={handleAdd} className="flex flex-col sm:flex-row gap-3">
        <input
          type="text"
          placeholder="KEY (e.g. DATABASE_URL)"
          value={newKey}
          onChange={(e) => setNewKey(e.target.value)}
          className="flex-1 px-3 py-2 rounded-lg bg-background border border-input text-foreground font-mono text-xs focus:outline-none focus:ring-1 focus:ring-ring"
        />
        <input
          type="text"
          placeholder="VALUE"
          value={newVal}
          onChange={(e) => setNewVal(e.target.value)}
          className="flex-1 px-3 py-2 rounded-lg bg-background border border-input text-foreground font-mono text-xs focus:outline-none focus:ring-1 focus:ring-ring"
        />
        <button
          type="submit"
          className="px-4 py-2 rounded-lg bg-primary hover:bg-primary/90 text-primary-foreground text-xs font-semibold cursor-pointer transition shadow-xs"
        >
          Add Variable
        </button>
      </form>

      {/* Env Vars Table */}
      <div className="divide-y divide-border rounded-lg border border-border overflow-hidden bg-card">
        {envs.length === 0 ? (
          <div className="p-6 text-center text-xs text-muted-foreground">
            No environment variables configured.
          </div>
        ) : (
          envs.map((env) => {
            const isRevealed = !!showValues[env.id];
            return (
              <div
                key={env.id}
                className="p-3 flex items-center justify-between text-xs font-mono hover:bg-accent/40"
              >
                <div className="w-1/3 font-semibold text-foreground truncate">{env.key}</div>
                <div className="flex-1 text-muted-foreground truncate px-4">
                  {isRevealed ? env.value : "••••••••••••••••••••"}
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() =>
                      setShowValues((prev) => ({ ...prev, [env.id]: !prev[env.id] }))
                    }
                    className="p-1 text-muted-foreground hover:text-foreground cursor-pointer"
                    title={isRevealed ? "Hide secret" : "Reveal secret"}
                  >
                    {isRevealed ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  </button>
                  <CopyButton text={env.value} label="Copy" />
                  <button
                    onClick={() => handleDelete(env.key)}
                    className="p-1 text-muted-foreground hover:text-rose-500 transition cursor-pointer"
                    title="Delete variable"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}

