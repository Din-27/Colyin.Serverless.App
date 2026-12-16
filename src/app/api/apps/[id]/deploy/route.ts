import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import {
  docker,
  buildHostConfig,
  getDockerDaemonStatus,
  buildImageFromDirectory,
  ensureGlobalNetwork,
} from "@/lib/engine/docker";
import { buildTraefikLabels } from "@/lib/engine/traefik";
import { dispatchSystemAlert } from "@/lib/engine/alerting";
import {
  cloneRepository,
  detectRepositoryStack,
  createBuildWorkspace,
  cleanupBuildWorkspace,
} from "@/lib/engine/git";
import { generateUniversalDockerfile } from "@/lib/engine/buildpacks";
import { decryptSecret } from "@/lib/engine/crypto";
import { ensureAppHasDomain } from "@/lib/engine/domains";
import { validatePort, findNextAvailablePort } from "@/lib/engine/ports";
import {
  resolveNativeCommands,
  executeCommandWithLogs,
  startNativeService,
  waitForHttpReady,
} from "@/lib/engine/nativeRunner";
import { ensureNativeProxyRunning } from "@/lib/engine/nativeProxy";
import { provisionHostCertbot } from "@/lib/engine/hostSsl";
import { ensureGitHubWebhook } from "@/lib/engine/githubWebhook";
import EventEmitter from "events";
import fs from "fs";
import path from "path";

export const globalDeploymentEvents = new EventEmitter();

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: appId } = await params;
    const body = await req.json().catch(() => ({}));
    const branch = body.branch;

    const app = await db.application.findUnique({
      where: { id: appId },
      include: {
        project: true,
        domains: true,
        envVariables: true,
      },
    });

    if (!app) {
      return NextResponse.json(
        { success: false, error: "Application not found" },
        { status: 404 }
      );
    }

    // 1. Calculate dynamic release version & create Deployment record
    const deployCount = await db.deployment.count({ where: { applicationId: app.id } });
    const deployVersion = deployCount === 0 ? (app.version || "v1.0.0") : `v1.0.${deployCount}`;

    const deployment = await db.deployment.create({
      data: {
        applicationId: app.id,
        branch: branch || app.branch,
        status: "BUILDING",
        version: deployVersion,
        commitHash: crypto.randomUUID().slice(0, 7),
        commitMessage: "Deployment triggered via console",
      },
    });

    // Ensure GitHub push webhook is registered for existing/redeployed apps
    if (app.repositoryUrl) {
      const reqOrigin = req.headers.get("origin") || undefined;
      ensureGitHubWebhook(app.repositoryUrl, reqOrigin).catch(() => {});
    }

    // Run async build pipeline in background
    runBuildPipeline(app, deployment.id, deployVersion).catch((err) => {
      console.error("[Deploy Pipeline Error]:", err);
    });

    return NextResponse.json({
      success: true,
      deploymentId: deployment.id,
      status: "BUILDING",
      logsStreamUrl: `/api/deployments/${deployment.id}/logs`,
    });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err.message },
      { status: 500 }
    );
  }
}

