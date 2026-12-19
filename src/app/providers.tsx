"use client";

import { CssBaseline, ThemeProvider, createTheme } from "@mui/material";
import { useMemo, type ReactNode } from "react";
import AppVersion from "@/components/AppVersion";

export default function Providers({ children }: { children: ReactNode }) {
  const theme = useMemo(
    () =>
      createTheme({
        palette: {
          mode: "dark",
          background: {
            default: "#111713",
            paper: "#19211c",
          },
          primary: {
            main: "#c5d3ad",
            light: "#dce6ce",
            dark: "#899b75",
            contrastText: "#172018",
          },
          secondary: {
            main: "#b69a72",
          },
          success: {
            main: "#8eae86",
          },
          warning: {
            main: "#d4aa70",
          },
          error: {
            main: "#c77e70",
          },
          text: {
            primary: "#edf0e9",
            secondary: "#a0aa9d",
          },
          divider: "rgba(198, 211, 190, 0.14)",
        },
        shape: {
          borderRadius: 8,
        },
        typography: {
          fontFamily:
            'ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
          h1: { fontWeight: 720, letterSpacing: "-0.045em" },
          h2: { fontWeight: 720, letterSpacing: "-0.04em" },
          h3: { fontWeight: 680, letterSpacing: "-0.03em" },
          h4: { fontWeight: 680, letterSpacing: "-0.025em" },
          h5: { fontWeight: 680, letterSpacing: "-0.02em" },
          h6: { fontWeight: 680, letterSpacing: "-0.015em" },
          button: {
            textTransform: "none",
            fontWeight: 650,
            letterSpacing: "0",
          },
          overline: {
            fontSize: "0.68rem",
            fontWeight: 700,
            letterSpacing: "0.14em",
          },
        },
        components: {
          MuiCssBaseline: {
            styleOverrides: {
              body: {
                backgroundColor: "#111713",
                minHeight: "100vh",
              },
              "::selection": {
                backgroundColor: "rgba(197, 211, 173, 0.28)",
                color: "#f4f6ef",
              },
            },
          },
          MuiPaper: {
            styleOverrides: {
              root: {
                backgroundImage: "none",
              },
              outlined: {
                borderColor: "rgba(198, 211, 190, 0.14)",
              },
            },
          },
          MuiButton: {
            styleOverrides: {
              root: {
                minHeight: 40,
                borderRadius: 7,
                boxShadow: "none",
              },
              outlined: {
                borderColor: "rgba(198, 211, 190, 0.22)",
              },
            },
          },
          MuiChip: {
            styleOverrides: {
              root: {
                borderRadius: 6,
                fontWeight: 650,
              },
            },
          },
          MuiTab: {
            styleOverrides: {
              root: {
                minHeight: 48,
                fontWeight: 650,
                textTransform: "none",
              },
            },
          },
        },
      }),
    [],
  );

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <AppVersion />
      {children}
    </ThemeProvider>
  );
}
