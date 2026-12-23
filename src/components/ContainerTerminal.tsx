"use client";

import React, { useState, useRef, useEffect } from "react";
import { Trash2 } from "lucide-react";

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
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (outputRef.current) {
      outputRef.current.scrollTop = outputRef.current.scrollHeight;
    }
  }, [history, running]);

  const runCommand = async () => {
    const cmd = command.trim();
    if (!cmd || running) return;

    if (cmd === "clear") {
      setHistory([]);
      setCommand("");
      return;
    }

    setRunning(true);
    setCmdHistory((prev) => [cmd, ...prev.slice(0, 49)]);
    setHistIdx(-1);
    setCommand("");

    try {
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ command: cmd }),
      });
      const data = await res.json();
      setHistory((prev) => [
        ...prev,
        {
          id: Date.now(),
          command: cmd,
          stdout: res.ok && data.success ? data.stdout || "" : "",
          stderr: res.ok && data.success ? data.stderr || "" : data.error || "Command failed",
          exitCode: res.ok && data.success ? data.exitCode ?? 0 : 1,
        },
      ]);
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
      setTimeout(() => inputRef.current?.focus(), 10);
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

  const promptLabel = "$";

  return (
    <div
      className="rounded-lg border border-zinc-800 bg-black text-zinc-100 font-mono text-xs overflow-hidden"
      onClick={() => inputRef.current?.focus()}
    >
      {/* Terminal Body */}
      <div
        ref={outputRef}
        className="h-[440px] overflow-y-auto p-3.5 space-y-1.5 cursor-text"
      >
        <div className="text-zinc-500">
          sh ({resourceType}) - ketik perintah atau &apos;clear&apos;
        </div>

        {history.map((entry) => (
          <div key={entry.id} className="space-y-1">
            <div className="flex items-start gap-2">
              <span className="text-emerald-400 shrink-0">{promptLabel}</span>
              <span className="text-zinc-100 break-all">{entry.command}</span>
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
              <div className="text-[11px] text-rose-400/80">
                [exit {entry.exitCode}]
              </div>
            )}
          </div>
        ))}

        {/* Inline Active Prompt */}
        <div className="flex items-center gap-2 pt-0.5">
          <span className="text-emerald-400 shrink-0">{promptLabel}</span>
          <input
            ref={inputRef}
            type="text"
            value={command}
            onChange={(e) => setCommand(e.target.value)}
            onKeyDown={handleKeyDown}
            disabled={running}
            autoFocus
            spellCheck={false}
            autoComplete="off"
            className="flex-1 bg-transparent text-zinc-100 font-mono text-xs focus:outline-none caret-emerald-400"
            placeholder={running ? "running..." : ""}
          />
        </div>
      </div>
    </div>
  );
}
