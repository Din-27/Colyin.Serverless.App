export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    // Safe auto-migration for newly added columns across existing sqlite databases
    try {
      const { db } = await import("@/lib/db");
      const appCols = await db.$queryRawUnsafe<Array<{ name: string }>>(`PRAGMA table_info("Application")`);
      if (!appCols.some((c) => c.name === "version")) {
        await db.$executeRawUnsafe(`ALTER TABLE "Application" ADD COLUMN "version" TEXT DEFAULT 'v1.0.0'`).catch(() => {});
      }
      const depCols = await db.$queryRawUnsafe<Array<{ name: string }>>(`PRAGMA table_info("Deployment")`);
      if (!depCols.some((c) => c.name === "version")) {
        await db.$executeRawUnsafe(`ALTER TABLE "Deployment" ADD COLUMN "version" TEXT`).catch(() => {});
      }
    } catch {}

    const { ensureDefaultAdmin } = await import("@/lib/auth");
    ensureDefaultAdmin().catch((e) =>
      console.warn("Could not ensure default admin on startup:", e)
    );

    const { ensureNativeProxyRunning } = await import("@/lib/engine/nativeProxy");
    ensureNativeProxyRunning();

    const { syncAllDockerAddons } = await import("@/lib/engine/addons");
    syncAllDockerAddons().catch((e) =>
      console.warn("Could not sync Docker addons on startup:", e)
    );
  }
}
