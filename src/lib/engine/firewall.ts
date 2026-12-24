import { execFile } from "child_process";
import { promisify } from "util";

const execFileAsync = promisify(execFile);

async function runUfw(args: string[]): Promise<void> {
  try {
    await execFileAsync("ufw", args);
  } catch {
    await execFileAsync("sudo", ["-n", "ufw", ...args]);
  }
}

/**
 * Best-effort UFW port management on Linux hosts (allow + reload).
 * Safely no-ops on Windows/macOS or when UFW is not installed.
 */
export async function openFirewallPort(port: number): Promise<void> {
  if (process.platform !== "linux" || !Number.isInteger(port) || port <= 0) return;
  try {
    await runUfw(["allow", `${port}/tcp`]);
    await runUfw(["reload"]);
  } catch {
    // Ignore if ufw is not installed or sudo requires password
  }
}

export async function closeFirewallPort(port: number): Promise<void> {
  if (process.platform !== "linux" || !Number.isInteger(port) || port <= 0) return;
  try {
    await runUfw(["delete", "allow", `${port}/tcp`]);
    await runUfw(["reload"]);
  } catch {
    // Ignore if ufw is not installed or rule does not exist
  }
}
