"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  BookOpen,
  Terminal,
  Server,
  Database,
  Globe,
  GitBranch,
  Activity,
  Bot,
  ShieldCheck,
  Search,
  Copy,
  Check,
  ArrowRight,
  Layers,
  Cpu,
  TerminalSquare,
  Users,
} from "lucide-react";
import { ColyinLogo } from "@/components/ColyinLogo";
import { ThemeToggle } from "@/components/ThemeToggle";
import { Badge } from "@/components/ui/badge";

interface DocSection {
  id: string;
  group: string;
  title: string;
  icon: any;
  summary: string;
}

const DOC_SECTIONS: DocSection[] = [
  {
    id: "introduction",
    group: "Getting Started",
    title: "Introduction",
    icon: BookOpen,
    summary: "Mengenal Colyin Self-Hosted PaaS, arsitektur, dan kemampuan utama.",
  },
  {
    id: "installation",
    group: "Getting Started",
    title: "Installation & Setup",
    icon: Terminal,
    summary: "Instalasi cepat di VPS Ubuntu/Debian menggunakan install.sh atau Docker.",
  },
  {
    id: "apps-deploy",
    group: "Core Features",
    title: "Applications & Buildpacks",
    icon: GitBranch,
    summary: "Deploy aplikasi dari GitHub dengan Nixpacks/Dockerfile & auto-webhook.",
  },
  {
    id: "replicas",
    group: "Core Features",
    title: "Replicas & Failover",
    icon: Layers,
    summary: "Replikasi aplikasi dan switch traffic antar server saat terjadi error.",
  },
  {
    id: "cli-terminal",
    group: "Core Features",
    title: "Container CLI Terminal",
    icon: TerminalSquare,
    summary: "Akses shell /bin/sh langsung di dalam container aplikasi dan add-ons.",
  },
  {
    id: "addons",
    group: "Core Features",
    title: "Databases & Add-ons",
    icon: Database,
    summary: "Provisioning PostgreSQL, MySQL, Redis, RabbitMQ, dan MinIO.",
  },
  {
    id: "domains-ssl",
    group: "Networking",
    title: "Domains, SSL & Wildcard",
    icon: Globe,
    summary: "Konfigurasi sslip.io, custom domain, wildcard domain, dan SSL otomatis.",
  },
  {
    id: "security",
    group: "Security & Ops",
    title: "Security Hardening",
    icon: ShieldCheck,
    summary: "HTTP security headers, rate limiting login, dan custom container hardening.",
  },
  {
    id: "multi-tenant",
    group: "Security & Ops",
    title: "Multi-Tenant & Self-Register",
    icon: Users,
    summary: "Isolasi kepemilikan project per user, kuota plan, dan registrasi publik.",
  },
  {
    id: "monitoring",
    group: "Security & Ops",
    title: "Overview & Server Specs",
    icon: Activity,
    summary: "Telemetry CPU/RAM/Disk, Server Task List, dan Server Specs di Settings.",
  },
  {
    id: "mcp-api",
    group: "Integrations",
    title: "AI & MCP Integration",
    icon: Bot,
    summary: "Integrasi Model Context Protocol (MCP) untuk AI agent & otomasi.",
  },
];

function CodeBlock({ code, label }: { code: string; label?: string }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="rounded-xl border border-border bg-muted/40 overflow-hidden my-3">
      {label && (
        <div className="flex items-center justify-between px-3.5 py-2 border-b border-border bg-muted/60 text-[11px] font-mono text-muted-foreground">
          <span>{label}</span>
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1 hover:text-foreground transition cursor-pointer"
          >
            {copied ? <Check className="w-3 h-3 text-emerald-500" /> : <Copy className="w-3 h-3" />}
            <span>{copied ? "Copied" : "Copy"}</span>
          </button>
        </div>
      )}
      <pre className="p-3.5 text-xs font-mono text-foreground overflow-x-auto leading-relaxed">
        <code>{code}</code>
      </pre>
    </div>
  );
}

