"use client";

import { useEffect, useRef, useState } from "react";

interface Props {
  onDetected: (code: string) => void;
  onClose: () => void;
}

/** Full-screen camera view that reads EAN/UPC barcodes (works on iPhone and Android). */
export default function BarcodeScanner({ onDetected, onClose }: Props) {
  const video = useRef<HTMLVideoElement>(null);
  const [error, setError] = useState("");
  const [manual, setManual] = useState("");

  useEffect(() => {
    let stop: (() => void) | undefined;
    let cancelled = false;
    (async () => {
      try {
        const [{ BrowserMultiFormatReader }, { BarcodeFormat, DecodeHintType }] = await Promise.all([
          import("@zxing/browser"),
          import("@zxing/library"),
        ]);
        const hints = new Map([
          [DecodeHintType.POSSIBLE_FORMATS, [BarcodeFormat.EAN_13, BarcodeFormat.EAN_8, BarcodeFormat.UPC_A, BarcodeFormat.UPC_E]],
        ]);
        const reader = new BrowserMultiFormatReader(hints);
        if (cancelled || !video.current) return;
        const controls = await reader.decodeFromConstraints(
          { video: { facingMode: "environment" } },
          video.current,
          (result) => {
            if (result) {
              controls.stop();
              onDetected(result.getText());
            }
          },
        );
        stop = () => controls.stop();
        if (cancelled) stop();
      } catch (e) {
        const denied = e instanceof DOMException && (e.name === "NotAllowedError" || e.name === "SecurityError");
        setError(
          denied
            ? "Geen toegang tot de camera. Sta het toe in je browser, of typ de barcode hieronder."
            : "De camera kon niet starten. Typ de barcode hieronder.",
        );
      }
    })();
    return () => {
      cancelled = true;
      stop?.();
    };
  }, [onDetected]);

  return (
    <div className="scanner" role="dialog" aria-label="Barcode scannen">
      <div className="scanner-box">
        <div className="woh">
          <b>Barcode scannen</b>
          <button className="link" onClick={onClose}>Sluiten</button>
        </div>
        {error ? (
          <div className="msg">{error}</div>
        ) : (
          <div className="viewfinder">
            <video ref={video} muted playsInline />
            <span className="aim" aria-hidden="true" />
          </div>
        )}
        <p className="mu small" style={{ margin: "8px 0" }}>Houd de streepjescode in het kader.</p>
        <form
          className="row"
          onSubmit={(e) => {
            e.preventDefault();
            const c = manual.replace(/\D/g, "");
            if (c.length >= 8) onDetected(c);
          }}
        >
          <input
            inputMode="numeric" placeholder="of typ de cijfers" value={manual} aria-label="barcode"
            onChange={(e) => setManual(e.target.value)} style={{ flex: 1 }}
          />
          <button className="btn">Zoek</button>
        </form>
      </div>
    </div>
  );
}
