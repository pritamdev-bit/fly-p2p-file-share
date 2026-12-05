import { useEffect, useState } from "react";
import { copyText, fetchDiagnostics } from "../api";
import type { DiagnosticsInfo } from "../api";
import { AlertIcon, CheckIcon, CopyIcon } from "./icons";

interface Props {
  open: boolean;
  onClose: () => void;
}

/** Hostname without the trailing dot iroh relay URLs carry. */
function shortHost(url: string): string {
  try {
    return new URL(url).hostname.replace(/\.$/, "");
  } catch {
    return url;
  }
}

export default function Diagnostics({ open, onClose }: Props) {
  const [info, setInfo] = useState<DiagnosticsInfo | null>(null);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!open) return;
    setInfo(null);
    setError("");
    fetchDiagnostics()
      .then(setInfo)
      .catch((err: unknown) => {
        setError(err instanceof Error ? err.message : String(err));
      });
  }, [open]);

  if (!open) return null;

  async function handleCopy() {
    if (!info) return;
    const text = [
      `node: ${info.nodeId}`,
      `relay reachable: ${info.relayReachable ? "yes" : "no"}`,
      `udp reachable: ${info.udpReachable ? "yes" : "no"}`,
      `nat: ${info.natType}`,
      `home relay: ${info.homeRelay ? shortHost(info.homeRelay) : "none"}`,
      ...info.relays.map(
        (r) =>
          `relay ${shortHost(r.url)}: ${r.latencyMs == null ? "no answer" : `${r.latencyMs} ms`}${
            r.preferred ? " (preferred)" : ""
          }`,
      ),
    ].join("\n");
    try {
      await copyText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  }

  const preferredRelay = info?.relays.find((relay) => relay.preferred);
  const activeRelay = info?.relayReachable
    ? info.homeRelay
      ? shortHost(info.homeRelay)
      : preferredRelay
        ? shortHost(preferredRelay.url)
        : null
    : null;

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div
        className="card modal-card"
        role="dialog"
        aria-modal="true"
        aria-label="Diagnostics"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 className="card-title">Diagnostics</h2>
        <p className="card-sub">
          Safe to share with support. It never shows codes or file paths.
        </p>
        {info && (
          <div className="diag-list">
            <div className="diag-row">
              <span>Relay</span>
              <code>{info.relayReachable ? "Connected" : "Not reachable"}</code>
            </div>
            {activeRelay && (
              <div className="diag-row">
                <span>Using</span>
                <code>{activeRelay}</code>
              </div>
            )}
          </div>
        )}
        {info && (
          <details className="inspector">
            <summary className="inspector-summary">Technical details</summary>
            <div className="inspector-row">
              <span className="inspector-label">Node ID</span>
              <code className="inspector-code">{info.nodeId}</code>
            </div>
            <div className="inspector-row">
              <span className="inspector-label">NAT type</span>
              <span>{info.natType}</span>
            </div>
            {info.relays.length > 0 && (
              <>
                <div className="inspector-note">Relays</div>
                {info.relays.map((relay) => (
                  <div className="inspector-row" key={relay.url}>
                    <span className="inspector-label">
                      {shortHost(relay.url)}
                      {relay.preferred ? " · preferred" : ""}
                    </span>
                    <code className="inspector-code">
                      {relay.latencyMs == null
                        ? "no answer"
                        : `${relay.latencyMs} ms`}
                    </code>
                  </div>
                ))}
              </>
            )}
            {info.natType === "Not measured" && (
              <div className="inspector-note">
                UDP reachability is not measured. If you clicked Cancel on a
                firewall prompt, allow fly to get direct transfers.
              </div>
            )}
          </details>
        )}
        {info && !info.udpReachable && (
          <div className="banner banner-warn" role="note">
            <AlertIcon size={16} />
            <div>
              <strong>UDP reachability could not be confirmed.</strong> If your
              firewall asked about fly and you clicked Cancel, allow it to get
              direct transfers. Transfers still work through the relay.
              <details className="firewall-help">
                <summary>How to allow fly</summary>
                <ul>
                  <li>
                    <strong>Windows:</strong> Windows Security → Firewall &
                    network protection → Allow an app through firewall → Change
                    settings → allow <em>fly</em> on Private and Public.
                  </li>
                  <li>
                    <strong>macOS:</strong> System Settings → Network → Firewall
                    → Options → allow <em>fly</em>.
                  </li>
                  <li>
                    <strong>Linux:</strong> allow UDP 7823 (or the port shown in
                    Send) in your firewall. ufw:{" "}
                    <code>sudo ufw allow 7823/udp</code>; firewalld:{" "}
                    <code>
                      sudo firewall-cmd --add-port=7823/udp --permanent &&
                      sudo firewall-cmd --reload
                    </code>
                    .
                  </li>
                </ul>
              </details>
            </div>
          </div>
        )}
        {info && !info.relayReachable && (
          <div className="banner banner-warn" role="note">
            No relay is reachable. Check VPN, proxy, or firewall settings. If
            your system showed a network access prompt for fly, allow it.
            Without relay access, transfers outside your local network fail.
          </div>
        )}
        {error && (
          <div className="banner banner-error" role="alert">
            <AlertIcon size={16} />
            {error}
          </div>
        )}
        <div className="modal-actions">
          <button className="btn-ghost" onClick={onClose}>
            Close
          </button>
          <button className="btn-primary" onClick={handleCopy} disabled={!info}>
            {copied ? <CheckIcon size={16} /> : <CopyIcon size={16} />}
            {copied ? "Copied" : "Copy diagnostics"}
          </button>
        </div>
      </div>
    </div>
  );
}
