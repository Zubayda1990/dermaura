import React from "react";
import { ThemeProvider as NextThemesProvider } from "next-themes";

/**
 * System-following theme provider. Uses next-themes with attribute="class"
 * so it toggles the existing `.dark` token block in src/index.css on the
 * <html> element. Defaults to "system" (follows prefers-color-scheme); the
 * Settings screen can override to Light/Dark/System (persisted by next-themes).
 */
export default function ThemeProvider({ children }) {
  return (
    <NextThemesProvider
      attribute="class"
      defaultTheme="system"
      enableSystem
      disableTransitionOnChange
    >
      {children}
    </NextThemesProvider>
  );
}