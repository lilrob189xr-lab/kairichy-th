// Shared inline styles for the admin screens (no new CSS files or libraries).
import type { CSSProperties } from "react";

export const field: CSSProperties = {
  display: "block", width: "100%", padding: "12px", margin: "6px 0 16px",
  fontSize: 16, border: "1px solid #c9c2b0", borderRadius: 6, background: "#fff",
};

// The site theme uses light text on dark green: light panels set dark text explicitly.
export const INK = "#1d1d1b";

export const box: CSSProperties = { padding: 12, background: "#f4efe3", color: INK, borderRadius: 6 };

export const errorBox: CSSProperties = { padding: 12, background: "#fbe9e7", color: INK, border: "1px solid #e0a39a", borderRadius: 6 };

export const errText: CSSProperties = { color: "#ffb4a6", fontSize: 14, margin: "-10px 0 12px" };
