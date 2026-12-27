"use client";
import { useState } from "react";
import { ScanFace, Search } from "lucide-react";

export function FaceSearch({ slug }: { slug: string }) {
  const [consent, setConsent] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [matches, setMatches] = useState<{ id: string; url: string; similarity: number }[]>([]);

  async function search() {
    if (!file || !consent) return;
    setBusy(true); setError(""); setMatches([]);
    try {
      const form = new FormData();
      form.set("selfie", file); form.set("consent", "yes"); form.set("slug", slug);
      const response = await fetch("/api/guest/face-search", { method: "POST", body: form, cache: "no-store" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Face search failed.");
      setMatches(data.matches ?? []);
      if (!data.matches?.length) setError("No close matches were found. Try a clearer, front-facing selfie with one person in the frame.");
    } catch (problem) {
      setError(problem instanceof Error ? problem.message : "Could not complete cloud face search.");
    } finally { setBusy(false); }
  }

  return <section className="face-search">
    <div>
      <p className="eyebrow">AI PHOTOGRAPH FINDER</p>
      <h2><ScanFace size={21}/> Find photographs featuring you</h2>
      <p className="muted small">Upload a clear selfie showing one person. Amazon Rekognition compares the largest detected face only with this event&apos;s private face collection. The gallery app does not save your selfie. Search is limited to 5 attempts per 10 minutes for each guest session.</p>
    </div>
    <div className="face-form">
      <input type="file" accept="image/jpeg,image/png,image/webp" onChange={event => setFile(event.target.files?.[0] ?? null)}/>
      <label className="consent-line">
        <input type="checkbox" checked={consent} onChange={event => setConsent(event.target.checked)}/>
        I have read the <a href="/privacy" target="_blank" rel="noreferrer">privacy notice</a> and agree to send this selfie showing me to Amazon Rekognition for this event search. I understand AWS processes the image and possible matches may not be exact.
      </label>
      <button className="button button-gold" disabled={!file || !consent || busy} onClick={() => void search()}><Search size={15}/>{busy ? "Searching securely…" : "Find my photographs"}</button>
    </div>
    {error && <p className="alert">{error}</p>}
    {matches.length > 0 && <div className="face-results"><strong>{matches.length} possible matches</strong><div className="face-result-grid">{matches.map(match => <a href={match.url} target="_blank" rel="noreferrer" key={match.id}><img src={match.url} alt="Possible photo match"/><span>Possible match · {Math.round(match.similarity)}%</span></a>)}</div></div>}
  </section>;
}
