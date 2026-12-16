import { db } from "@/lib/db";
import { decryptSecret } from "./crypto";

function parseGitHubOwnerRepo(repoUrl: string): { owner: string; repo: string } | null {
  const cleaned = repoUrl.trim().replace(/\/+$/, "").replace(/\.git$/i, "");
  const match = cleaned.match(/github\.com[:/]([^/]+)\/([^/]+)$/i);
  if (!match) return null;
  return { owner: match[1], repo: match[2] };
}

function resolvePublicWebhookUrl(reqOrigin?: string): string | null {
  const paasDomain = process.env.PAAS_DOMAIN?.trim();
  if (paasDomain && paasDomain !== "localhost" && paasDomain !== "127.0.0.1") {
    const proto = process.env.PUBLIC_HTTPS === "true" ? "https" : "http";
    return `${proto}://${paasDomain}/api/webhooks/github`;
  }

  const publicIp = process.env.PUBLIC_IP?.trim();
  if (publicIp && publicIp !== "127.0.0.1" && publicIp !== "localhost") {
    const port = process.env.PUBLIC_PORT || process.env.PORT || "3050";
    return `http://${publicIp}:${port}/api/webhooks/github`;
  }

  if (reqOrigin && !reqOrigin.includes("localhost") && !reqOrigin.includes("127.0.0.1")) {
    return `${reqOrigin.replace(/\/$/, "")}/api/webhooks/github`;
  }

  return null;
}

/**
 * Automatically registers a GitHub push webhook for the given repository
 * if a GitHub account is connected and a public Colyin URL is available.
 */
export async function ensureGitHubWebhook(
  repositoryUrl: string,
  reqOrigin?: string
): Promise<{ created: boolean; reason: string; webhookUrl?: string }> {
  try {
    const parsed = parseGitHubOwnerRepo(repositoryUrl);
    if (!parsed) {
      return { created: false, reason: "Not a GitHub repository URL" };
    }

    const webhookUrl = resolvePublicWebhookUrl(reqOrigin);
    if (!webhookUrl) {
      return {
        created: false,
        reason: "No public Colyin URL configured (PAAS_DOMAIN or PUBLIC_IP)",
      };
    }

    const account = await db.githubAccount.findFirst({
      orderBy: { createdAt: "desc" },
    });

    if (!account) {
      return { created: false, reason: "No connected GitHub account" };
    }

    const token = decryptSecret(account.encryptedToken, account.iv, account.authTag);
    const { owner, repo } = parsed;
    const apiUrl = `https://api.github.com/repos/${owner}/${repo}/hooks`;
    const headers = {
      Authorization: `Bearer ${token}`,
      Accept: "application/vnd.github+json",
      "X-GitHub-Api-Version": "2022-11-28",
      "User-Agent": "Colyin-PaaS",
    };

    // 1. Check if webhook already exists
    const listRes = await fetch(apiUrl, { headers });
    if (listRes.ok) {
      const hooks = await listRes.json();
      if (Array.isArray(hooks)) {
        const alreadyExists = hooks.some(
          (h: any) => h?.config?.url === webhookUrl
        );
        if (alreadyExists) {
          return { created: false, reason: "Webhook already exists", webhookUrl };
        }
      }
    }

    // 2. Create webhook
    const createRes = await fetch(apiUrl, {
      method: "POST",
      headers: {
        ...headers,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        name: "web",
        active: true,
        events: ["push"],
        config: {
          url: webhookUrl,
          content_type: "json",
          secret: process.env.GITHUB_WEBHOOK_SECRET || "",
          insecure_ssl: "0",
        },
      }),
    });

    if (!createRes.ok) {
      const errText = await createRes.text();
      console.warn(`[GitHubWebhook] Failed to create webhook for ${owner}/${repo}:`, errText);
      return { created: false, reason: `GitHub API ${createRes.status}` };
    }

    console.log(`[GitHubWebhook] Auto-created push webhook for ${owner}/${repo} -> ${webhookUrl}`);
    return { created: true, reason: "Webhook created", webhookUrl };
  } catch (err: any) {
    console.warn("[GitHubWebhook] Error:", err?.message || err);
    return { created: false, reason: err?.message || "Unknown error" };
  }
}
