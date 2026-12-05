"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { CodespaceStatus, StatusTone } from "../types";
import {
  AlertCircleIcon,
  CheckCircleIcon,
  CheckIcon,
  ClockIcon,
  CopyIcon,
  ExternalLinkIcon,
  PauseIcon,
  PlayIcon,
  PowerOffIcon,
  RefreshIcon,
  StopIcon,
} from "./Icons";
import { StatusSkeleton } from "./StatusSkeleton";
import { StopConfirmDialog } from "./StopConfirmDialog";

const POLL_INTERVAL_SEC = 8;

const RUNNING_STATES = new Set(["Available", "Running"]);
const PENDING_STATES = new Set([
  "Starting",
  "ShuttingDown",
  "Queued",
  "Provisioning",
  "Rebuilding",
  "Updating",
  "Awaiting",
]);
const STOPPED_STATES = new Set(["Shutdown", "Stopped", "None", "Archived"]);

function getStatusTone(state: string): StatusTone {
  if (RUNNING_STATES.has(state)) return "running";
  if (PENDING_STATES.has(state)) return "pending";
  if (STOPPED_STATES.has(state)) return "stopped";
  return "pending";
}

function getStatusLabel(state: string, exists: boolean): string {
  if (!exists || state === "None") return "Not created";
  if (state === "Available") return "Running";
  if (state === "Shutdown") return "Stopped";
  if (state === "ShuttingDown") return "Shutting down";
  return state;
}

