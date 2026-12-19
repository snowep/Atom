"use client";

import { CssBaseline, ThemeProvider, createTheme } from "@mui/material";
import { useMemo, type ReactNode } from "react";

export default function Providers({ children }: { children: ReactNode }) {
  const theme = useMemo(() => createTheme({
    palette: {
      mode: "dark",
      background: { default: "#090b10", paper: "#11151d" },
      primary: { main: "#c7f36b", contrastText: "#11150b" },
      secondary: { main: "#8d9bad" },
      text: { primary: "#eef2f6", secondary: "#8d98a8" },
      divider: "rgba(188, 202, 220, 0.12)",
    },
    shape: { borderRadius: 14 },
    typography: {
      fontFamily: 'ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
      h1: { fontWeight: 700, letterSpacing: "-0.055em" },
      h2: { fontWeight: 650, letterSpacing: "-0.04em" },
      h3: { fontWeight: 650, letterSpacing: "-0.035em" },
      button: { textTransform: "none", fontWeight: 650 },
    },
    components: {
      MuiCssBaseline: { styleOverrides: { body: { background: "radial-gradient(ellipse at 74% 8%, rgba(94, 118, 148, 0.12), transparent 34rem), #090b10" } } },
      MuiButton: { styleOverrides: { root: { borderRadius: 10, minHeight: 42, boxShadow: "none" } } },
      MuiPaper: { styleOverrides: { rounded: { borderRadius: 16 } } },
    },
  }), []);

  return <ThemeProvider theme={theme}><CssBaseline />{children}</ThemeProvider>;
}