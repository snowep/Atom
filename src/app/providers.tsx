"use client";

import CssBaseline from "@mui/material/CssBaseline";
import { ThemeProvider, createTheme } from "@mui/material/styles";
import { SessionProvider } from "next-auth/react";
import type { ReactNode } from "react";

const theme = createTheme({
  cssVariables: true,
  palette: {
    mode: "dark",
    background: { default: "#0d100e", paper: "#151a16" },
    primary: { main: "#c4a06a", light: "#e5c58f", dark: "#8b6d42", contrastText: "#1c1913" },
    secondary: { main: "#91a28f" },
    success: { main: "#83aa8a" },
    warning: { main: "#d5a45c" },
    error: { main: "#c8796a" },
    info: { main: "#91a5a0" },
    text: { primary: "#eeeade", secondary: "#adb2a6" },
    divider: "rgba(224, 226, 209, 0.12)",
  },
  shape: { borderRadius: 8 },
  typography: {
    fontFamily: 'ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
    h1: { fontFamily: 'Georgia, "Times New Roman", serif', fontWeight: 700 },
    h2: { fontFamily: 'Georgia, "Times New Roman", serif', fontWeight: 700 },
    h3: { fontFamily: 'Georgia, "Times New Roman", serif', fontWeight: 700 },
    button: { textTransform: "none", fontWeight: 600 },
  },
  components: {
    MuiCssBaseline: {
      styleOverrides: {
        body: { minHeight: "100vh", backgroundColor: "#0d100e", color: "#eeeade" },
      },
    },
    MuiAppBar: {
      styleOverrides: {
        root: {
          backgroundColor: "rgba(13, 16, 14, 0.92)",
          backgroundImage: "none",
          borderBottom: "1px solid rgba(224, 226, 209, 0.12)",
          backdropFilter: "blur(12px)",
        },
      },
    },
    MuiPaper: { styleOverrides: { root: { backgroundImage: "none" } } },
  },
});

export default function Providers({
  children,
  authEnabled,
}: {
  children: ReactNode;
  authEnabled: boolean;
}) {
  const content = (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      {children}
    </ThemeProvider>
  );
  return authEnabled ? <SessionProvider>{content}</SessionProvider> : content;
}