function formatLastUsed(iso?: string): string {
  if (!iso) return "Never";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat(undefined, {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

function formatDuration(totalSeconds: number): string {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export function CodespaceConsole() {
  const [status, setStatus] = useState<CodespaceStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [actionLoading, setActionLoading] = useState<"start" | "stop" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [needsSecret, setNeedsSecret] = useState(false);
  const [controlSecret, setControlSecret] = useState("");
  const [secretDraft, setSecretDraft] = useState("");
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [secondsToPoll, setSecondsToPoll] = useState(POLL_INTERVAL_SEC);
  const [bootStartedAt, setBootStartedAt] = useState<number | null>(null);
  const [bootElapsedSec, setBootElapsedSec] = useState(0);
  const [copiedName, setCopiedName] = useState(false);
  const [stopDialogOpen, setStopDialogOpen] = useState(false);
  const [announcement, setAnnouncement] = useState("");

  const secretRef = useRef(controlSecret);
  secretRef.current = controlSecret;

  const fetchStatus = useCallback(async (opts?: { manual?: boolean; secretOverride?: string }) => {
    const manual = opts?.manual ?? false;
    const activeSecret = opts?.secretOverride ?? secretRef.current;

    if (manual) setRefreshing(true);

    try {
      const headers: HeadersInit = {};
      if (activeSecret) {
        headers["x-control-secret"] = activeSecret;
      }

      const res = await fetch("/api/status", { headers, cache: "no-store" });
      const data = await res.json().catch(() => ({}));

      if (res.status === 401) {
        setNeedsSecret(true);
        setError("Access secret required to read codespace status.");
        return;
      }

      if (!res.ok) {
        throw new Error(data.error || "Unable to fetch codespace status.");
      }

      setNeedsSecret(false);
      setError(null);
      setStatus(data as CodespaceStatus);
      setSecondsToPoll(POLL_INTERVAL_SEC);
      if (manual) {
        setAnnouncement(`Status refreshed: ${getStatusLabel(data.state, data.exists)}.`);
      }
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : "Unable to connect to status service. Check your connection and retry.";
      setError(message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  // Initial load
  useEffect(() => {
    fetchStatus();
  }, [fetchStatus]);

  // Auto-refresh timer with visible pause control (WCAG 2.2.2)
  useEffect(() => {
    if (!autoRefresh || needsSecret) return;

    const tick = setInterval(() => {
      setSecondsToPoll((prev) => {
        if (prev <= 1) {
          fetchStatus();
          return POLL_INTERVAL_SEC;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(tick);
  }, [autoRefresh, needsSecret, fetchStatus]);

  // Boot elapsed timer after starting
  useEffect(() => {
    if (bootStartedAt === null) {
      setBootElapsedSec(0);
      return;
    }

    const tick = setInterval(() => {
      setBootElapsedSec(Math.floor((Date.now() - bootStartedAt) / 1000));
    }, 1000);

    return () => clearInterval(tick);
  }, [bootStartedAt]);

  async function runControlAction(action: "start" | "stop") {
    setActionLoading(action);
    setError(null);

    try {
      const headers: HeadersInit = { "Content-Type": "application/json" };
      if (secretRef.current) {
        headers["x-control-secret"] = secretRef.current;
      }

      const res = await fetch("/api/control", {
        method: "POST",
        headers,
        body: JSON.stringify({ action }),
      });
      const data = await res.json().catch(() => ({}));

      if (res.status === 401) {
        setNeedsSecret(true);
        setError("Access secret required to control this codespace.");
        return;
      }

      if (!res.ok) {
        throw new Error(data.error || `Unable to ${action} codespace.`);
      }

      if (action === "start") {
        setBootStartedAt(Date.now());
        setAnnouncement("Codespace start requested and AGY boot workflow dispatched.");
      } else {
        setBootStartedAt(null);
        setStopDialogOpen(false);
        setAnnouncement("Codespace stop requested.");
      }

      setTimeout(() => {
        fetchStatus();
      }, 1500);
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : `Unable to ${action} codespace. Try again.`;
      setError(message);
    } finally {
      setActionLoading(null);
    }
  }

  async function handleCopyName() {
    if (!status?.name) return;
    try {
      await navigator.clipboard.writeText(status.name);
      setCopiedName(true);
      setAnnouncement("Codespace name copied to clipboard.");
      setTimeout(() => setCopiedName(false), 1800);
    } catch {
      setError("Unable to copy codespace name to clipboard.");
    }
  }

  function handleSecretSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = secretDraft.trim();
    if (!trimmed) {
      setError("Enter the control secret to unlock this panel.");
      return;
    }
    setControlSecret(trimmed);
    fetchStatus({ manual: true, secretOverride: trimmed });
  }

  const rawState = status?.state || "Unknown";
  const exists = status?.exists ?? false;
  const tone = getStatusTone(rawState);
  const label = getStatusLabel(rawState, exists);
  const isRunningOrStarting = ["Available", "Running", "Starting"].includes(rawState);
  const isStopped = ["Shutdown", "Stopped", "None"].includes(rawState);
  const isBusy = actionLoading !== null;

  return (
    <>
      <a href="#main-console" className="skip-link">
        Skip to controls
      </a>

      {/* Stable polite live region for screen-reader status updates */}
      <div role="status" aria-live="polite" className="sr-only">
        {announcement}
      </div>

      <div className="app-shell">
        <main id="main-console" className="console-frame">
          <header className="console-header">
            <div className="header-identity">
              <h1 className="console-title">Antigravity Codespace</h1>
              <p className="repo-slug">Dcode9/antigravity-devbox</p>
            </div>

            <div className="header-controls">
              <button
                type="button"
                className="btn-icon"
                onClick={() => {
                  setAutoRefresh((prev) => {
                    const next = !prev;
                    setAnnouncement(
                      next ? "Auto-refresh resumed." : "Auto-refresh paused."
                    );
                    return next;
                  });
                }}
                aria-pressed={!autoRefresh}
                aria-label={autoRefresh ? "Pause auto-refresh" : "Resume auto-refresh"}
                data-haptic="select"
              >
                {autoRefresh ? <PauseIcon /> : <PlayIcon />}
                <span>{autoRefresh ? "Pause" : "Resume"}</span>
              </button>

              <button
                type="button"
                className="btn-icon"
                disabled={refreshing || loading}
                onClick={() => fetchStatus({ manual: true })}
                aria-label="Refresh codespace status"
                data-haptic="tap"
              >
                <RefreshIcon className={refreshing ? "icon-spinning" : undefined} />
              </button>
            </div>
          </header>

          <section className="console-section" aria-label="Instance status and power controls">
            {loading ? (
              <StatusSkeleton />
            ) : (
              <>
                <div className="status-row">
                  <span className="status-badge" data-tone={tone}>
                    {tone === "running" && <CheckCircleIcon />}
                    {tone === "pending" && <ClockIcon />}
                    {tone === "stopped" && <PowerOffIcon />}
                    <span>{label}</span>
                  </span>

                  <span className="poll-meta">
                    {autoRefresh && !needsSecret
                      ? `Sync in ${secondsToPoll}s`
                      : "Auto-sync paused"}
                  </span>
                </div>

                {exists ? (
                  <dl className="meta-list">
                    {status?.name && (
                      <div className="meta-item meta-item-wide">
                        <dt className="meta-label">Instance</dt>
                        <dd className="meta-value-row">
                          <span className="meta-value">{status.name}</span>
                          <button
                            type="button"
                            className="btn-copy"
                            onClick={handleCopyName}
                            aria-label={
                              copiedName
                                ? "Codespace name copied"
                                : "Copy codespace name"
                            }
                            data-haptic="select"
                          >
                            {copiedName ? <CheckIcon /> : <CopyIcon />}
                          </button>
                        </dd>
                      </div>
                    )}

                    <div className="meta-item">
                      <dt className="meta-label">Machine</dt>
                      <dd className="meta-value">
                        {status?.machine || "Default"}
                      </dd>
                    </div>

                    <div className="meta-item">
                      <dt className="meta-label">Last used</dt>
                      <dd className="meta-value">
                        {formatLastUsed(status?.last_used)}
                      </dd>
                    </div>
                  </dl>
                ) : (
                  <div className="empty-state">
                    <p className="empty-state-title">No codespace provisioned yet</p>
                    <p className="empty-state-body">
                      Selecting Start codespace creates a new VM for{" "}
                      <code className="inline-code">Dcode9/antigravity-devbox</code>{" "}
                      and dispatches the AGY remote-control boot workflow.
                    </p>
                  </div>
                )}

                <div className="action-bar">
                  <button
                    type="button"
                    className="btn btn-primary btn-with-icon"
                    disabled={isBusy || isRunningOrStarting || needsSecret}
                    onClick={() => runControlAction("start")}
                    data-haptic="success"
                  >
                    <PlayIcon />
                    <span>
                      {actionLoading === "start"
                        ? "Starting…"
                        : exists
                          ? "Start codespace"
                          : "Create & start"}
                    </span>
                  </button>

                  <button
                    type="button"
                    className="btn btn-danger-outline btn-with-icon"
                    disabled={isBusy || isStopped || needsSecret}
                    onClick={() => setStopDialogOpen(true)}
                    data-haptic="warn"
                  >
                    <StopIcon />
                    <span>
                      {actionLoading === "stop" ? "Stopping…" : "Stop codespace"}
                    </span>
                  </button>
                </div>

                {bootStartedAt !== null && (
                  <div className="boot-banner" role="status">
                    <p className="boot-banner-text">
                      Boot workflow running. Check GitHub Actions on{" "}
                      <code className="inline-code">antigravity-devbox</code> if
                      the Hub stays empty after 3 minutes.
                    </p>
                    <span className="boot-timer" aria-label="Elapsed boot time">
                      {formatDuration(bootElapsedSec)}
                    </span>
                  </div>
                )}

                {error && (
                  <div className="error-panel" role="alert">
                    <div className="error-header">
                      <AlertCircleIcon style={{ flexShrink: 0, marginTop: 2 }} />
                      <p className="error-message">{error}</p>
                    </div>

                    {needsSecret ? (
                      <form className="auth-form" onSubmit={handleSecretSubmit}>
                        <label htmlFor="control-secret-input" className="field-label">
                          Control secret
                        </label>
                        <div className="auth-input-row">
                          <input
                            id="control-secret-input"
                            name="control-secret"
                            type="password"
                            autoComplete="current-password"
                            className="text-input"
                            value={secretDraft}
                            onChange={(e) => setSecretDraft(e.target.value)}
                            placeholder="Paste CONTROL_SECRET"
                          />
                          <button
                            type="submit"
                            className="btn btn-secondary"
                            data-haptic="tap"
                          >
                            Unlock
                          </button>
                        </div>
                      </form>
                    ) : (
                      <div className="error-actions">
                        <button
                          type="button"
                          className="btn btn-secondary"
                          onClick={() => fetchStatus({ manual: true })}
                          data-haptic="tap"
                        >
                          Retry status check
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </>
            )}
          </section>

          <section className="console-section" aria-labelledby="hub-heading">
            <h2 id="hub-heading" className="section-heading">
              Agent workspace
            </h2>
            <p className="section-description">
              After starting, wait 2–3 minutes while GitHub Actions runs{" "}
              <code className="inline-code">agy remote-control start</code> over
              SSH. Open Antigravity Hub and select{" "}
              <code className="inline-code">codespace-cloudbox</code> — no
              browser Codespace tab required.
            </p>

            <div className="hub-actions">
              <a
                href="https://antigravity.google.com"
                target="_blank"
                rel="noreferrer"
                className="btn btn-secondary"
                data-haptic="tap"
              >
                <span>Open Antigravity Hub</span>
                <ExternalLinkIcon />
              </a>

              {status?.web_url && isRunningOrStarting && (
                <a
                  href={status.web_url}
                  target="_blank"
                  rel="noreferrer"
                  className="text-link"
                  data-haptic="tap"
                >
                  <span>Open Codespace in browser</span>
                  <ExternalLinkIcon />
                </a>
              )}
            </div>
          </section>

          <footer className="console-footer">
            Start wakes the VM and triggers the SSH boot workflow for AGY remote
            control.
          </footer>
        </main>
      </div>

      <StopConfirmDialog
        open={stopDialogOpen}
        codespaceName={status?.name ?? null}
        pending={actionLoading === "stop"}
        onCancel={() => setStopDialogOpen(false)}
        onConfirm={() => runControlAction("stop")}
      />
    </>
  );
}
