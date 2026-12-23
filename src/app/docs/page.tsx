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
  Workflow,
  ArrowRight,
  Wrench,
  Cpu,
} from "lucide-react";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export const dynamic = "force-static";

export default function DocsPage() {
  return (
    <div className="max-w-5xl mx-auto space-y-8 animate-fade-in pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-border/80">
        <div>
          <div className="flex items-center gap-2 mb-2">
            <Badge variant="outline" className="font-mono text-[11px] gap-1.5">
              <BookOpen className="w-3 h-3 text-primary" />
              <span>Documentation</span>
            </Badge>
            <Badge variant="secondary" className="font-mono text-[11px]">
              Colyin Self-Hosted PaaS
            </Badge>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            Dokumentasi Lengkap Colyin
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Panduan instalasi, konfigurasi environment, arsitektur engine, daftar API, dan troubleshooting.
          </p>
        </div>

        <Link
          href="/"
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-border bg-card hover:bg-accent text-foreground text-xs font-medium transition shrink-0"
        >
          <span>Kembali ke Projects</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>

      {/* 1. Instalasi */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <Terminal className="w-4 h-4 text-primary" />
            <span>1. Instalasi Otomatis (`install.sh`) &amp; Docker Compose</span>
          </CardTitle>
          <CardDescription>
            Gunakan <code className="font-mono">install.sh</code> untuk Ubuntu 24.04 LTS (otomatis install Docker CE, cek port kosong mulai <code className="font-mono">3050</code>, buka UFW, dan build container), atau jalankan manual via Docker Compose.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4 text-xs">
          <pre className="p-4 rounded-xl bg-muted border border-border font-mono text-foreground overflow-x-auto leading-relaxed">
{`# Opsi A: Automated Installer (Ubuntu 24.04 LTS, jalankan sebagai root/sudo)
git clone https://github.com/Din-27/Colyin.Serverless.App.git colyin
cd colyin
sudo bash install.sh

# Opsi B: Manual Docker Compose
cp .env.example .env
docker compose up -d --build --force-recreate
docker pull alpine:latest`}
          </pre>
          <p className="text-muted-foreground">
            Container dibangun menggunakan multi-stage <code className="font-mono text-foreground">Dockerfile</code> (<code className="font-mono text-foreground">node:20-alpine</code> + <code className="font-mono text-foreground">docker-cli</code> + <code className="font-mono text-foreground">pnpm</code>) pada network <code className="font-mono text-foreground">minipaas-global</code>. Kredensial admin awal tersimpan di <code className="font-mono text-foreground bg-muted px-1.5 py-0.5 rounded">colyin-credentials.txt</code>.
          </p>
        </CardContent>
      </Card>

      {/* 2. Environment Variables */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-primary" />
            <span>2. Referensi Environment Variables (.env)</span>
          </CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-2.5 font-mono text-[11px]">
          {[
            ["DATABASE_URL", "Lokasi SQLite DB (default: file:/app/data/prod.db)."],
            ["ENCRYPTION_MASTER_KEY", "Wajib 64 karakter hex (openssl rand -hex 32) untuk AES-256-GCM."],
            ["AUTH_SECRET", "Secret signing session JWT login dashboard."],
            ["GITHUB_WEBHOOK_SECRET", "Secret HMAC SHA-256 untuk verifikasi webhook /api/webhooks/github."],
            ["PUBLIC_IP & WILDCARD_DOMAIN", "IP publik VPS & domain wildcard (misal 72.60.77.31.sslip.io)."],
            ["PAAS_DOMAIN", "Domain utama dashboard Colyin (jika tidak pakai IP:PORT)."],
            ["PORT / PUBLIC_PORT", "Port eksternal dashboard di host (default: 3050)."],
            ["HTTP_PORT & HTTPS_PORT", "Port Traefik (80/443, atau 8080/8443 jika host memakai Nginx)."],
            ["ENABLE_HTTPS & PUBLIC_HTTPS", "Set true untuk mengaktifkan URL HTTPS pada domain aplikasi."],
            ["AUTO_CERTBOT & ACME_EMAIL", "Set true + email valid untuk auto-create Nginx sites-available & SSL."],
            ["SMTP_HOST / PORT / USER / PASS", "Opsional untuk notifikasi alert email deployment/system."],
            ["NODE_ENV", "development mengaktifkan mock fallback saat Docker lokal mati."],
          ].map(([key, desc]) => (
            <div key={key} className="p-3 rounded-lg border border-border bg-background/60">
              <span className="font-bold text-foreground">{key}</span>
              <p className="text-muted-foreground font-sans mt-0.5">{desc}</p>
            </div>
          ))}
        </CardContent>
      </Card>

      {/* 3. Fitur Utama */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-2">
              <Workflow className="w-4 h-4 text-primary" />
              <span>Projects &amp; Topology Canvas</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground space-y-1.5">
            <p>Halaman <code className="font-mono text-foreground">/projects/[id]</code> memiliki 3 mode: <strong>Canvas</strong> (drag-and-drop), <strong>Grid</strong>, dan <strong>List</strong>.</p>
            <p>Garis koneksi Aplikasi ↔ Addon dideteksi otomatis lewat <strong>Env Variables</strong> (putus-putus) dan <strong>TCP aktif</strong> via <code className="font-mono text-foreground">/proc/net/tcp</code> (hijau beranimasi).</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-2">
              <Cpu className="w-4 h-4 text-primary" />
              <span>Buildpacks &amp; Native Runner</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground space-y-1.5">
            <p>Auto-detect stack untuk <strong>Node.js / Next.js</strong>, <strong>Python</strong>, <strong>Go</strong>, <strong>Rust</strong>, <strong>Static HTML/SPA</strong>, serta custom <code className="font-mono text-foreground">Dockerfile</code>.</p>
            <p>Jika Docker offline, bare-metal native runner otomatis melayani static site lewat in-process HTTP server.</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-2">
              <GitBranch className="w-4 h-4 text-primary" />
              <span>GitHub CI/CD &amp; Auto-Webhook</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground space-y-1.5">
            <p>Otomatis mendaftarkan webhook <code className="font-mono text-foreground">push</code> ke GitHub saat create app maupun <strong>Redeploy</strong>, termasuk repo bertitik (<code className="font-mono text-foreground">.</code>).</p>
            <p>Tab <code className="font-mono text-foreground">overview</code> &amp; <code className="font-mono text-foreground">deployments</code> auto-refresh setiap 6 detik.</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-2">
              <Server className="w-4 h-4 text-primary" />
              <span>App Console, Logs &amp; Bulk .env</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground space-y-1.5">
            <p>Toolbar ringkas (<code className="font-mono text-foreground">Actions ▾</code> + <code className="font-mono text-foreground">Redeploy</code>), live SSE <strong>Docker Logs</strong> (<code className="font-mono text-foreground">X-Accel-Buffering: no</code>), serta <strong>Import .env</strong> massal (paste/upload file).</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-2">
              <Database className="w-4 h-4 text-emerald-500" />
              <span>Managed Database Addons</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground space-y-1.5">
            <p>Mendukung <strong>PostgreSQL</strong> (:5432), <strong>Redis</strong> (:6379), <strong>RabbitMQ</strong> (:5672/:15672), dan <strong>MinIO</strong> (:9000/:9001) lengkap dengan persistent volume &amp; backup.</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-2">
              <Globe className="w-4 h-4 text-primary" />
              <span>Auto Domain, Nginx &amp; SSL</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground space-y-1.5">
            <p>Auto-create Nginx <code className="font-mono text-foreground">sites-available</code> + sertifikat Let&apos;s Encrypt via Certbot saat deploy, dan otomatis menghapusnya saat aplikasi dihapus.</p>
          </CardContent>
        </Card>
      </div>

      {/* 4. Halaman, Engine & API */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <Bot className="w-4 h-4 text-primary" />
            <span>4. Halaman, Modul Engine (`src/lib/engine/`) &amp; API</span>
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4 text-xs">
          <div>
            <p className="font-semibold text-foreground mb-1.5">Halaman Aplikasi:</p>
            <div className="flex flex-wrap gap-1.5 font-mono text-[11px]">
              {["/", "/projects/[id]", "/projects/[id]/new", "/apps/[id]", "/addons/[id]", "/overview", "/settings", "/docs", "/login", "/setup"].map((r) => (
                <span key={r} className="px-2 py-0.5 rounded bg-muted border border-border text-foreground">{r}</span>
              ))}
            </div>
          </div>
          <div>
            <p className="font-semibold text-foreground mb-1.5">Modul Engine (`src/lib/engine/`):</p>
            <div className="flex flex-wrap gap-1.5 font-mono text-[11px] text-muted-foreground">
              {["addons.ts", "alerting.ts", "buildpacks.ts", "crypto.ts", "dbBackup.ts", "docker.ts", "dockerPrune.ts", "domains.ts", "git.ts", "githubWebhook.ts", "hostSsl.ts", "nativeProxy.ts", "nativeRunner.ts", "ports.ts", "telemetry.ts", "traefik.ts"].map((m) => (
                <span key={m} className="px-2 py-0.5 rounded bg-background border border-border">{m}</span>
              ))}
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2 font-mono text-[11px] text-muted-foreground pt-2 border-t border-border">
            <div><span className="text-foreground font-semibold">GET/POST /api/projects</span> — Kelola project &amp; network</div>
            <div><span className="text-foreground font-semibold">GET /api/projects/[id]/topology</span> — Graph koneksi Env + TCP</div>
            <div><span className="text-foreground font-semibold">POST /api/apps/[id]/deploy</span> — Trigger build &amp; auto-webhook</div>
            <div><span className="text-foreground font-semibold">GET /api/apps/[id]/logs</span> — Live SSE container logs</div>
            <div><span className="text-foreground font-semibold">GET/PUT/DELETE /api/apps/[id]/env</span> — Kelola secret env</div>
            <div><span className="text-foreground font-semibold">GET/POST /api/system/tasks</span> — Monitor &amp; kill task server</div>
            <div><span className="text-foreground font-semibold">POST /api/webhooks/github</span> — Receiver push event GitHub</div>
            <div><span className="text-foreground font-semibold">POST /api/mcp</span> — Model Context Protocol untuk AI Agent</div>
          </div>
        </CardContent>
      </Card>

      {/* 5. Troubleshooting */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <Wrench className="w-4 h-4 text-primary" />
            <span>5. Troubleshooting Umum</span>
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-xs text-muted-foreground">
          <p><strong className="text-foreground">ERR_CERT_AUTHORITY_INVALID:</strong> Pastikan <code className="font-mono">alpine:latest</code> sudah di-pull di VPS dan <code className="font-mono">AUTO_CERTBOT=true</code> + <code className="font-mono">ACME_EMAIL</code> terisi.</p>
          <p><strong className="text-foreground">Invalid key length / Unsupported state:</strong> Pastikan <code className="font-mono">ENCRYPTION_MASTER_KEY</code> tepat 64 karakter hex, lalu reconnect GitHub token di Settings.</p>
          <p><strong className="text-foreground">502 Bad Gateway:</strong> Pastikan <em>Internal Port</em> di Settings aplikasi sesuai dengan port yang didengarkan oleh server aplikasi Anda (misal <code className="font-mono">8080</code>).</p>
        </CardContent>
      </Card>
    </div>
  );
}
