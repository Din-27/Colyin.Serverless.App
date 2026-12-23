"use client";

import React, { useState, useRef, useEffect } from "react";
import { TerminalSquare, Play, Trash2 } from "lucide-react";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

interface TerminalEntry {
  id: number;
  command: string;
  stdout: string;
  stderr: string;
  exitCode: number;
}

export function ContainerTerminal({
  resourceType,
  resourceId,
}: {
  resourceType: "app" | "addon";
  resourceId: string;
}) {
  const endpoint =
    resourceType === "app"
      ? `/api/apps/${resourceId}/exec`
      : `/api/addons/${resourceId}/exec`;

  const [command, setCommand] = useState("");
  const [running, setRunning] = useState(false);
  const [history, setHistory] = useState<TerminalEntry[]>([]);
  const [cmdHistory, setCmdHistory] = useState<string[]>([]);
  const [histIdx, setHistIdx] = useState(-1);
  const outputRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (outputRef.current) {
      outputRef.current.scrollTop = outputRef.current.scrollHeight;
    }
  }, [history]);

  const runCommand = async (cmdToRun?: string) => {
    const cmd = (cmdToRun ?? command).trim();
    if (!cmd || running) return;

    setRunning(true);
    setCmdHistory((prev) => [cmd, ...prev.slice(0, 49)]);
    setHistIdx(-1);
    if (!cmdToRun) setCommand("");

    try {
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ command: cmd }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setHistory((prev) => [
          ...prev,
          {
            id: Date.now(),
            command: cmd,
            stdout: "",
            stderr: data.error || "Command failed",
            exitCode: 1,
          },
        ]);
      } else {
        setHistory((prev) => [
          ...prev,
          {
            id: Date.now(),
            command: cmd,
            stdout: data.stdout || "",
            stderr: data.stderr || "",
            exitCode: data.exitCode ?? 0,
          },
        ]);
      }
    } catch (err: any) {
      setHistory((prev) => [
        ...prev,
        {
          id: Date.now(),
          command: cmd,
          stdout: "",
          stderr: err.message || "Network error",
          exitCode: 1,
        },
      ]);
    } finally {
      setRunning(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      e.preventDefault();
      runCommand();
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      if (cmdHistory.length > 0) {
        const nextIdx = Math.min(histIdx + 1, cmdHistory.length - 1);
        setHistIdx(nextIdx);
        setCommand(cmdHistory[nextIdx]);
      }
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      if (histIdx > 0) {
        const nextIdx = histIdx - 1;
        setHistIdx(nextIdx);
        setCommand(cmdHistory[nextIdx]);
      } else {
        setHistIdx(-1);
        setCommand("");
      }
    }
  };

  const quickCommands = ["ls -la", "whoami", "ps aux", "env | sort"];

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between gap-4">
        <div>
          <CardTitle className="flex items-center gap-2 text-base">
            <TerminalSquare className="w-4 h-4 text-muted-foreground" />
            <span>Container CLI Terminal</span>
          </CardTitle>
          <CardDescription>
            Jalankan perintah shell (`/bin/sh`) langsung di dalam container {resourceType === "app" ? "aplikasi" : "addon"} yang sedang berjalan.
          </CardDescription>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={() => setHistory([])}
          disabled={history.length === 0}
          className="h-8 gap-1.5 text-xs shrink-0"
        >
          <Trash2 className="w-3.5 h-3.5" />
          <span>Clear</span>
        </Button>
      </CardHeader>

      <CardContent className="space-y-3">
        {/* Quick Commands */}
        <div className="flex flex-wrap items-center gap-1.5">
          {quickCommands.map((qc) => (
            <button
              key={qc}
              type="button"
              onClick={() => runCommand(qc)}
              disabled={running}
              className="px-2 py-1 rounded-md border border-border bg-muted/40 hover:bg-muted text-[11px] font-mono text-muted-foreground hover:text-foreground transition cursor-pointer"
            >
              {qc}
            </button>
          ))}
        </div>

        {/* Terminal Output */}
        <div
          ref={outputRef}
          className="h-80 overflow-y-auto rounded-xl border border-border bg-zinc-950 text-zinc-100 p-4 font-mono text-xs space-y-3"
        >
          {history.length === 0 ? (
            <div className="text-zinc-500">
              Ketik perintah di bawah lalu tekan Enter untuk menjalankan di dalam container...
            </div>
          ) : (
            history.map((entry) => (
              <div key={entry.id} className="space-y-1">
                <div className="flex items-center gap-2 text-emerald-400">
                  <span>$</span>
                  <span className="font-semibold">{entry.command}</span>
                </div>
                {entry.stdout && (
                  <pre className="whitespace-pre-wrap break-words text-zinc-200 leading-relaxed">
                    {entry.stdout}
                  </pre>
                )}
                {entry.stderr && (
                  <pre className="whitespace-pre-wrap break-words text-rose-400 leading-relaxed">
                    {entry.stderr}
                  </pre>
                )}
                {entry.exitCode !== 0 && (
                  <div className="text-[10px] text-rose-400/80">
                    exit code: {entry.exitCode}
                  </div>
                )}
              </div>
            ))
          )}
        </div>

        {/* Command Input */}
        <div className="flex items-center gap-2">
          <div className="relative flex-1">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 font-mono text-xs text-muted-foreground">
              $
            </span>
            <input
              type="text"
              value={command}
              onChange={(e) => setCommand(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Masukkan perintah CLI (contoh: ls -la, cat package.json)..."
              disabled={running}
              className="w-full pl-7 pr-3 py-2 rounded-lg bg-background border border-input font-mono text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-ring"
            />
          </div>
          <Button
            size="sm"
            onClick={() => runCommand()}
            disabled={running || !command.trim()}
            className="h-8 gap-1.5 text-xs shrink-0"
          >
            <Play className="w-3.5 h-3.5" />
            <span>{running ? "Running..." : "Run"}</span>
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
