import { NextResponse } from "next/server";
import { db } from "@/db";
import { boostJobs } from "@/db/schema";
import { desc } from "drizzle-orm";

export async function GET() {
  try {
    const jobs = await db
      .select()
      .from(boostJobs)
      .orderBy(desc(boostJobs.createdAt))
      .limit(20);

    return NextResponse.json(
      jobs.map((job) => ({
        id: job.id,
        username: job.username,
        targetViews: job.targetViews,
        completedViews: job.completedViews,
        status: job.status,
        progress: Math.round((job.completedViews / job.targetViews) * 100),
        createdAt: job.createdAt,
      }))
    );
  } catch (error) {
    console.error("History error:", error);
    return NextResponse.json(
      { error: "Failed to fetch history" },
      { status: 500 }
    );
  }
}
