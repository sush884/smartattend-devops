import React, { useEffect, useRef, useState } from "react";
import { Html5Qrcode } from "html5-qrcode";
import { Camera, CameraOff, CheckCircle2, QrCode } from "lucide-react";
import { DashboardLayout } from "../../layouts/DashboardLayout";
import { api, getErrorMessage } from "../../services/api";

export function QrScannerPage() {
  const [payloadText, setPayloadText] = useState("");
  const [scanning, setScanning] = useState(false);
  const [cameraError, setCameraError] = useState("");
  const [resultMsg, setResultMsg] = useState("");
  const [submitError, setSubmitError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const scannerRef = useRef<Html5Qrcode | null>(null);

  const submitAttendancePayload = async (rawPayload: string) => {
    setSubmitError("");
    setResultMsg("");
    setSubmitting(true);
    try {
      const parsed = JSON.parse(rawPayload.trim()) as { sessionId?: string; token?: string };
      if (!parsed.sessionId || !parsed.token) {
        throw new Error("QR payload must contain sessionId and token");
      }
      const res = await api.post("/attendance/mark", {
        sessionId: parsed.sessionId,
        token: parsed.token
      });
      const rec = res.data.data;
      setResultMsg(
        `Attendance marked PRESENT for ${rec.subject?.code ?? ""} (${rec.session?.title ?? ""}) at ${new Date(rec.markedAt).toLocaleTimeString()}`
      );
      setPayloadText("");
    } catch (err) {
      if (err instanceof SyntaxError) {
        setSubmitError("Invalid QR payload format. Expected JSON with sessionId and token.");
      } else {
        setSubmitError(getErrorMessage(err, "Failed to mark attendance"));
      }
    } finally {
      setSubmitting(false);
    }
  };

  const stopCamera = async () => {
    if (scannerRef.current) {
      try {
        await scannerRef.current.stop();
        scannerRef.current.clear();
      } catch {
        // ignore cleanup error
      }
      scannerRef.current = null;
    }
    setScanning(false);
  };

  const startCamera = async () => {
    setCameraError("");
    try {
      const scanner = new Html5Qrcode("qr-reader-region");
      scannerRef.current = scanner;
      setScanning(true);
      await scanner.start(
        { facingMode: "environment" },
        { fps: 10, qrbox: { width: 240, height: 240 } },
        async (decodedText) => {
          setPayloadText(decodedText);
          await stopCamera();
          await submitAttendancePayload(decodedText);
        },
        () => {
          // ignore per-frame decode misses
        }
      );
    } catch {
      setCameraError(
        "Camera access unavailable or denied. You can paste the QR payload JSON below to submit attendance."
      );
      setScanning(false);
    }
  };

  useEffect(() => {
    return () => {
      if (scannerRef.current) {
        void scannerRef.current.stop().catch(() => {});
      }
    };
  }, []);

  const handleManualForm = async (e: React.FormEvent) => {
    e.preventDefault();
    await submitAttendancePayload(payloadText);
  };

  return (
    <DashboardLayout title="QR Attendance Scanner">
      <div className="max-w-2xl mx-auto space-y-6">
        <div className="card-surface p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-blue-600 to-violet-600 text-white flex items-center justify-center">
                <QrCode className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-base font-bold">Scan Classroom QR Code</h2>
                <p className="text-xs text-slate-500">
                  Use your device camera or paste the session QR payload
                </p>
              </div>
            </div>
            {!scanning ? (
              <button
                type="button"
                onClick={startCamera}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 text-white text-xs font-semibold"
              >
                <Camera className="h-4 w-4" />
                <span>Start Camera</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={stopCamera}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-rose-600 text-white text-xs font-semibold"
              >
                <CameraOff className="h-4 w-4" />
                <span>Stop Camera</span>
              </button>
            )}
          </div>

          <div
            id="qr-reader-region"
            className="w-full min-h-[220px] rounded-2xl border-2 border-dashed border-slate-200 dark:border-slate-700 flex items-center justify-center overflow-hidden bg-slate-50 dark:bg-slate-950"
          >
            {!scanning && (
              <p className="text-xs text-slate-400 px-4 text-center">
                Camera preview will appear here when started.
              </p>
            )}
          </div>

          {cameraError && (
            <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-xs text-amber-800 dark:text-amber-300">
              {cameraError}
            </div>
          )}

          {resultMsg && (
            <div className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 flex items-center gap-2.5 text-sm text-emerald-800 dark:text-emerald-300">
              <CheckCircle2 className="h-5 w-5 shrink-0" />
              <span>{resultMsg}</span>
            </div>
          )}

          {submitError && (
            <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-sm text-rose-700 dark:text-rose-300">
              {submitError}
            </div>
          )}

          <form onSubmit={handleManualForm} className="space-y-3 pt-2 border-t border-slate-100 dark:border-slate-800">
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500">
              QR Payload JSON (Camera Fallback)
            </label>
            <textarea
              rows={3}
              required
              value={payloadText}
              onChange={(e) => setPayloadText(e.target.value)}
              placeholder='{"sessionId":"...","token":"..."}'
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs font-mono"
            />
            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 text-white text-sm font-semibold disabled:opacity-50"
            >
              {submitting ? "Submitting..." : "Submit Attendance Token"}
            </button>
          </form>
        </div>
      </div>
    </DashboardLayout>
  );
}
