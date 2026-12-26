"use client";
import { QRCodeSVG } from "qrcode.react";
import { Copy } from "lucide-react";
import { useState } from "react";
export function QRShare({ value }: { value: string }) {
 const [copied,setCopied] = useState(false);
 async function copy() { try { await navigator.clipboard.writeText(value); setCopied(true); setTimeout(()=>setCopied(false),1800); } catch { setCopied(false); } }
 return <div className="qr-card"><QRCodeSVG value={value} size={150} level="H" includeMargin/><button type="button" className="button button-quiet" onClick={copy}><Copy size={14}/>{copied ? "Copied" : "Copy gallery link"}</button></div>;
}
