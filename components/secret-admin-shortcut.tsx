"use client";

import { useEffect } from "react";

type EntryConfig = { enabled: boolean; mode: "shortcut" | "sequence"; value: string };

function normalizeKey(value: string) {
  if (value === " ") return "space";
  const key = value.trim().toLowerCase();
  if (["control", "ctrl"].includes(key)) return "ctrl";
  if (["meta", "cmd", "command"].includes(key)) return "meta";
  if (["option"].includes(key)) return "alt";
  if (["escape", "esc"].includes(key)) return "escape";
  return key;
}

function matchesShortcut(event: KeyboardEvent, value: string) {
  const parts = value.split("+").map(normalizeKey).filter(Boolean);
  const key = normalizeKey(event.key);
  const requiredKey = parts.find((part) => !["ctrl", "meta", "alt", "shift"].includes(part));
  if (!requiredKey || key !== requiredKey) return false;
  return parts.includes("ctrl") === event.ctrlKey
    && parts.includes("meta") === event.metaKey
    && parts.includes("alt") === event.altKey
    && parts.includes("shift") === event.shiftKey;
}

export function SecretAdminShortcut() {
  useEffect(() => {
    let config: EntryConfig = { enabled: true, mode: "shortcut", value: "Ctrl+Shift+M" };
    let buffer: string[] = [];
    let resetTimer: ReturnType<typeof setTimeout> | undefined;

    fetch("/api/studio/entry").then((response) => response.ok ? response.json() : null)
      .then((data: EntryConfig | null) => { if (data) config = data; })
      .catch(() => undefined);

    const onKeyDown = (event: KeyboardEvent) => {
      if (!config.enabled || !config.value.trim()) return;
      const target = event.target;
      if (target instanceof HTMLElement && (
        target.isContentEditable ||
        ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName)
      )) return;
      if (config.mode === "shortcut") {
        if (matchesShortcut(event, config.value)) {
          event.preventDefault();
          window.location.assign("/login");
        }
        return;
      }

      const expected = config.value.trim().toLowerCase().split(/\s+/).map(normalizeKey);
      const key = normalizeKey(event.key);
      if (["shift", "control", "alt", "meta"].includes(key)) return;
      buffer.push(key);
      if (buffer.length > expected.length) buffer = buffer.slice(-expected.length);
      if (resetTimer) clearTimeout(resetTimer);
      resetTimer = setTimeout(() => { buffer = []; }, 2200);
      if (buffer.join(" ") === expected.join(" ")) {
        event.preventDefault();
        buffer = [];
        window.location.assign("/login");
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      if (resetTimer) clearTimeout(resetTimer);
    };
  }, []);

  return null;
}
