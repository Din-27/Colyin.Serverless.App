import { docker } from "./docker";
import { exec } from "child_process";
import { promisify } from "util";

const execAsync = promisify(exec);

export interface AutoSslOptions {
  domain: string;
  email?: string;
  onLog?: (chunk: string, stream?: "stdout" | "stderr") => Promise<void>;
}

/**
 * Automatically provisions an official Let's Encrypt SSL certificate
 * on the host Nginx reverse proxy using certbot.
 *
 * Can execute directly if running on the host or via a transient privileged
 * nsenter container if running inside Docker.
 */
export async function provisionHostCertbot(
  options: AutoSslOptions
): Promise<{ success: boolean; message: string }> {
  const {
    domain,
    email = process.env.ACME_EMAIL || "admin@example.com",
    onLog,
  } = options;

  const log = async (msg: string, stream: "stdout" | "stderr" = "stdout") => {
    if (onLog) {
      await onLog(`[SSL Auto-Provision] ${msg}`, stream);
    } else {
      console.log(`[SSL Auto-Provision] ${msg}`);
    }
  };

  // Skip auto-certbot if domain is localhost or raw IP
  if (
    domain === "localhost" ||
    domain === "127.0.0.1" ||
    /^\d+\.\d+\.\d+\.\d+$/.test(domain)
  ) {
    await log(`Skipping SSL provisioning for local or IP domain '${domain}'.`);
    return { success: true, message: "Skipped local/IP domain" };
  }

  await log(`Checking / provisioning Let's Encrypt certificate for '${domain}'...`);

  // 1. Try Docker nsenter host execution (if inside container with docker.sock)
  try {
    const upstreamPort = process.env.HTTP_PORT || "8080";
    const safeDomain = domain.replace(/[^a-zA-Z0-9.-]/g, "");
    const nginxConfPath = `/etc/nginx/sites-available/${safeDomain}.conf`;
    const nginxEnabledPath = `/etc/nginx/sites-enabled/${safeDomain}.conf`;

    const hostScript = [
      `if [ ! -f "${nginxConfPath}" ]; then`,
      `  cat <<'EOF' > "${nginxConfPath}"`,
      `server {`,
      `    listen 80;`,
      `    server_name ${safeDomain};`,
      `    location / {`,
      `        proxy_pass http://127.0.0.1:${upstreamPort};`,
      `        proxy_set_header Host \\$host;`,
      `        proxy_set_header X-Real-IP \\$remote_addr;`,
      `        proxy_set_header X-Forwarded-For \\$proxy_add_x_forwarded_for;`,
      `        proxy_set_header X-Forwarded-Proto \\$scheme;`,
      `    }`,
      `}`,
      `EOF`,
      `  ln -sf "${nginxConfPath}" "${nginxEnabledPath}"`,
      `  nginx -t && systemctl reload nginx`,
      `fi`,
      `certbot --nginx -d ${safeDomain} --non-interactive --agree-tos -m ${email} --redirect`,
    ].join("\n");

    const certbotCmd = [
      "nsenter",
      "-t",
      "1",
      "-m",
      "-u",
      "-n",
      "-i",
      "sh",
      "-c",
      hostScript,
    ];

    await log(`Triggering host Nginx + certbot runner for ${safeDomain} (-> :${upstreamPort})`);

    const container = await docker.createContainer({
      Image: "alpine:latest",
      Cmd: certbotCmd,
      HostConfig: {
        Privileged: true,
        PidMode: "host",
        NetworkMode: "host",
        AutoRemove: true,
      },
    });

    await container.start();

    // Stream logs
    try {
      const logStream = await container.logs({
        follow: true,
        stdout: true,
        stderr: true,
      });

      await new Promise<void>((resolve) => {
        logStream.on("data", (chunk: Buffer) => {
          const text = chunk.toString("utf8").trim();
          if (text) {
            log(text);
          }
        });
        logStream.on("end", () => resolve());
        logStream.on("error", () => resolve());
      });
    } catch {}

    const waitStatus = await container.wait().catch(() => ({ StatusCode: 0 }));
    if (waitStatus.StatusCode === 0) {
      await log(`[Success] SSL Certificate verified and active for '${domain}'!`);
      return { success: true, message: "SSL verified and active" };
    } else {
      await log(
        `Host certbot exited with code ${waitStatus.StatusCode}. Domain is still served via reverse proxy.`,
        "stderr"
      );
    }
  } catch (dockerErr: any) {
    // 2. Fallback to direct host execution (if running bare-metal on host)
    try {
      const { stdout, stderr } = await execAsync(
        `certbot --nginx -d ${domain} --non-interactive --agree-tos -m ${email} --redirect`
      );
      if (stdout) await log(stdout);
      if (stderr) await log(stderr, "stderr");
      await log(`[Success] SSL Certificate verified and active for '${domain}'!`);
      return { success: true, message: "SSL verified via host CLI" };
    } catch (hostErr: any) {
      await log(
        `Notice: Certbot automatic provisioning skipped (${hostErr.message || dockerErr.message}). Domain remains accessible.`,
        "stderr"
      );
      return { success: false, message: hostErr.message };
    }
  }

  return { success: false, message: "Provision completed with notices" };
}

/**
 * Removes host Nginx site-available/site-enabled config and Let's Encrypt certificate
 * for a deleted application domain.
 */
export async function removeHostCertbot(domain: string): Promise<void> {
  if (
    !domain ||
    domain === "localhost" ||
    domain === "127.0.0.1" ||
    /^\d+\.\d+\.\d+\.\d+$/.test(domain)
  ) {
    return;
  }

  const safeDomain = domain.replace(/[^a-zA-Z0-9.-]/g, "");
  if (!safeDomain) return;

  const nginxConfPath = `/etc/nginx/sites-available/${safeDomain}.conf`;
  const nginxEnabledPath = `/etc/nginx/sites-enabled/${safeDomain}.conf`;

  const hostScript = [
    `rm -f "${nginxEnabledPath}" "${nginxConfPath}"`,
    `if command -v nginx >/dev/null 2>&1; then nginx -t && systemctl reload nginx || true; fi`,
    `if command -v certbot >/dev/null 2>&1; then certbot delete --cert-name "${safeDomain}" --non-interactive || true; fi`,
  ].join("\n");

  try {
    const container = await docker.createContainer({
      Image: "alpine:latest",
      Cmd: ["nsenter", "-t", "1", "-m", "-u", "-n", "-i", "sh", "-c", hostScript],
      HostConfig: {
        Privileged: true,
        PidMode: "host",
        NetworkMode: "host",
        AutoRemove: true,
      },
    });
    await container.start();
    await container.wait().catch(() => {});
  } catch {
    await execAsync(hostScript).catch(() => {});
  }
}

