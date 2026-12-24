import { execFile } from "child_process";
import { promisify } from "util";

const execFileAsync = promisify(execFile);

/**
 * Best-effort UFW port management on Linux hosts.
 * Safely no-ops on Windows/macOS or when UFW is not installed.
 */
export async function openFirewallPort(port: number): Promise<void> {
  if (process.platform !== "linux" || !Number.isInteger(port) || port <= 0) return;
  try {
    await execFileAsync("ufw", ["allow", `${port}/tcp`]);
  } catch {
    // Ignore if ufw is not installed or requires sudo
  }
}

export async function closeFirewallPort(port: number): Promise<void> {
  if (process.platform !== "linux" || !Number.isInteger(port) || port <= 0) return;
  try {
    await execFileAsync("ufw", ["delete", "allow", `${port}/tcp`]);
  } catch {
    // Ignore if ufw is not installed or rule does not exist
  }
}
