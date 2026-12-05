"use client";

import { useEffect, useState, useCallback } from "react";

type Status = {
  exists: boolean;
  state: string;
  name: string | null;
  web_url: string | null;
  machine?: string;
  last_used?: string;
};

function formatTimestamp(iso?: string): string {
  if (!iso) return "Not recorded";
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return iso;
  return parsed.toLocaleString(undefined, {
    year: "numeric",
    month: "short",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function StatusIcon({ tone }: { tone: "running" | "transition" | "stopped" }) {
  if (tone === "running") {
    return (
      <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
        <path
          d="M3.5 8.2L6.6 11.3L12.8 5"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }
  if (tone === "transition") {
    return (
      <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
        <path
          d="M8 2.5V5.2M8 10.8V13.5M2.5 8H5.2M10.8 8H13.5"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
      </svg>
    );
  }
  return (
    <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <rect x="4" y="4" width="8" height="8" rx="1.2" stroke="currentColor" strokeWidth="1.6" />
    </svg>
  );
}

export default function Home() {
  const [status, setStatus] = useState<Status | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [actionLoading, setActionLoading] = useState<"start" | "stop" | null>(null);
  const [confirmStop, setConfirmStop] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [justStarted, setJustStarted] = useState(false);

  const fetchStatus = useCallback(async (manual = false) => {
    if (manual) setRefreshing(true);
    try {
      setError(null);
      const res = await fetch("/api/status");
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to fetch status");
      setStatus(data);
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : "Failed to fetch status";
      setError(msg);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchStatus();
    const id = setInterval(() => fetchStatus(false), 8000);
    return () => clearInterval(id);
  }, [fetchStatus]);

  async function doAction(action: "start" | "stop") {
    setActionLoading(action);
    setConfirmStop(false);
    setError(null);
    try {
      const res = await fetch("/api/control", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Action failed");
      if (action === "start") setJustStarted(true);
      if (action === "stop") setJustStarted(false);
      setTimeout(() => fetchStatus(false), 1500);
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : "Action failed";
      setError(msg);
    } finally {
      setActionLoading(null);
    }
  }

  const state = status?.state || "Unknown";
  const isRunning = ["Available", "Running", "Starting"].includes(state);
  const isStopped = ["Shutdown", "Stopped", "None"].includes(state);
  const statusTone: "running" | "transition" | "stopped" = isRunning
    ? state === "Starting"
      ? "transition"
      : "running"
    : isStopped
      ? "stopped"
      : "transition";

  const isBusy = actionLoading !== null;

  return (
    <div className="shell">
      <header className="topbar">
        <div className="topbar-inner">
          <div className="brand">
            <span className="brand-mark" aria-hidden="true">
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                <path
                  d="M2.5 4.5L6.2 8L2.5 11.5M8.2 11.5H13.5"
                  stroke="currentColor"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </span>
            <div className="brand-text">
              <span className="brand-name">Codespace Control</span>
              <span className="brand-repo">Dcode9/antigravity-devbox</span>
            </div>
          </div>

          <div className="topbar-actions">
            <button
              type="button"
              className="btn btn-ghost"
              onClick={() => fetchStatus(true)}
              disabled={refreshing || loading}
            >
              <svg width="15" height="15" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                <path
                  d="M13 8A5 5 0 1 1 11.5 4.4M13 2.8V5.6H10.2"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
              {refreshing ? "Refreshing" : "Refresh status"}
            </button>
          </div>
        </div>
      </header>

      <main id="main-content" className="main">
        <div className="page-header">
          <div>
            <h1 className="page-title">Antigravity Codespace</h1>
            <p className="page-lead">
              Wake the cloud VM, trigger the remote-control SSH boot workflow, or stop the instance when finished.
            </p>
          </div>
        </div>

        <div className="workspace-grid">
          <section className="panel" aria-labelledby="instance-heading">
            <div className="panel-head">
              <h2 id="instance-heading" className="panel-title">
                Instance status
              </h2>
              {!loading && (
                <span className="status-pill" data-tone={statusTone} role="status" aria-live="polite">
                  <StatusIcon tone={statusTone} />
                  <span>{state}</span>
                </span>
              )}
            </div>

            {loading ? (
              <div className="skeleton-stack" aria-label="Loading codespace status">
                <div className="skeleton-bar med" />
                <div className="skeleton-bar short" />
                <div className="skeleton-bar med" />
              </div>
            ) : (
              <>
                <dl className="telemetry-list">
                  <div className="telemetry-row">
                    <dt className="telemetry-key">Repository</dt>
                    <dd className="telemetry-val">Dcode9/antigravity-devbox</dd>
                  </div>
                  <div className="telemetry-row">
                    <dt className="telemetry-key">Instance name</dt>
                    <dd className="telemetry-val">{status?.name || "None provisioned"}</dd>
                  </div>
                  <div className="telemetry-row">
                    <dt className="telemetry-key">Machine spec</dt>
                    <dd className="telemetry-val">{status?.machine || "Default devbox"}</dd>
                  </div>
                  <div className="telemetry-row">
                    <dt className="telemetry-key">Last active</dt>
                    <dd className="telemetry-val">{formatTimestamp(status?.last_used)}</dd>
                  </div>
                </dl>

                <div className="controls-bar">
                  <button
                    type="button"
                    className="btn btn-primary"
                    disabled={isBusy || isRunning}
                    onClick={() => doAction("start")}
                  >
                    <svg width="15" height="15" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                      <path d="M5 3.5L12.5 8L5 12.5V3.5Z" fill="currentColor" />
                    </svg>
                    {actionLoading === "start" ? "Starting instance" : "Start codespace"}
                  </button>

                  <button
                    type="button"
                    className="btn btn-danger-outline"
                    disabled={isBusy || isStopped || confirmStop}
                    onClick={() => setConfirmStop(true)}
                  >
                    <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                      <rect x="3.5" y="3.5" width="9" height="9" rx="1" fill="currentColor" />
                    </svg>
                    {actionLoading === "stop" ? "Stopping instance" : "Stop codespace"}
                  </button>
                </div>

                {confirmStop && (
                  <div className="confirm-strip" role="alertdialog" aria-label="Confirm stop codespace">
                    <p className="confirm-text">
                      Stopping the codespace shuts down the VM and disconnects active remote-control sessions.
                    </p>
                    <div className="confirm-actions">
                      <button
                        type="button"
                        className="btn btn-danger-solid"
                        disabled={isBusy}
                        onClick={() => doAction("stop")}
                      >
                        Confirm stop
                      </button>
                      <button
                        type="button"
                        className="btn btn-secondary"
                        disabled={isBusy}
                        onClick={() => setConfirmStop(false)}
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                )}

                {justStarted && (
                  <div className="notice-box" role="status" aria-live="polite">
                    Boot workflow dispatched. Wait 2 to 3 minutes, then check Antigravity Hub or GitHub Actions on{" "}
                    <span className="inline-code">antigravity-devbox</span> if the node stays offline.
                  </div>
                )}
              </>
            )}

            {error && (
              <div className="error-box" role="alert">
                <p className="error-text">{error}</p>
                <button type="button" className="btn btn-secondary" onClick={() => fetchStatus(true)}>
                  Retry check
                </button>
              </div>
            )}
          </section>

          <aside className="panel" aria-labelledby="hub-heading">
            <div className="panel-head">
              <h2 id="hub-heading" className="panel-title">
                Remote boot sequence
              </h2>
            </div>

            <div className="schematic-well">
              <svg
                className="schematic-svg"
                viewBox="0 0 340 164"
                role="img"
                aria-label="Three-step boot flow: Wake Codespace VM, run SSH boot-agy workflow, then connect in Antigravity Hub"
              >
                <line x1="28" y1="36" x2="28" y2="128" stroke="#38414f" strokeWidth="1.5" />

                <rect x="16" y="16" width="24" height="24" rx="4" fill="#15181d" stroke="#4ec38e" strokeWidth="1.5" />
                <text x="28" y="32" textAnchor="middle" fill="#4ec38e" fontSize="11" fontFamily="monospace">
                  1
                </text>
                <text x="52" y="26" fill="#eceff4" fontSize="12" fontWeight="600" fontFamily="sans-serif">
                  Wake Codespace VM
                </text>
                <text x="52" y="42" fill="#9aa5b4" fontSize="10.5" fontFamily="monospace">
                  POST /api/control start
                </text>

                <rect x="16" y="70" width="24" height="24" rx="4" fill="#15181d" stroke="#38414f" strokeWidth="1.5" />
                <text x="28" y="86" textAnchor="middle" fill="#eceff4" fontSize="11" fontFamily="monospace">
                  2
                </text>
                <text x="52" y="80" fill="#eceff4" fontSize="12" fontWeight="600" fontFamily="sans-serif">
                  GitHub Actions SSH boot
                </text>
                <text x="52" y="96" fill="#9aa5b4" fontSize="10.5" fontFamily="monospace">
                  agy remote-control start
                </text>

                <rect x="16" y="124" width="24" height="24" rx="4" fill="#15181d" stroke="#38414f" strokeWidth="1.5" />
                <text x="28" y="140" textAnchor="middle" fill="#eceff4" fontSize="11" fontFamily="monospace">
                  3
                </text>
                <text x="52" y="134" fill="#eceff4" fontSize="12" fontWeight="600" fontFamily="sans-serif">
                  Connect on Antigravity Hub
                </text>
                <text x="52" y="150" fill="#9aa5b4" fontSize="10.5" fontFamily="monospace">
                  Select codespace-cloudbox
                </text>
              </svg>
            </div>

            <p className="hub-copy">
              After starting, wait 2 to 3 minutes while GitHub Actions runs{" "}
              <code className="inline-code">agy remote-control start</code>. You do not need to open the Codespace tab in
              your browser.
            </p>

            <div className="hub-actions">
              <a
                href="https://antigravity.google.com"
                target="_blank"
                rel="noreferrer"
                className="btn btn-secondary"
              >
                Open Antigravity Hub
                <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                  <path
                    d="M6 3.5H12.5V10M12.2 3.8L3.8 12.2"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </a>

              {status?.web_url && isRunning && (
                <a
                  href={status.web_url}
                  target="_blank"
                  rel="noreferrer"
                  className="btn btn-ghost"
                >
                  Debug in browser
                </a>
              )}
            </div>
          </aside>
        </div>
      </main>

      <footer className="footer">
        <div className="footer-inner">
          <span>Status polls automatically every 8 seconds.</span>
          <span>D’Verse Infrastructure Console</span>
        </div>
      </footer>
    </div>
  );
}
