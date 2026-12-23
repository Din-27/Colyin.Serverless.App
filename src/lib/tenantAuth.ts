import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { db } from "@/lib/db";

export async function requireSessionUser() {
  const user = await getSessionUser();
  if (!user) {
    return {
      user: null,
      errorResponse: NextResponse.json(
        { success: false, error: "Unauthorized" },
        { status: 401 }
      ),
    };
  }
  return { user, errorResponse: null };
}

export async function assertAppAccess(appId: string, user: { userId: string; role: string }) {
  const app = await db.application.findUnique({
    where: { id: appId },
    include: { project: { select: { ownerId: true } } },
  });
  if (!app) {
    return {
      app: null,
      errorResponse: NextResponse.json(
        { success: false, error: "Application not found" },
        { status: 404 }
      ),
    };
  }
  if (user.role !== "ADMIN" && app.project.ownerId && app.project.ownerId !== user.userId) {
    return {
      app: null,
      errorResponse: NextResponse.json(
        { success: false, error: "Forbidden: you do not own this application" },
        { status: 403 }
      ),
    };
  }
  return { app, errorResponse: null };
}

export async function assertAddonAccess(addonId: string, user: { userId: string; role: string }) {
  const addon = await db.addon.findUnique({
    where: { id: addonId },
    include: { project: { select: { ownerId: true } } },
  });
  if (!addon) {
    return {
      addon: null,
      errorResponse: NextResponse.json(
        { success: false, error: "Addon not found" },
        { status: 404 }
      ),
    };
  }
  if (user.role !== "ADMIN" && addon.project.ownerId && addon.project.ownerId !== user.userId) {
    return {
      addon: null,
      errorResponse: NextResponse.json(
        { success: false, error: "Forbidden: you do not own this addon" },
        { status: 403 }
      ),
    };
  }
  return { addon, errorResponse: null };
}