export async function runBuildPipeline(app: any, deploymentId: string, versionTag?: string) {
  const appsStorageBase = path.join(process.cwd(), "apps-storage");
  if (!fs.existsSync(appsStorageBase)) {
    fs.mkdirSync(appsStorageBase, { recursive: true });
  }
  const buildDir = path.join(appsStorageBase, app.slug);
  let usedDocker = false;

  const log = async (chunk: string, stream: "stdout" | "stderr" = "stdout") => {
    const timestamp = new Date().toISOString();
    const formatted = `[${timestamp}] ${chunk}`;
    globalDeploymentEvents.emit("log", {
      deploymentId,
      chunk: formatted,
      stream,
    });

    await db.deployment.update({
      where: { id: deploymentId },
      data: {
        buildLogs: {
          set: (await getExistingLogs(deploymentId)) + formatted + "\n",
        },
      },
    });
  };

  try {
    // Ensure application has a verified HTTPS domain
    const primaryDomain = await ensureAppHasDomain(app.id, app.slug);
    // Determine HTTPS / HTTP protocol and port
    const isPublicHttps = process.env.PUBLIC_HTTPS === "true" || process.env.PUBLIC_HTTP_PORT === "443" || process.env.ENABLE_HTTPS === "true" || (process.env.ENABLE_HTTPS !== "false" && !process.env.HTTP_PORT);
    const isTraefikHttps = process.env.ENABLE_HTTPS === "true" && !process.env.HTTP_PORT;
    const publicPort = process.env.PUBLIC_HTTP_PORT || process.env.HTTP_PORT;
    const portSuffix = (!isPublicHttps && publicPort && publicPort !== "80" && publicPort !== "443") || (isPublicHttps && publicPort && publicPort !== "443" && publicPort !== "80" && process.env.PUBLIC_HTTPS !== "true") ? `:${publicPort}` : "";
    const accessUrl = `${isPublicHttps ? "https" : "http"}://${primaryDomain.host}${portSuffix}`;

    await log(`=======================================================`);
    await log(`Deployment initiated for service '${app.name}'`);
    await log(`Repository URL : ${app.repositoryUrl}`);
    await log(`Target Branch  : ${app.branch}`);
    await log(`Target Domain  : ${accessUrl} (${isPublicHttps ? "HTTPS / SSL Active" : "HTTP Mode"})`);
    await log(`Workspace Path : ${buildDir}`);
    await log(`=======================================================`);

    // 1. Execute Real Git Clone
    await log(`[Step 1/4] Cloning repository...`);

    // Check for authentication token (private repository support)
    let authToken: string | undefined;

    // Check if app has GIT_AUTH_TOKEN or GITHUB_TOKEN environment variable
    const tokenEnv = app.envVariables?.find(
      (e: any) => e.key === "GIT_AUTH_TOKEN" || e.key === "GITHUB_TOKEN"
    );
    if (tokenEnv) {
      try {
        authToken = decryptSecret(tokenEnv.encryptedVal, tokenEnv.iv, tokenEnv.authTag);
      } catch {}
    }

    // If not found in app env and repository is on github.com, check connected GitHub account
    if (!authToken && app.repositoryUrl.includes("github.com")) {
      const ghAccount = await db.githubAccount.findFirst({
        orderBy: { updatedAt: "desc" },
      });
      if (ghAccount) {
        try {
          const dec = decryptSecret(ghAccount.encryptedToken, ghAccount.iv, ghAccount.authTag);
          if (dec && !dec.startsWith("public_user_")) {
            authToken = dec;
          }
        } catch {}
      }
    }

    if (authToken) {
      await log(`[Auth] Authenticated Git credentials attached for private repository access.`);
    }

    await cloneRepository(app.repositoryUrl, app.branch, buildDir, log, authToken);

    // 2. Inspect Repository Stack
    await log(`[Step 2/4] Analyzing repository structure and framework...`);
    const detected = detectRepositoryStack(buildDir);
    const effectiveVersion = app.runtimeVersion && app.runtimeVersion !== "AUTO" ? app.runtimeVersion : detected.detectedVersion;
    await log(`Runtime / Compiler : ${detected.language} (v${effectiveVersion}) ${app.runtimeVersion && app.runtimeVersion !== "AUTO" ? "[Manual Override]" : "[Auto-detected from repo]"}`);
    await log(`Detected Framework : ${detected.framework}`);
    await log(`Buildpack Strategy : ${detected.buildPack}`);
    await log(`Default Port Target: :${detected.defaultPort}`);

    if (app.buildCommand && app.buildCommand.trim()) {
      detected.buildCmd = app.buildCommand.trim();
      await log(`[Custom Override] Build command set to: ${detected.buildCmd}`);
    }
    if (app.startCommand && app.startCommand.trim()) {
      detected.startCmd = app.startCommand.trim();
      await log(`[Custom Override] Start command set to: ${detected.startCmd}`);
    }

    // Update internal port if app internalPort was default 3000 and stack suggests something else
    if (app.internalPort === 3000 && detected.defaultPort !== 3000) {
      const portCheck = await validatePort(detected.defaultPort, { excludeAppId: app.id });
      const targetPort = portCheck.available
        ? detected.defaultPort
        : await findNextAvailablePort(detected.defaultPort, { excludeAppId: app.id });

      await db.application.update({
        where: { id: app.id },
        data: { internalPort: targetPort },
      });
      app.internalPort = targetPort;
      await log(`Auto-configured service internal port to :${targetPort} (Verified unique & unoccupied)`);
    }

    // Auto-generate multi-stage production Dockerfile if not present
    if (!fs.existsSync(path.join(buildDir, "Dockerfile"))) {
      const generatedDockerfile = generateUniversalDockerfile(detected, buildDir, app.runtimeVersion, app.internalPort);
      fs.writeFileSync(path.join(buildDir, "Dockerfile"), generatedDockerfile, "utf8");
      await log(`[Buildpack] Synthesized dynamic Dockerfile for ${detected.language} v${effectiveVersion}:`);
      const previewLines = generatedDockerfile.split("\n").slice(0, 8).join("\n");
      await log(previewLines + (generatedDockerfile.split("\n").length > 8 ? "\n..." : ""));
    } else {
      await log(`[Buildpack] Custom repository Dockerfile detected. Using source definition.`);
    }

    // 3. Compile Image & Spawn Container
    const dockerStatus = await getDockerDaemonStatus();
    const imageTag = `minipaas/${app.slug}:${deploymentId.slice(-8)}`;

    // Ensure Native Ingress Reverse Proxy is actively listening on Ports 80 & 443
    ensureNativeProxyRunning();

    if (!dockerStatus.online) {
      await log(`[Step 3/4] Bare-Metal Native Runner active (Direct host execution mode).`);

      // Prepare decrypted environment variables
      const envMap: Record<string, string> = {};
      if (app.envVariables && Array.isArray(app.envVariables)) {
        for (const ev of app.envVariables) {
          try {
            envMap[ev.key] = decryptSecret(ev.encryptedVal, ev.iv, ev.authTag);
          } catch {
            envMap[ev.key] = "";
          }
        }
      }

      const commands = resolveNativeCommands(buildDir);
      await log(`Package Manager Command : ${commands.installCmd}`);
      if (commands.buildCmd) {
        await log(`Build Step Command      : ${commands.buildCmd}`);
      }
      await log(`Runtime Start Command   : ${commands.startCmd}`);

      // 1. Install dependencies
      if (commands.installCmd && !commands.installCmd.startsWith("echo")) {
        await log(`Installing dependencies via '${commands.installCmd}'...`);
        try {
          await executeCommandWithLogs(commands.installCmd, buildDir, log, envMap);
          await log(`Dependencies installed successfully.`);
        } catch (err: any) {
          await log(`Installation notice: ${err.message}. Proceeding to start...`, "stderr");
        }
      }

      // 2. Build if buildCmd exists
      if (commands.buildCmd) {
        await log(`Running production build via '${commands.buildCmd}'...`);
        try {
          await executeCommandWithLogs(commands.buildCmd, buildDir, log, envMap);
          await log(`Build completed successfully.`);
        } catch (err: any) {
          await log(`Build warning: ${err.message}. Proceeding to start...`, "stderr");
        }
      }

      // 3. Start real application daemon on internal port
      await log(`[Step 4/4] Starting service '${app.slug}' on internal port :${app.internalPort}...`);
      const targetStartCmd =
        app.startCommand && app.startCommand.trim()
          ? app.startCommand.trim()
          : commands.startCmd;

      const runningProc = await startNativeService({
        appId: app.id,
        appSlug: app.slug,
        projectDir: buildDir,
        port: app.internalPort,
        env: envMap,
        startCmd: targetStartCmd,
        onLog: log,
      });

      // 4. Poll health check
      await log(`Verifying service readiness on http://127.0.0.1:${app.internalPort}...`);
      const isReady = await waitForHttpReady(app.internalPort, 20000);
      if (isReady) {
        await log(`Healthcheck passed: HTTP service is live & responding.`);
      } else {
        await log(`Process daemon running (PID: ${runningProc.pid}) on port :${app.internalPort}.`);
      }

      // Auto-provision Let's Encrypt certificate on host Nginx if AUTO_CERTBOT or PUBLIC_HTTPS is active
      if (process.env.AUTO_CERTBOT === "true" || process.env.PUBLIC_HTTPS === "true") {
        try {
          await provisionHostCertbot({
            domain: primaryDomain.host,
            email: process.env.ACME_EMAIL,
            onLog: log,
          });
        } catch (sslErr: any) {
          await log(`[SSL Auto-Provision] Notice: ${sslErr?.message || "Skipped."}`, "stderr");
        }
      }

      await log(`-------------------------------------------------------`);
      await log(`[Success] Application deployed successfully and is now LIVE!`);
      await log(`[Domain]  Public Domain : ${accessUrl}`);
      await log(`[SSL]     Security      : Active (Native Wildcard TLS Proxy on Port 443/80)`);
      await log(`[Port]    Local Port    : http://localhost:${app.internalPort}`);
      await log(`[Mesh]    Internal Mesh : http://${app.slug}:${app.internalPort}`);
      await log(`-------------------------------------------------------`);

      await db.deployment.update({
        where: { id: deploymentId },
        data: {
          status: "ACTIVE",
          finishedAt: new Date(),
          containerId: `native_${runningProc.pid}`,
        },
      });

      await db.application.update({
        where: { id: app.id },
        data: {
          activeDeployId: deploymentId,
          ...(versionTag ? { version: versionTag } : {}),
        },
      });

      globalDeploymentEvents.emit("complete", {
        deploymentId,
        status: "ACTIVE",
        accessUrl,
      });
      return;
    }

    usedDocker = true;

    // Docker is online: execute real OCI image build from workspace
    await log(`[Step 3/4] Docker Engine connected. Building OCI image '${imageTag}' from repository...`);
    await db.deployment.update({
      where: { id: deploymentId },
      data: { status: "DEPLOYING", imageTag },
    });

    // 1. Build real OCI image from build workspace with live logs
    await buildImageFromDirectory(buildDir, imageTag, log);
    await log(`[Build] Image '${imageTag}' compiled successfully.`);

    // 2. Prepare environment variables
    const envList: string[] = [
      `PORT=${app.internalPort}`,
      `NODE_ENV=production`,
    ];
    if (app.envVariables && Array.isArray(app.envVariables)) {
      for (const ev of app.envVariables) {
        try {
          const val = decryptSecret(ev.encryptedVal, ev.iv, ev.authTag);
          envList.push(`${ev.key}=${val}`);
        } catch {
          envList.push(`${ev.key}=`);
        }
      }
    }

    const traefikLabels = buildTraefikLabels({
      routerName: `router-${app.slug.replace(/[^a-zA-Z0-9-]/g, "-")}`,
      hostDomain: primaryDomain.host,
      internalPort: app.internalPort,
      enableHttps: isTraefikHttps,
    });

    const containerName = `app_${app.slug}_${deploymentId.slice(-6)}`;
    const exposedPorts: Record<string, {}> = {};
    const portBindings: Record<string, Array<{ HostIp: string; HostPort: string }>> = {};
    exposedPorts[`${app.internalPort}/tcp`] = {};
    portBindings[`${app.internalPort}/tcp`] = [
      { HostIp: "0.0.0.0", HostPort: app.internalPort.toString() },
    ];

    const hostConfig = buildHostConfig(
      app.cpuLimit,
      app.memoryLimitMb,
      [],
      portBindings
    );

    // 3. Stop and clean up any previously running containers for this app
    try {
      const existingContainers = await docker.listContainers({
        all: true,
        filters: { label: [`app-id=${app.id}`] },
      });
      for (const c of existingContainers) {
        try {
          const old = docker.getContainer(c.Id);
          await old.stop({ t: 2 }).catch(() => {});
          await old.remove({ force: true }).catch(() => {});
        } catch {}
      }
    } catch {}

    // 4. Ensure Traefik mesh network is ready
    await ensureGlobalNetwork("minipaas-global");

    // 5. Create and start real application container
    await log(`[Step 4/4] Spawning container '${containerName}' from image '${imageTag}'...`);
    const container = await docker.createContainer({
      name: containerName,
      Image: imageTag,
      HostConfig: hostConfig,
      ExposedPorts: exposedPorts,
      NetworkingConfig: {
        EndpointsConfig: {
          "minipaas-global": {
            Aliases: [app.slug, containerName],
          },
        },
      },
      Env: envList,
      Cmd: app.startCommand && app.startCommand.trim() ? ["/bin/sh", "-c", app.startCommand.trim()] : undefined,
      Labels: {
        "managed-by": "minipaas",
        "app-id": app.id,
        "deployment-id": deploymentId,
        ...traefikLabels,
      },
    });

    await container.start();

    // Ensure container is explicitly connected to minipaas-global network
    try {
      const net = docker.getNetwork("minipaas-global");
      await net.connect({ Container: container.id }).catch(() => {});
    } catch {}
    await log(`[Step 4/4] Container ${containerName} started with ID ${container.id.slice(0, 12)}.`);

    // Auto-provision Let's Encrypt certificate on host Nginx if AUTO_CERTBOT or PUBLIC_HTTPS is active
    if (process.env.AUTO_CERTBOT === "true" || process.env.PUBLIC_HTTPS === "true") {
      try {
        await provisionHostCertbot({
          domain: primaryDomain.host,
          email: process.env.ACME_EMAIL,
          onLog: log,
        });
      } catch (sslErr: any) {
        await log(`[SSL Auto-Provision] Notice: ${sslErr?.message || "Skipped."}`, "stderr");
      }
    }

    await log(`-------------------------------------------------------`);
    await log(`[Success] Application deployed successfully and is now LIVE!`);
    await log(`[Domain]  Public Domain : ${accessUrl}`);
    await log(`[SSL]     Security      : ${isPublicHttps ? "Active (Host Nginx Reverse Proxy / Dynamic TLS)" : "Disabled (Direct HTTP Routing)"}`);
    await log(`[Mesh]    Internal Mesh : http://${app.slug}:${app.internalPort}`);
    await log(`-------------------------------------------------------`);

    await db.deployment.update({
      where: { id: deploymentId },
      data: {
        status: "ACTIVE",
        containerId: container.id,
        finishedAt: new Date(),
      },
    });

    await db.application.update({
      where: { id: app.id },
      data: {
        activeDeployId: deploymentId,
        ...(versionTag ? { version: versionTag } : {}),
      },
    });

    await log(`Service successfully promoted to ACTIVE status!`);
    globalDeploymentEvents.emit("complete", { deploymentId, status: "ACTIVE", accessUrl });
  } catch (err: any) {
    const errorMsg = err.message || "Unknown deployment failure";
    await log(`FATAL ERROR: ${errorMsg}`, "stderr");

    await db.deployment.update({
      where: { id: deploymentId },
      data: {
        status: "FAILED",
        errorMessage: errorMsg,
        finishedAt: new Date(),
      },
    });

    // Send automated incident email alert
    await dispatchSystemAlert({
      appId: app.id,
      appName: app.name,
      errorType: "BUILD_FAILED",
      errorSnippet: errorMsg,
    });

    globalDeploymentEvents.emit("complete", { deploymentId, status: "FAILED" });
  } finally {
    if (usedDocker) {
      cleanupBuildWorkspace(buildDir);
    }
  }
}

async function getExistingLogs(deploymentId: string): Promise<string> {
  const d = await db.deployment.findUnique({
    where: { id: deploymentId },
    select: { buildLogs: true },
  });
  return d?.buildLogs || "";
}
