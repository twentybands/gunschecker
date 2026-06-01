import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { boostJobs } from "@/db/schema";
import { eq } from "drizzle-orm";

export async function POST(request: NextRequest) {
  try {
    const { username, targetViews } = await request.json();

    if (!username || !targetViews) {
      return NextResponse.json(
        { error: "Username and target views are required" },
        { status: 400 }
      );
    }

    const cleanUsername = username.replace(/^\/+/, "").trim();

    if (!cleanUsername) {
      return NextResponse.json(
        { error: "Invalid username" },
        { status: 400 }
      );
    }

    if (targetViews < 1 || targetViews > 10000) {
      return NextResponse.json(
        { error: "Views must be between 1 and 10000" },
        { status: 400 }
      );
    }

    const [job] = await db
      .insert(boostJobs)
      .values({
        username: cleanUsername,
        targetViews,
        completedViews: 0,
        status: "running",
      })
      .returning();

    // Start the boost process in the background
    startBoostProcess(job.id, cleanUsername, targetViews).catch(console.error);

    return NextResponse.json({ jobId: job.id, status: "running" });
  } catch (error) {
    console.error("Boost error:", error);
    return NextResponse.json(
      { error: "Failed to start boost" },
      { status: 500 }
    );
  }
}

async function startBoostProcess(
  jobId: number,
  username: string,
  targetViews: number
) {
  const url = `https://guns.lol/${username}`;
  let completed = 0;

  const batchSize = 5;

  for (let i = 0; i < targetViews; i += batchSize) {
    const currentBatch = Math.min(batchSize, targetViews - i);
    const promises: Promise<void>[] = [];

    for (let j = 0; j < currentBatch; j++) {
      promises.push(sendView(url));
    }

    const results = await Promise.allSettled(promises);
    const successful = results.filter((r) => r.status === "fulfilled").length;
    completed += successful;

    await db
      .update(boostJobs)
      .set({
        completedViews: completed,
        updatedAt: new Date(),
      })
      .where(eq(boostJobs.id, jobId));

    // Small delay between batches to avoid rate limiting
    await new Promise((resolve) => setTimeout(resolve, 200 + Math.random() * 300));
  }

  await db
    .update(boostJobs)
    .set({
      completedViews: completed,
      status: "completed",
      updatedAt: new Date(),
    })
    .where(eq(boostJobs.id, jobId));
}

async function sendView(url: string): Promise<void> {
  const userAgents = [
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Safari/537.36",
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Safari/537.36",
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:126.0) Gecko/20100101 Firefox/126.0",
    "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Safari/537.36",
    "Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1",
    "Mozilla/5.0 (iPad; CPU OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1",
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36 Edg/124.0.0.0",
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Safari/605.1.15",
  ];

  const referers = [
    "https://www.google.com/",
    "https://twitter.com/",
    "https://www.instagram.com/",
    "https://www.tiktok.com/",
    "https://discord.com/",
    "https://www.reddit.com/",
    "https://t.co/",
    "https://www.youtube.com/",
    "",
  ];

  const ua = userAgents[Math.floor(Math.random() * userAgents.length)];
  const referer = referers[Math.floor(Math.random() * referers.length)];

  const headers: Record<string, string> = {
    "User-Agent": ua,
    Accept:
      "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8",
    "Accept-Language": "en-US,en;q=0.9,pt;q=0.8",
    "Accept-Encoding": "gzip, deflate, br",
    Connection: "keep-alive",
    "Upgrade-Insecure-Requests": "1",
    "Cache-Control": "no-cache",
    "Sec-Fetch-Dest": "document",
    "Sec-Fetch-Mode": "navigate",
    "Sec-Fetch-Site": "cross-site",
    "Sec-Fetch-User": "?1",
  };

  if (referer) {
    headers["Referer"] = referer;
  }

  try {
    await fetch(url, {
      method: "GET",
      headers,
      redirect: "follow",
      signal: AbortSignal.timeout(10000),
    });
  } catch {
    // Silently handle - view may still count even on timeout
  }
}
