"use client";

import { useEffect, useRef, useState } from "react";
import QRCodeStyling from "qr-code-styling";
import { Copy, Download, MessageCircle } from "lucide-react";

export function QRShare({
  value,
  eventTitle,
}: {
  value: string;
  eventTitle: string;
}) {
  const mountRef = useRef<HTMLDivElement>(null);
  const [copied, setCopied] = useState(false);

  const message = `Hello! Your event gallery for ${eventTitle} is ready.
View and download your photographs here:
${value}

— Mahamaya Studio`;

  useEffect(() => {
    const qr = new QRCodeStyling({
      width: 220,
      height: 220,
      type: "canvas",
      data: value,
      margin: 24,
      qrOptions: { errorCorrectionLevel: "H" },
      dotsOptions: {
        type: "rounded",
        gradient: {
          type: "linear",
          rotation: 0,
          colorStops: [
            { offset: 0, color: "#6947A8" },
            { offset: 1, color: "#D52E48" },
          ],
        },
      },
      cornersSquareOptions: {
        type: "extra-rounded",
        color: "#6947A8",
      },
      cornersDotOptions: { type: "dot", color: "#D52E48" },
      backgroundOptions: { color: "#FFFFFF" },
    });

    mountRef.current?.replaceChildren();
    qr.append(mountRef.current!);

    return () => mountRef.current?.replaceChildren();
  }, [value]);

  async function copy(text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  }

  function download() {
    const canvas = mountRef.current?.querySelector("canvas");
    if (!canvas) {
      alert("QR is still loading. Please try again.");
      return;
    }

    const link = document.createElement("a");
    link.download = "mahamaya-gallery-qr.png";
    link.href = canvas.toDataURL("image/png");
    link.click();
  }

  function shareToWhatsApp() {
    window.open(
      `https://wa.me/?text=${encodeURIComponent(message)}`,
      "_blank",
      "noopener,noreferrer"
    );
  }

  return (
    <div className="qr-card">
      <div
        ref={mountRef}
        style={{
          width: "100%",
          maxWidth: 220,
          overflow: "hidden",
          aspectRatio: "1",
          margin: "0 auto",
          display: "grid",
          placeItems: "center",
        }}
      />

      <p className="hint">Scan to open this event's private gallery.</p>

      <div className="button-row">
        <button type="button" className="button button-quiet" onClick={download}>
          <Download size={14} /> Download QR
        </button>

        <button
          type="button"
          className="button button-quiet"
          onClick={() => copy(value)}
        >
          <Copy size={14} /> Copy link
        </button>
      </div>

      <button
        type="button"
        className="button button-quiet"
        onClick={() => copy(message)}
      >
        <Copy size={14} />
        {copied ? "Message copied" : "Copy message"}
      </button>

      <button
        type="button"
        className="button button-gold"
        onClick={shareToWhatsApp}
      >
        <MessageCircle size={14} />
        WhatsApp
      </button>
    </div>
  );
}
