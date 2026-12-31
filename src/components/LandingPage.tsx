"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Rocket,
  Check,
  ShieldCheck,
  TerminalSquare,
  Database,
  Globe,
  Cpu,
  ArrowRight,
  Bot,
} from "lucide-react";
import { ColyinLogo } from "@/components/ColyinLogo";
import { ThemeToggle } from "@/components/ThemeToggle";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

const PRICING_TIERS = [
  {
    key: "FREE",
    name: "Starter",
    price: "Rp 0",
    period: "/bulan",
    desc: "Untuk eksperimen, portofolio, atau side-project ringan.",
    limits: "256 MB RAM • 0.25 vCPU",
    features: [
      "1 Project & 1 Web App",
      "Auto-deploy GitHub Webhook",
      "Subdomain sslip.io + HTTPS",
      "HTTP Security Headers",
    ],
    cta: "Mulai Gratis",
    popular: false,
  },
  {
    key: "DEVELOPER",
    name: "Developer",
    price: "Rp 49.000",
    period: "/bulan",
    desc: "Ideal untuk aplikasi produksi skala kecil & API backend.",
    limits: "512 MB RAM • 0.5 vCPU",
    features: [
      "3 Projects & 3 Web Apps",
      "1 Managed Database (PostgreSQL/Redis)",
      "Custom Domain + Auto SSL (Certbot)",
      "Container CLI Terminal (/bin/sh)",
      "Custom Container Security Hardening",
    ],
    cta: "Pilih Developer",
    popular: true,
  },
  {
    key: "PRO",
    name: "Pro",
    price: "Rp 129.000",
    period: "/bulan",
    desc: "Untuk tim & aplikasi bisnis yang butuh high-availability.",
    limits: "1 GB RAM • 1.0 vCPU",
    features: [
      "10 Projects & 10 Web Apps",
      "3 Managed Databases & Object Storage",
      "App Replicas & Server Failover",
      "MCP API Keys (AI Agent Integration)",
      "Priority Support & Daily Backup",
    ],
    cta: "Pilih Pro",
    popular: false,
  },
];

