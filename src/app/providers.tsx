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