export function DocsLayout() {
  const [search, setSearch] = useState("");
  const [activeId, setActiveId] = useState("introduction");

  const filtered = DOC_SECTIONS.filter(
    (s) =>
      s.title.toLowerCase().includes(search.toLowerCase()) ||
      s.summary.toLowerCase().includes(search.toLowerCase()) ||
      s.group.toLowerCase().includes(search.toLowerCase())
  );

  const groups = Array.from(new Set(filtered.map((s) => s.group)));

  const scrollTo = (id: string) => {
    setActiveId(id);
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* Standalone Docs Header */}
      <header className="sticky top-0 z-40 h-14 border-b border-border bg-background/95 backdrop-blur">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-full flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2.5">
            <ColyinLogo size={28} showText={true} />
            <Badge variant="secondary" className="font-mono text-[10px]">
              Docs
            </Badge>
          </Link>
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="text-xs font-medium text-muted-foreground hover:text-foreground transition-colors"
            >
              Dashboard
            </Link>
            <ThemeToggle />
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6">
      <div className="flex flex-col lg:flex-row gap-8 items-start">
        {/* Left Sidebar (Mintlify-style) */}
        <aside className="w-full lg:w-64 shrink-0 lg:sticky lg:top-20 space-y-4">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search docs..."
              className="w-full pl-8 pr-3 py-1.5 rounded-lg bg-background border border-input text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-ring"
            />
          </div>

          <nav className="space-y-5">
            {groups.map((group) => (
              <div key={group} className="space-y-1">
                <div className="px-2.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                  {group}
                </div>
                {filtered
                  .filter((s) => s.group === group)
                  .map((sec) => {
                    const Icon = sec.icon;
                    const isActive = activeId === sec.id;
                    return (
                      <button
                        key={sec.id}
                        type="button"
                        onClick={() => scrollTo(sec.id)}
                        className={`w-full flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg text-xs transition text-left cursor-pointer ${
                          isActive
                            ? "bg-secondary text-foreground font-semibold"
                            : "text-muted-foreground hover:text-foreground hover:bg-secondary/50"
                        }`}
                      >
                        <Icon className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate">{sec.title}</span>
                      </button>
                    );
                  })}
              </div>
            ))}
          </nav>
        </aside>

        {/* Main Content */}
        <main className="flex-1 min-w-0 space-y-12 pb-16">
          {/* Introduction */}
          <section id="introduction" className="scroll-mt-24 space-y-4">
            <div className="flex items-center gap-2">
              <Badge variant="outline" className="font-mono text-[11px]">
                Getting Started
              </Badge>
              <Badge variant="secondary" className="font-mono text-[11px]">
                Colyin PaaS
              </Badge>
            </div>
            <h1 className="text-3xl font-bold tracking-tight text-foreground">
              Introduction to Colyin
            </h1>
            <p className="text-sm text-muted-foreground leading-relaxed">
              Colyin adalah platform PaaS (*Platform-as-a-Service*) self-hosted yang ringan untuk
              men-deploy aplikasi web, database add-ons, custom domain + SSL otomatis, serta
              monitoring server secara real-time di VPS Anda sendiri.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
              <div className="p-4 rounded-xl border border-border bg-card space-y-1.5">
                <Server className="w-4 h-4 text-primary" />
                <div className="text-xs font-semibold text-foreground">Zero-Config Deploy</div>
                <p className="text-xs text-muted-foreground">
                  Deteksi otomatis Node.js, Python, Go, Rust, atau Dockerfile.
                </p>
              </div>
              <div className="p-4 rounded-xl border border-border bg-card space-y-1.5">
                <ShieldCheck className="w-4 h-4 text-primary" />
                <div className="text-xs font-semibold text-foreground">Hardened by Default</div>
                <p className="text-xs text-muted-foreground">
                  Container isolation (`CapDrop: ALL`, `no-new-privileges`, `PidsLimit`).
                </p>
              </div>
              <div className="p-4 rounded-xl border border-border bg-card space-y-1.5">
                <Cpu className="w-4 h-4 text-primary" />
                <div className="text-xs font-semibold text-foreground">Live Telemetry</div>
                <p className="text-xs text-muted-foreground">
                  Pantau CPU, RAM, Disk, dan kelola proses/container langsung dari panel.
                </p>
              </div>
            </div>
          </section>

          {/* Installation */}
          <section id="installation" className="scroll-mt-24 space-y-3 border-t border-border pt-8">
            <h2 className="text-xl font-bold text-foreground">Installation & Setup</h2>
            <p className="text-sm text-muted-foreground">
              Jalankan script instalasi otomatis pada server Ubuntu/Debian yang memiliki akses root:
            </p>
            <CodeBlock
              label="bash — install.sh"
              code={`curl -fsSL https://raw.githubusercontent.com/herdiyana27/coolify-serverless/main/install.sh | sudo bash`}
            />
            <p className="text-xs text-muted-foreground">
              Setelah instalasi selesai, buka dashboard pada port <code className="font-mono">3050</code>{" "}
              untuk melakukan initial setup akun admin dan konfigurasi wildcard domain.
            </p>
          </section>

          {/* Applications & Buildpacks */}
          <section id="apps-deploy" className="scroll-mt-24 space-y-3 border-t border-border pt-8">
            <h2 className="text-xl font-bold text-foreground">Applications & Buildpacks</h2>
            <p className="text-sm text-muted-foreground leading-relaxed">
              Setiap aplikasi dapat dihubungkan ke repository GitHub dengan auto-deploy melalui
              GitHub Webhook (<code className="font-mono">/api/webhooks/github</code>). Anda dapat
              mengatur Environment Variables terenkripsi (AES-256-GCM), port internal, serta batas
              CPU & RAM per aplikasi.
            </p>
          </section>

          {/* Replicas & Failover */}
          <section id="replicas" className="scroll-mt-24 space-y-3 border-t border-border pt-8">
            <h2 className="text-xl font-bold text-foreground">Replicas & Server Failover</h2>
            <p className="text-sm text-muted-foreground leading-relaxed">
              Pada halaman detail aplikasi (<code className="font-mono">/apps/[id]</code>) → tab{" "}
              <strong>Replicas & Failover</strong>, Anda dapat mengkloning aplikasi beserta seluruh
              environment variables menjadi replika baru. Jika salah satu server mengalami error,
              gunakan tombol <strong>Switch Server</strong> untuk mengalihkan domain/traffic ke
              replika yang sehat.
            </p>
          </section>

          {/* Container CLI Terminal */}
          <section id="cli-terminal" className="scroll-mt-24 space-y-3 border-t border-border pt-8">
            <h2 className="text-xl font-bold text-foreground">Container CLI Terminal</h2>
            <p className="text-sm text-muted-foreground leading-relaxed">
              Setiap aplikasi (<code className="font-mono">/apps/[id]</code>) dan add-on (
              <code className="font-mono">/addons/[id]</code>) memiliki tab <strong>Terminal</strong>{" "}
              untuk menjalankan perintah shell (<code className="font-mono">/bin/sh</code>) langsung
              di dalam container yang sedang berjalan, lengkap dengan riwayat perintah dan{" "}
              <code className="font-mono">clear</code>.
            </p>
          </section>

          {/* Databases & Add-ons */}
          <section id="addons" className="scroll-mt-24 space-y-3 border-t border-border pt-8">
            <h2 className="text-xl font-bold text-foreground">Databases & Add-ons</h2>
            <p className="text-sm text-muted-foreground leading-relaxed">
              Colyin mendukung provisioning satu klik untuk <strong>PostgreSQL</strong>,{" "}
              <strong>MySQL</strong>, <strong>Redis</strong>, <strong>RabbitMQ</strong>, dan{" "}
              <strong>MinIO</strong> lengkap dengan Web SQL Studio, Redis Explorer, dan backup.
            </p>
          </section>

          {/* Domains & SSL */}
          <section id="domains-ssl" className="scroll-mt-24 space-y-3 border-t border-border pt-8">
            <h2 className="text-xl font-bold text-foreground">Domains, SSL & Wildcard</h2>
            <p className="text-sm text-muted-foreground leading-relaxed">
              Secara default, aplikasi menggunakan domain <code className="font-mono">sslip.io</code>{" "}
              berdasarkan IP server. Anda dapat mengatur Custom Wildcard Domain di{" "}
              <Link href="/settings" className="text-primary underline">
                Settings → Domain & SSL
              </Link>{" "}
              atau menambahkan custom domain per aplikasi.
            </p>
          </section>

          {/* Security Hardening */}
          <section id="security" className="scroll-mt-24 space-y-3 border-t border-border pt-8">
            <h2 className="text-xl font-bold text-foreground">Security Hardening</h2>
            <ul className="list-disc pl-5 text-sm text-muted-foreground space-y-1.5">
              <li>
                <strong>HTTP Security Headers:</strong> `X-Frame-Options`, `X-Content-Type-Options`,
                `Referrer-Policy`, `Permissions-Policy`, dan `HSTS` aktif di seluruh route.
              </li>
              <li>
                <strong>Login Rate Limiting:</strong> Maksimal 10 percobaan login per IP per 15 menit.
              </li>
              <li>
                <strong>Custom Container Hardening:</strong> Setiap aplikasi dan add-on dapat
                mengatur `no-new-privileges`, `CapDrop: ALL`, `Read-Only Rootfs`, dan `PIDs Limit`
                secara independen.
              </li>
            </ul>
          </section>

          {/* Multi-Tenant & Self-Register */}
          <section id="multi-tenant" className="scroll-mt-24 space-y-3 border-t border-border pt-8">
            <h2 className="text-xl font-bold text-foreground">Multi-Tenant & Self-Registration</h2>
            <p className="text-sm text-muted-foreground leading-relaxed">
              Colyin mendukung mode SaaS multi-tenant dengan kepemilikan project per user (
              <code className="font-mono">ownerId</code>), kuota paket (<code className="font-mono">plan</code>{" "}
              & <code className="font-mono">maxProjects</code>), serta endpoint registrasi publik{" "}
              <code className="font-mono">POST /api/auth/register</code> yang dilindungi rate limiting.
            </p>
          </section>

          {/* Overview & Server Specs */}
          <section id="monitoring" className="scroll-mt-24 space-y-3 border-t border-border pt-8">
            <h2 className="text-xl font-bold text-foreground">Overview & Server Specs</h2>
            <p className="text-sm text-muted-foreground leading-relaxed">
              Halaman <Link href="/overview" className="text-primary underline">/overview</Link>{" "}
              menampilkan penggunaan CPU, Memory, Storage, serta Server Task List untuk me-restart,
              stop, atau kill container & proses native. Spesifikasi hardware & OS server dapat
              dilihat di <Link href="/settings" className="text-primary underline">Settings → Server Specs</Link>.
            </p>
          </section>

          {/* AI & MCP */}
          <section id="mcp-api" className="scroll-mt-24 space-y-3 border-t border-border pt-8">
            <h2 className="text-xl font-bold text-foreground">AI & MCP Integration</h2>
            <p className="text-sm text-muted-foreground leading-relaxed">
              Colyin menyediakan endpoint MCP (<code className="font-mono">/api/mcp</code>) untuk
              menghubungkan AI assistant (Antigravity, Cursor, Claude Desktop) dengan manajemen
              project, logs, dan deployment. Buat satu atau lebih <strong>MCP API Keys</strong> di{" "}
              <Link href="/settings" className="text-primary underline">
                Settings → AI & MCP Integration
              </Link>{" "}
              (atau set <code className="font-mono">MCP_TOKEN</code> di <code className="font-mono">.env</code>).
            </p>
            <CodeBlock
              label="mcp_config.json / .cursor/mcp.json"
              code={`{
  "mcpServers": {
    "colyin": {
      "url": "https://domain-anda.com/api/mcp",
      "headers": {
        "Authorization": "Bearer colyin_mcp_xxxxxxxxxxxxxxxx"
      }
    }
  }
}`}
            />
            <div className="pt-2">
              <Link
                href="/"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:underline"
              >
                <span>Kembali ke Dashboard</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </section>
        </main>

        {/* Right TOC ("On this page") */}
        <aside className="hidden xl:block w-52 shrink-0 sticky top-20 space-y-2 border-l border-border pl-4">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
            On this page
          </div>
          <ul className="space-y-1.5">
            {DOC_SECTIONS.map((sec) => (
              <li key={sec.id}>
                <button
                  type="button"
                  onClick={() => scrollTo(sec.id)}
                  className={`text-xs text-left transition cursor-pointer ${
                    activeId === sec.id
                      ? "text-foreground font-semibold"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {sec.title}
                </button>
              </li>
            ))}
          </ul>
        </aside>
      </div>
      </div>
    </div>
  );
}
