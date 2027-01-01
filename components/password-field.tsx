"use client";

import { useState } from "react";

export function PasswordField() {
  const [visible, setVisible] = useState(false);

  return (
    <div className="auth-password-wrap">
      <input
        id="owner-password"
        name="password"
        type={visible ? "text" : "password"}
        autoComplete="current-password"
        required
        placeholder="Enter your password"
      />

      <button
        type="button"
        className="auth-password-toggle"
        onClick={() => setVisible((value) => !value)}
        aria-label={visible ? "Hide password" : "Show password"}
      >
        {visible ? "HIDE" : "SHOW"}
      </button>
    </div>
  );
}
