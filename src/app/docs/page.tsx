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
} from "lucide-react";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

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
            Panduan Instalasi &amp; Fitur Colyin
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Dokumentasi lengkap arsitektur, konfigurasi environment, deployment, SSL otomatis, dan integrasi AI MCP.
          </p>
        </div>

        <Button asChild variant="outline" size="sm" className="gap-1.5 shrink-0">
          <Link href="/">
            <span>Kembali ke Projects</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </Button>
      </div>

      {/* 1. Instalasi & Docker Compose */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <Terminal className="w-4 h-4 text-primary" />
            <span>1. Instalasi di VPS (Docker Compose)</span>
          </CardTitle>
          <CardDescription>
            Jalankan Colyin Controller + Traefik v3 Reverse Proxy menggunakan Docker Compose.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4 text-xs">
          <pre className="p-4 rounded-xl bg-muted border border-border font-mono text-foreground overflow-x-auto leading-relaxed">
{`git clone https://github.com/Din-27/Colyin.Serverless.App.git colyin
cd colyin
cp .env.example .env
docker compose up -d --build --force-recreate`}
          </pre>

          <div className="space-y-2">
            <p className="font-semibold text-foreground">Konfigurasi `.env` Utama:</p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 font-mono text-[11px]">
              <div className="p-3 rounded-lg border border-border bg-background/60">
                <span className="font-bold text-foreground">ENCRYPTION_MASTER_KEY</span>
                <p className="text-muted-foreground font-sans mt-0.5">
                  64 karakter hex (`openssl rand -hex 32`) untuk enkripsi AES-256-GCM token GitHub &amp; env aplikasi.
                </p>
              </div>
              <div className="p-3 rounded-lg border border-border bg-background/60">
                <span className="font-bold text-foreground">PUBLIC_IP &amp; WILDCARD_DOMAIN</span>
                <p className="text-muted-foreground font-sans mt-0.5">
                  IP publik VPS dan domain wildcard (misal `72.60.77.31.sslip.io`) untuk auto-domain aplikasi.
                </p>
              </div>
              <div className="p-3 rounded-lg border border-border bg-background/60">
                <span className="font-bold text-foreground">PORT / PUBLIC_PORT</span>
                <p className="text-muted-foreground font-sans mt-0.5">
                  Port dashboard Colyin di host (default `3050`), sekaligus dipakai untuk URL GitHub Webhook.
                </p>
              </div>
              <div className="p-3 rounded-lg border border-border bg-background/60">
                <span className="font-bold text-foreground">AUTO_CERTBOT &amp; ACME_EMAIL</span>
                <p className="text-muted-foreground font-sans mt-0.5">
                  Aktifkan `AUTO_CERTBOT=true` jika memakai Nginx host untuk auto-create `sites-available` &amp; SSL Let&apos;s Encrypt.
                </p>
              </div>
            </div>
          </div>

          <p className="text-muted-foreground">
            Kredensial admin awal otomatis tersimpan di <code className="font-mono text-foreground bg-muted px-1.5 py-0.5 rounded">colyin-credentials.txt</code>.
          </p>
        </CardContent>
      </Card>

      {/* 2. Fitur Utama */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-2">
              <Workflow className="w-4 h-4 text-primary" />
              <span>Projects &amp; Topology Canvas</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground space-y-1.5">
            <p>
              Halaman <code className="font-mono text-foreground">/projects/[id]</code> mendukung mode <strong>Canvas</strong> (drag-and-drop node), <strong>Grid</strong>, dan <strong>List</strong>.
            </p>
            <p>
              Garis koneksi antara Aplikasi dan Addon dideteksi otomatis melalui <strong>Env Variables</strong> (putus-putus) dan <strong>TCP aktif</strong> via <code className="font-mono text-foreground">/proc/net/tcp</code> (hijau beranimasi).
            </p>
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
            <p>
              Saat membuat aplikasi baru atau klik <strong>Redeploy</strong>, Colyin otomatis mendaftarkan webhook <code className="font-mono text-foreground">push</code> ke GitHub (<code className="font-mono text-foreground">/api/webhooks/github</code>).
            </p>
            <p>
              Mendukung repository public/private (via PAT) termasuk nama repository yang mengandung titik (<code className="font-mono text-foreground">.</code>).
            </p>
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
            <p>
              Kontrol container ringkas (<code className="font-mono text-foreground">Actions ▾</code> + <code className="font-mono text-foreground">Redeploy</code>) serta live streaming <strong>Docker Logs</strong> (SSE dengan <code className="font-mono text-foreground">X-Accel-Buffering: no</code>).
            </p>
            <p>
              Tab <strong>Environment</strong> mendukung <strong>Import .env</strong> massal (paste atau upload file, mendukung simbol <code className="font-mono text-foreground">/</code>, <code className="font-mono text-foreground">&quot;</code>, <code className="font-mono text-foreground">&apos;</code>).
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-2">
              <Database className="w-4 h-4 text-emerald-500" />
              <span>Managed Addons &amp; Dev Mock</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground space-y-1.5">
            <p>
              Provisioning instan untuk <strong>PostgreSQL</strong>, <strong>Redis</strong>, <strong>RabbitMQ</strong>, dan <strong>MinIO (S3)</strong> lengkap dengan persistent volume.
            </p>
            <p>
              Pada mode <code className="font-mono text-foreground">NODE_ENV=development</code>, addon, topologi, dan task list otomatis di-mock jika Docker daemon lokal sedang mati.
            </p>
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
            <p>
              Otomatis membuat domain wildcard <code className="font-mono text-foreground">*.sslip.io</code> serta konfigurasi Nginx <code className="font-mono text-foreground">sites-available</code> + sertifikat Certbot saat deploy.
            </p>
            <p>
              Saat aplikasi dihapus, config Nginx dan sertifikat SSL terkait ikut dibersihkan otomatis.
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-2">
              <Activity className="w-4 h-4 text-primary" />
              <span>Server Task List &amp; MCP AI</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground space-y-1.5">
            <p>
              Halaman <code className="font-mono text-foreground">/overview</code> menampilkan metrik server serta <strong>Server Task List</strong> untuk memantau, restart, stop, atau kill container &amp; proses native.
            </p>
            <p>
              Endpoint <code className="font-mono text-foreground">/api/mcp</code> menyediakan antarmuka <strong>Model Context Protocol (MCP)</strong> untuk AI Agent.
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Footer Note */}
      <div className="flex items-center justify-between p-4 rounded-xl border border-border bg-card text-xs text-muted-foreground">
        <span className="flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-emerald-500 shrink-0" />
          <span>Semua secret &amp; token dienkripsi menggunakan AES-256-GCM.</span>
        </span>
        <span className="flex items-center gap-1.5 font-mono">
          <Bot className="w-3.5 h-3.5 text-primary" />
          <span>/api/mcp</span>
        </span>
      </div>
    </div>
  );
}
