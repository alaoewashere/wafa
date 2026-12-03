"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import type { IScannerControls } from "@zxing/browser";
import { Camera, CameraOff } from "lucide-react";
import { useLanguage } from "./language";
import { customerStampPath } from "@/lib/scan-qr";

export function CameraScanner({ appUrl }: { appUrl: string }) {
  const { t } = useLanguage();
  const router = useRouter();
  const video = useRef<HTMLVideoElement>(null);
  const controls = useRef<IScannerControls | null>(null);
  const generation = useRef(0);
  const matched = useRef(false);
  const [running, setRunning] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(
    () => () => {
      generation.current += 1;
      controls.current?.stop();
    },
    [],
  );

  function stop() {
    generation.current += 1;
    controls.current?.stop();
    controls.current = null;
    setRunning(false);
    setMessage("");
  }

  async function start() {
    if (running) return;
    if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia) {
      setMessage(t("الكاميرا تحتاج رابط HTTPS ومتصفحاً يدعمها."));
      return;
    }
    const current = ++generation.current;
    matched.current = false;
    setRunning(true);
    setMessage(t("جارٍ فتح الكاميرا…"));
    try {
      const { BrowserQRCodeReader } = await import("@zxing/browser");
      if (current !== generation.current || !video.current) return;
      const reader = new BrowserQRCodeReader();
      const camera = await reader.decodeFromConstraints(
        { video: { facingMode: { ideal: "environment" } }, audio: false },
        video.current,
        (result, _error, activeControls) => {
          if (!result || current !== generation.current || matched.current)
            return;
          const allowedOrigins = [window.location.origin];
          try {
            allowedOrigins.push(new URL(appUrl).origin);
          } catch {
            // The current app origin still works when APP_URL is unavailable.
          }
          const path = customerStampPath(result.getText(), allowedOrigins);
          if (!path) {
            setMessage(t("امسح رمز الزبون الشخصي من بطاقة وفا."));
            return;
          }
          matched.current = true;
          activeControls.stop();
          controls.current = null;
          router.push(path);
        },
      );
      if (current !== generation.current || matched.current) {
        camera.stop();
      } else {
        controls.current = camera;
        setMessage(t("وجّه الكاميرا نحو رمز الزبون الشخصي."));
      }
    } catch {
      if (current === generation.current) {
        setRunning(false);
        setMessage(
          t("تعذّر فتح الكاميرا. اسمح باستخدامها أو امسح الرمز بكاميرا الهاتف."),
        );
      }
    }
  }

  return (
    <div className="camera-scanner">
      <div className="camera-preview">
        <video
          ref={video}
          muted
          playsInline
          aria-label={t("معاينة الكاميرا")}
        />
        {!running && <Camera size={42} aria-hidden="true" />}
      </div>
      <p role="status" aria-live="polite">
        {message ||
          t("افتح الكاميرا ثم امسح رمز الزبون من بطاقته أو Apple Wallet.")}
      </p>
      <div className="actions">
        <button
          type="button"
          className="primary"
          onClick={start}
          disabled={running}
        >
          <Camera size={18} /> {t("افتح الكاميرا")}
        </button>
        {running && (
          <button type="button" className="secondary" onClick={stop}>
            <CameraOff size={18} /> {t("أوقف الكاميرا")}
          </button>
        )}
      </div>
    </div>
  );
}
