"use client";

import { useRef, useState } from "react";
import { X, ArrowLeft, ArrowRight, CalendarDays, Image as ImageIcon, CheckCircle2, ZoomIn } from "lucide-react";
import { createEventAction } from "@/app/actions";

export function CreateEventModal() {
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState(1);
  const [bannerUrl, setBannerUrl] = useState("");
  const [bannerName, setBannerName] = useState("");
  const [imageSize, setImageSize] = useState({ width: 0, height: 0 });
  const [x, setX] = useState(50);
  const [y, setY] = useState(50);
  const [zoom, setZoom] = useState(1);
  const [title, setTitle] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const bypassRef = useRef(false);

  function close() {
    if (submitting) return;
    if (bannerUrl) URL.revokeObjectURL(bannerUrl);
    setOpen(false);
    setStep(1);
    setBannerUrl("");
    setBannerName("");
    setImageSize({ width: 0, height: 0 });
    setX(50);
    setY(50);
    setZoom(1);
    setTitle("");
    setError("");
  }

  function chooseBanner(file?: File) {
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setError("Choose a JPG, PNG or WebP image.");
      return;
    }
    if (file.size > 15 * 1024 * 1024) {
      setError("Banner must be 15 MB or smaller.");
      return;
    }
    if (bannerUrl) URL.revokeObjectURL(bannerUrl);
    setBannerUrl(URL.createObjectURL(file));
    setBannerName(file.name);
    setImageSize({ width: 0, height: 0 });
    setX(50);
    setY(50);
    setZoom(1);
    setError("");
  }

  function cropStyle() {
    if (!imageSize.width || !imageSize.height) return {};
    const width = 1920;
    const height = 1080;
    const scale = Math.max(width / imageSize.width, height / imageSize.height) * zoom;
    const drawWidth = imageSize.width * scale;
    const drawHeight = imageSize.height * scale;

    return {
      position: "absolute" as const,
      width: `${drawWidth / width * 100}%`,
      height: `${drawHeight / height * 100}%`,
      maxWidth: "none",
      maxHeight: "none",
      left: `${-((drawWidth - width) * x / 100) / width * 100}%`,
      top: `${-((drawHeight - height) * y / 100) / height * 100}%`,
      objectFit: "fill" as const,
      display: "block",
    };
  }

  async function prepareAndSubmit() {
    if (submitting) return;
    const form = formRef.current;
    if (!form) return;

    const titleInput = form.querySelector<HTMLInputElement>('input[name="title"]');
    if (!titleInput?.reportValidity()) {
      setStep(1);
      return;
    }

    setSubmitting(true);
    setError("");

    try {
      const file = fileRef.current?.files?.[0];

      if (file && bannerUrl) {
        const image = new Image();
        image.src = bannerUrl;
        await new Promise<void>((resolve, reject) => {
          image.onload = () => resolve();
          image.onerror = () => reject(new Error("Could not read the banner image."));
        });

        const width = 1920;
        const height = 1080;
        const scale = Math.max(width / image.naturalWidth, height / image.naturalHeight) * zoom;
        const drawWidth = image.naturalWidth * scale;
        const drawHeight = image.naturalHeight * scale;
        const offsetX = -(drawWidth - width) * x / 100;
        const offsetY = -(drawHeight - height) * y / 100;

        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const context = canvas.getContext("2d");
        if (!context) throw new Error("Could not prepare the banner crop.");

        context.drawImage(image, offsetX, offsetY, drawWidth, drawHeight);

        const blob = await new Promise<Blob>((resolve, reject) => {
          canvas.toBlob(
            result => result ? resolve(result) : reject(new Error("Could not export the banner crop.")),
            "image/webp",
            0.88
          );
        });

        const croppedFile = new File([blob], "event-banner.webp", { type: "image/webp" });
        const transfer = new DataTransfer();
        transfer.items.add(croppedFile);
        if (fileRef.current) fileRef.current.files = transfer.files;
      }

      // Allow the next submit event through to the server action exactly once.
      bypassRef.current = true;
      form.requestSubmit();
    } catch (err) {
      bypassRef.current = false;
      setError(err instanceof Error ? err.message : "Could not prepare the event.");
      setSubmitting(false);
    }
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    if (bypassRef.current) {
      bypassRef.current = false;
      return;
    }
    event.preventDefault();
    void prepareAndSubmit();
  }

  return (
    <>
      <button className="button button-gold" type="button" onClick={() => setOpen(true)}>
        + Create event
      </button>

      {open && (
        <div className="create-modal-overlay" onMouseDown={e => {
          if (e.target === e.currentTarget) close();
        }}>
          <section className="create-modal" role="dialog" aria-modal="true" aria-labelledby="create-event-title">
            <button className="create-modal-close" type="button" onClick={close} disabled={submitting} aria-label="Close">
              <X size={19}/>
            </button>

            <div className="create-modal-heading">
              <p className="eyebrow">EVENT MANAGEMENT · NEW EVENT</p>
              <h2 id="create-event-title">Create your event</h2>
              <p className="muted small">Build a beautiful private gallery for your celebration.</p>
            </div>

            <div className="create-modal-steps">
              {["Event details", "Event banner", "Review & create"].map((label, i) => (
                <div className={`create-modal-step ${step === i + 1 ? "active" : step > i + 1 ? "done" : ""}`} key={label}>
                  <span>{step > i + 1 ? <CheckCircle2 size={15}/> : i + 1}</span>
                  <small>{label}</small>
                </div>
              ))}
            </div>

            <form ref={formRef} action={createEventAction} onSubmit={handleSubmit} className="create-modal-form">
              <div hidden={step !== 1} className="create-modal-content">
                <div className="create-modal-icon"><CalendarDays size={22}/></div>
                <h3>Event details</h3>
                <p className="muted small">Give this celebration its identity.</p>

                <label>Event title
                  <input name="title" value={title} onChange={e => setTitle(e.target.value)} placeholder="e.g. Aditi & Rahul" required minLength={2} maxLength={100}/>
                </label>
                <div className="form-row">
                  <label>Event date
                    <input name="event_date" type="date"/>
                  </label>
                  <label>Venue
                    <input name="venue" placeholder="City or venue name"/>
                  </label>
                </div>
                <label>Description
                  <textarea name="description" rows={3} placeholder="A short description for guests"/>
                </label>
              </div>

              <div hidden={step !== 2} className="create-modal-content">
                <div className="create-modal-icon"><ImageIcon size={22}/></div>
                <h3>Choose and crop your event banner</h3>
                <p className="muted small">Adjust the image exactly as it should appear across the gallery.</p>

                <input
                  ref={fileRef}
                  type="file"
                  name="banner"
                  accept="image/jpeg,image/png,image/webp"
                  hidden
                  onChange={e => chooseBanner(e.target.files?.[0])}
                />

                {bannerUrl ? (
                  <div style={{aspectRatio:"16/9",position:"relative",overflow:"hidden",width:"100%",background:"#080808"}}>
                    <img
                      src={bannerUrl}
                      alt="Live event banner crop preview"
                      onLoad={e => setImageSize({
                        width:e.currentTarget.naturalWidth,
                        height:e.currentTarget.naturalHeight
                      })}
                      style={cropStyle()}
                    />
                  </div>
                ) : (
                  <button type="button" className="create-modal-preview" onClick={() => fileRef.current?.click()}>
                    <ImageIcon size={34}/>
                    <strong>Choose event banner</strong>
                    <span>Click to select JPG, PNG or WebP · Maximum 15 MB</span>
                  </button>
                )}

                {bannerUrl && (
                  <>
                    <p className="muted small">{bannerName}</p>
                    <div className="event-banner-controls">
                      <label>Horizontal position
                        <input type="range" min="0" max="100" value={x} onChange={e => setX(Number(e.target.value))}/>
                      </label>
                      <label>Vertical position
                        <input type="range" min="0" max="100" value={y} onChange={e => setY(Number(e.target.value))}/>
                      </label>
                      <label>
                        <span><ZoomIn size={13}/> Zoom · {zoom.toFixed(2)}×</span>
                        <input type="range" min="1" max="2.5" step="0.05" value={zoom} onChange={e => setZoom(Number(e.target.value))}/>
                      </label>
                    </div>
                    <button type="button" className="button button-quiet" onClick={() => fileRef.current?.click()}>
                      Choose / replace image
                    </button>
                  </>
                )}
                <p className="hint">The saved image uses the exact same crop shown in this preview.</p>
              </div>

              <div hidden={step !== 3} className="create-modal-content">
                <div className="create-modal-icon"><CheckCircle2 size={22}/></div>
                <h3>Review before creating</h3>
                <p className="muted small">Nothing is created until you confirm below.</p>
                <div className="create-modal-summary">
                  <div><strong>Event details</strong><span>Title: {title || "Not entered"}</span></div>
                  <div><strong>Event banner</strong><span>{bannerUrl ? `${bannerName} · cropped to 16:9` : "No banner selected. You can add one later."}</span></div>
                  <div><strong>Gallery privacy</strong><span>The event starts as a private draft. You control when it is ready to share.</span></div>
                </div>
              </div>

              {error && <p role="alert" className="upload-message">{error}</p>}

              <div className="create-modal-footer">
                <button type="button" className="button button-quiet" disabled={submitting} onClick={() => step === 1 ? close() : setStep(step - 1)}>
                  <ArrowLeft size={15}/> {step === 1 ? "Cancel" : "Back"}
                </button>
                {step < 3 ? (
                  <button type="button" className="button button-gold" onClick={() => {
                    if (step === 1) {
                      const input = formRef.current?.querySelector<HTMLInputElement>('input[name="title"]');
                      if (!input?.reportValidity()) return;
                    }
                    setError("");
                    setStep(step + 1);
                  }}>
                    Continue <ArrowRight size={15}/>
                  </button>
                ) : (
                  <button type="button" className="button button-gold" disabled={submitting} onClick={() => void prepareAndSubmit()}>
                    {submitting ? "Creating…" : "Confirm & create event"} <ArrowRight size={15}/>
                  </button>
                )}
              </div>
            </form>
          </section>
        </div>
      )}
    </>
  );
}
