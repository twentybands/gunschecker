"use client";

import { useState, useEffect, useCallback } from "react";

interface BoostJob {
  id: number;
  username: string;
  targetViews: number;
  completedViews: number;
  status: string;
  progress: number;
  createdAt?: string;
}

const VIEW_PRESETS = [100, 250, 500, 1000, 2500, 5000];

export default function Home() {
  const [username, setUsername] = useState("hospice");
  const [customViews, setCustomViews] = useState("");
  const [selectedPreset, setSelectedPreset] = useState<number | null>(500);
  const [isLoading, setIsLoading] = useState(false);
  const [activeJob, setActiveJob] = useState<BoostJob | null>(null);
  const [history, setHistory] = useState<BoostJob[]>([]);
  const [error, setError] = useState("");
  const [totalSent, setTotalSent] = useState(0);

  const fetchHistory = useCallback(async () => {
    try {
      const res = await fetch("/api/boost/history");
      if (res.ok) {
        const data = await res.json();
        setHistory(data);
        const total = data.reduce(
          (sum: number, job: BoostJob) => sum + job.completedViews,
          0
        );
        setTotalSent(total);
      }
    } catch {
      // silent
    }
  }, []);

  useEffect(() => {
    fetchHistory();
  }, [fetchHistory]);

  // Poll active job status
  useEffect(() => {
    if (!activeJob || activeJob.status === "completed") return;

    const interval = setInterval(async () => {
      try {
        const res = await fetch(`/api/boost/${activeJob.id}`);
        if (res.ok) {
          const data = await res.json();
          setActiveJob(data);
          if (data.status === "completed") {
            fetchHistory();
          }
        }
      } catch {
        // silent
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [activeJob, fetchHistory]);

  const getViewCount = () => {
    if (customViews) return parseInt(customViews, 10);
    return selectedPreset || 0;
  };

  const handleBoost = async () => {
    const views = getViewCount();
    if (!username.trim()) {
      setError("Enter a username");
      return;
    }
    if (!views || views < 1) {
      setError("Select or enter view count");
      return;
    }
    if (views > 10000) {
      setError("Max 10,000 views per job");
      return;
    }

    setError("");
    setIsLoading(true);

    try {
      const res = await fetch("/api/boost", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username: username.trim(),
          targetViews: views,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "Failed to start boost");
        return;
      }

      setActiveJob({
        id: data.jobId,
        username: username.trim(),
        targetViews: views,
        completedViews: 0,
        status: "running",
        progress: 0,
      });
    } catch {
      setError("Connection error. Try again.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen relative overflow-hidden">
      {/* Background effects */}
      <div className="fixed inset-0 pointer-events-none">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[800px] h-[600px] bg-purple-600/10 rounded-full blur-[120px]" />
        <div className="absolute bottom-0 right-0 w-[400px] h-[400px] bg-blue-600/10 rounded-full blur-[100px]" />
        <div className="absolute top-1/2 left-0 w-[300px] h-[300px] bg-violet-600/5 rounded-full blur-[80px]" />
      </div>

      <div className="relative z-10 max-w-2xl mx-auto px-4 py-8 sm:py-16">
        {/* Header */}
        <div className="text-center mb-10">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 bg-purple-500/10 border border-purple-500/20 rounded-full text-purple-300 text-sm mb-6">
            <span className="w-2 h-2 bg-purple-400 rounded-full animate-pulse" />
            View Booster Active
          </div>
          <h1 className="text-4xl sm:text-5xl font-bold mb-3 bg-gradient-to-r from-white via-purple-200 to-purple-400 bg-clip-text text-transparent">
            guns.lol Booster
          </h1>
          <p className="text-gray-400 text-lg">
            Boost your profile views instantly
          </p>
        </div>

        {/* Stats bar */}
        <div className="grid grid-cols-3 gap-3 mb-8">
          <div className="bg-white/5 border border-white/10 rounded-xl p-4 text-center backdrop-blur-sm">
            <div className="text-2xl font-bold text-purple-300">
              {totalSent.toLocaleString()}
            </div>
            <div className="text-xs text-gray-500 mt-1">Total Sent</div>
          </div>
          <div className="bg-white/5 border border-white/10 rounded-xl p-4 text-center backdrop-blur-sm">
            <div className="text-2xl font-bold text-green-300">
              {history.filter((j) => j.status === "completed").length}
            </div>
            <div className="text-xs text-gray-500 mt-1">Completed</div>
          </div>
          <div className="bg-white/5 border border-white/10 rounded-xl p-4 text-center backdrop-blur-sm">
            <div className="text-2xl font-bold text-yellow-300">
              {history.filter((j) => j.status === "running").length}
            </div>
            <div className="text-xs text-gray-500 mt-1">Active</div>
          </div>
        </div>

        {/* Main card */}
        <div className="bg-[#12121a] border border-white/10 rounded-2xl p-6 sm:p-8 backdrop-blur-xl shadow-2xl shadow-purple-500/5">
          {/* Username input */}
          <div className="mb-6">
            <label className="block text-sm font-medium text-gray-300 mb-2">
              Target Profile
            </label>
            <div className="flex items-center bg-[#0a0a12] border border-white/10 rounded-xl overflow-hidden focus-within:border-purple-500/50 transition-colors">
              <span className="pl-4 text-gray-500 text-sm font-mono shrink-0">
                guns.lol/
              </span>
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="username"
                className="flex-1 bg-transparent px-2 py-3.5 text-white placeholder-gray-600 outline-none font-mono text-sm"
              />
              <a
                href={`https://guns.lol/${username}`}
                target="_blank"
                rel="noopener noreferrer"
                className="pr-4 text-purple-400 hover:text-purple-300 transition-colors"
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
                  <polyline points="15 3 21 3 21 9" />
                  <line x1="10" y1="14" x2="21" y2="3" />
                </svg>
              </a>
            </div>
          </div>

          {/* View count presets */}
          <div className="mb-6">
            <label className="block text-sm font-medium text-gray-300 mb-2">
              Views Amount
            </label>
            <div className="grid grid-cols-3 gap-2 mb-3">
              {VIEW_PRESETS.map((preset) => (
                <button
                  key={preset}
                  onClick={() => {
                    setSelectedPreset(preset);
                    setCustomViews("");
                  }}
                  className={`py-2.5 px-4 rounded-xl text-sm font-semibold transition-all duration-200 ${
                    selectedPreset === preset && !customViews
                      ? "bg-purple-600 text-white shadow-lg shadow-purple-500/25 scale-[1.02]"
                      : "bg-white/5 text-gray-400 hover:bg-white/10 hover:text-white border border-white/5"
                  }`}
                >
                  {preset.toLocaleString()}
                </button>
              ))}
            </div>
            <div className="relative">
              <input
                type="number"
                value={customViews}
                onChange={(e) => {
                  setCustomViews(e.target.value);
                  setSelectedPreset(null);
                }}
                placeholder="Or enter custom amount (1 - 10,000)"
                min={1}
                max={10000}
                className="w-full bg-[#0a0a12] border border-white/10 rounded-xl px-4 py-3 text-white placeholder-gray-600 outline-none focus:border-purple-500/50 transition-colors text-sm"
              />
            </div>
          </div>

          {/* Error */}
          {error && (
            <div className="mb-4 px-4 py-3 bg-red-500/10 border border-red-500/20 rounded-xl text-red-400 text-sm">
              {error}
            </div>
          )}

          {/* Active Job Progress */}
          {activeJob && activeJob.status === "running" && (
            <div className="mb-6 p-4 bg-purple-500/5 border border-purple-500/20 rounded-xl">
              <div className="flex justify-between items-center mb-2">
                <span className="text-sm text-purple-300 font-medium">
                  Boosting guns.lol/{activeJob.username}
                </span>
                <span className="text-sm text-gray-400">
                  {activeJob.completedViews}/{activeJob.targetViews}
                </span>
              </div>
              <div className="w-full h-3 bg-[#0a0a12] rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-purple-600 to-violet-500 rounded-full transition-all duration-500 progress-animated"
                  style={{ width: `${activeJob.progress}%` }}
                />
              </div>
              <div className="flex justify-between mt-2">
                <span className="text-xs text-gray-500">
                  {activeJob.progress}% complete
                </span>
                <span className="text-xs text-purple-400 flex items-center gap-1">
                  <span className="w-1.5 h-1.5 bg-purple-400 rounded-full animate-pulse" />
                  Sending views...
                </span>
              </div>
            </div>
          )}

          {/* Completed notification */}
          {activeJob && activeJob.status === "completed" && (
            <div className="mb-6 p-4 bg-green-500/5 border border-green-500/20 rounded-xl">
              <div className="flex items-center gap-2">
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="20"
                  height="20"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="text-green-400"
                >
                  <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
                  <polyline points="22 4 12 14.01 9 11.01" />
                </svg>
                <span className="text-green-300 text-sm font-medium">
                  Boost complete! Sent {activeJob.completedViews.toLocaleString()}{" "}
                  views to guns.lol/{activeJob.username}
                </span>
              </div>
            </div>
          )}

          {/* Boost button */}
          <button
            onClick={handleBoost}
            disabled={isLoading || (activeJob?.status === "running")}
            className={`w-full py-4 rounded-xl font-bold text-lg transition-all duration-300 ${
              isLoading || activeJob?.status === "running"
                ? "bg-gray-700 text-gray-400 cursor-not-allowed"
                : "bg-gradient-to-r from-purple-600 to-violet-600 text-white hover:from-purple-500 hover:to-violet-500 hover:shadow-lg hover:shadow-purple-500/25 hover:scale-[1.01] active:scale-[0.99] animate-pulse-glow"
            }`}
          >
            {isLoading
              ? "Starting..."
              : activeJob?.status === "running"
              ? "Boosting in progress..."
              : `🚀 Send ${getViewCount().toLocaleString()} Views`}
          </button>

          <p className="text-center text-xs text-gray-600 mt-3">
            Each view simulates a unique visitor with randomized fingerprints
          </p>
        </div>

        {/* History */}
        {history.length > 0 && (
          <div className="mt-8">
            <h2 className="text-lg font-semibold text-gray-300 mb-4 flex items-center gap-2">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="text-purple-400"
              >
                <circle cx="12" cy="12" r="10" />
                <polyline points="12 6 12 12 16 14" />
              </svg>
              Recent Jobs
            </h2>
            <div className="space-y-2">
              {history.map((job) => (
                <div
                  key={job.id}
                  className="bg-[#12121a] border border-white/5 rounded-xl p-4 flex items-center justify-between"
                >
                  <div className="flex items-center gap-3">
                    <div
                      className={`w-2 h-2 rounded-full ${
                        job.status === "completed"
                          ? "bg-green-400"
                          : job.status === "running"
                          ? "bg-yellow-400 animate-pulse"
                          : "bg-gray-500"
                      }`}
                    />
                    <div>
                      <span className="text-sm text-white font-mono">
                        guns.lol/{job.username}
                      </span>
                      <div className="text-xs text-gray-500 mt-0.5">
                        {job.createdAt
                          ? new Date(job.createdAt).toLocaleString()
                          : ""}
                      </div>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-sm font-semibold text-gray-300">
                      {job.completedViews.toLocaleString()}/
                      {job.targetViews.toLocaleString()}
                    </div>
                    <div
                      className={`text-xs ${
                        job.status === "completed"
                          ? "text-green-400"
                          : job.status === "running"
                          ? "text-yellow-400"
                          : "text-gray-500"
                      }`}
                    >
                      {job.status === "completed"
                        ? "✓ Done"
                        : job.status === "running"
                        ? `${job.progress}%`
                        : job.status}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Footer */}
        <div className="text-center mt-12 text-gray-600 text-xs">
          <p>guns.lol View Booster — For educational purposes only</p>
        </div>
      </div>
    </div>
  );
}