export function LandingPage() {
  const router = useRouter();
  const [loadingPlan, setLoadingPlan] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const handleCheckout = async (planKey: string) => {
    setLoadingPlan(planKey);
    setStatusMsg(null);
    try {
      const res = await fetch("/api/billing/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ plan: planKey }),
      });

      if (res.status === 401) {
        router.push("/login");
        return;
      }

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Checkout gagal");
      }

      if (data.mode === "midtrans" && data.redirectUrl) {
        window.location.href = data.redirectUrl;
        return;
      }

      if (data.mode === "instant") {
        router.push("/");
        return;
      }

      setStatusMsg(
        `Order ${data.orderId} (Rp ${data.amount?.toLocaleString("id-ID")}) siap. Set MIDTRANS_SERVER_KEY di .env untuk mengaktifkan pembayaran live.`
      );
    } catch (err: any) {
      setStatusMsg(err.message || "Terjadi kesalahan saat memproses checkout");
    } finally {
      setLoadingPlan(null);
    }
  };

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      {/* Navbar */}
      <header className="sticky top-0 z-40 h-15 border-b border-border bg-background/95 backdrop-blur">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-full flex items-center justify-between">
          <Link href="/landing" className="flex items-center gap-2">
            <ColyinLogo size={28} showText={true} />
          </Link>
          <div className="flex items-center gap-3">
            <Link href="/docs" className="text-xs font-medium text-muted-foreground hover:text-foreground">
              Docs
            </Link>
            <ThemeToggle />
            <Link href="/login">
              <Button variant="outline" size="sm" className="h-8 text-xs">
                Sign In
              </Button>
            </Link>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 py-16 sm:py-24 text-center space-y-6">
        <Badge variant="secondary" className="font-mono text-xs px-3 py-1">
          Self-Hosted &amp; Cloud PaaS • Powered by AMD EPYC
        </Badge>
        <h1 className="text-4xl sm:text-5xl font-bold tracking-tight text-foreground max-w-3xl mx-auto leading-tight">
          Deploy Aplikasi &amp; Database dalam Hitungan Detik
        </h1>
        <p className="text-base text-muted-foreground max-w-2xl mx-auto">
          Alternatif Vercel &amp; Railway yang hemat biaya. Lengkap dengan auto-deploy GitHub,
          PostgreSQL/Redis instan, SSL otomatis, Container CLI, dan AI MCP Integration.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <a href="#pricing">
            <Button size="lg" className="gap-2">
              <Rocket className="w-4 h-4" />
              <span>Lihat Paket Harga</span>
            </Button>
          </a>
          <Link href="/login">
            <Button variant="outline" size="lg" className="gap-2">
              <span>Buka Dashboard</span>
              <ArrowRight className="w-4 h-4" />
            </Button>
          </Link>
        </div>
      </section>

      {/* Features */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 py-12 border-t border-border">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {[
            { icon: Cpu, title: "Auto Buildpacks", desc: "Deteksi otomatis Node.js, Python, Go, Rust, dan Dockerfile." },
            { icon: Database, title: "Managed Add-ons", desc: "PostgreSQL, MySQL, Redis, RabbitMQ, dan MinIO S3 sekali klik." },
            { icon: Globe, title: "Custom Domain & SSL", desc: "Routing Nginx + Certbot HTTPS otomatis tanpa konfigurasi manual." },
            { icon: ShieldCheck, title: "Hardened Security", desc: "Isolasi container, rate limiting login, dan HTTP security headers." },
            { icon: TerminalSquare, title: "Built-in CLI Terminal", desc: "Akses shell /bin/sh container langsung dari browser." },
            { icon: Bot, title: "AI & MCP Ready", desc: "Hubungkan Cursor, Antigravity, atau Claude ke server via MCP API Keys." },
          ].map((f) => {
            const Icon = f.icon;
            return (
              <div key={f.title} className="p-5 rounded-xl border border-border bg-card space-y-2">
                <Icon className="w-5 h-5 text-primary" />
                <h3 className="text-sm font-semibold text-foreground">{f.title}</h3>
                <p className="text-xs text-muted-foreground leading-relaxed">{f.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Pricing */}
      <section id="pricing" className="max-w-6xl mx-auto px-4 sm:px-6 py-16 border-t border-border space-y-8">
        <div className="text-center space-y-2">
          <h2 className="text-2xl sm:text-3xl font-bold text-foreground">Paket Harga Transparan</h2>
          <p className="text-sm text-muted-foreground">
            Disesuaikan untuk performa optimal pada node AMD EPYC (2 vCPU • 8 GB RAM • 100 GB NVMe).
          </p>
        </div>

        {statusMsg && (
          <div className="max-w-2xl mx-auto p-3.5 rounded-xl border border-primary/30 bg-primary/10 text-xs text-foreground text-center">
            {statusMsg}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {PRICING_TIERS.map((tier) => (
            <div
              key={tier.key}
              className={`p-6 rounded-2xl border flex flex-col justify-between space-y-6 ${
                tier.popular
                  ? "border-primary bg-card shadow-md ring-1 ring-primary/20"
                  : "border-border bg-card"
              }`}
            >
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-base font-bold text-foreground">{tier.name}</h3>
                  {tier.popular && <Badge className="text-[10px]">Paling Populer</Badge>}
                </div>
                <div>
                  <span className="text-3xl font-bold text-foreground">{tier.price}</span>
                  <span className="text-xs text-muted-foreground">{tier.period}</span>
                </div>
                <div className="text-[11px] font-mono text-primary bg-primary/10 px-2.5 py-1 rounded-md inline-block">
                  {tier.limits}
                </div>
                <p className="text-xs text-muted-foreground">{tier.desc}</p>
                <ul className="space-y-2 pt-2">
                  {tier.features.map((feat) => (
                    <li key={feat} className="flex items-start gap-2 text-xs text-foreground">
                      <Check className="w-3.5 h-3.5 text-emerald-500 shrink-0 mt-0.5" />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <Button
                variant={tier.popular ? "default" : "outline"}
                className="w-full"
                disabled={loadingPlan === tier.key}
                onClick={() => handleCheckout(tier.key)}
              >
                {loadingPlan === tier.key ? "Memproses..." : tier.cta}
              </Button>
            </div>
          ))}
        </div>
      </section>

      <footer className="mt-auto border-t border-border py-6 text-center text-xs text-muted-foreground">
        &copy; {new Date().getFullYear()} Colyin Cloud Platform. All rights reserved.
      </footer>
    </div>
  );
}
