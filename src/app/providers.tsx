"use client";

import { CssBaseline, ThemeProvider, createTheme } from "@mui/material";
import { SessionProvider } from "next-auth/react";
import { useMemo, type ReactNode } from "react";

export default function Providers({ children, authEnabled }: { children: ReactNode; authEnabled: boolean }) {
  const theme = useMemo(
    () =>
      createTheme({
        palette: {
          mode: "dark",
          background: {
            default: "#090b0e",
            paper: "#11151a",
          },
          primary: {
            main: "#c6a16a",
            light: "#e4c18a",
            dark: "#8f7046",
            contrastText: "#171614",
          },
          secondary: {
            main: "#8b9aa6",
            light: "#d7c09a",
            dark: "#4f718e",
          },
          success: { main: "#78a88a" },
          warning: { main: "#d8a45a" },
          error: { main: "#d47b72" },
          info: { main: "#8b9aa6" },
          text: {
            primary: "#f2f4f5",
            secondary: "#9ba5ad",
          },
          divider: "rgba(220, 230, 238, 0.1)",
        },
        shape: { borderRadius: 12 },
        typography: {
          fontFamily: 'ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
          h1: { fontWeight: 750, letterSpacing: "-0.035em" },
          h2: { fontWeight: 740, letterSpacing: "-0.03em" },
          h3: { fontWeight: 720, letterSpacing: "-0.025em" },
          h4: { fontWeight: 700, letterSpacing: "-0.02em" },
          h5: { fontWeight: 700, letterSpacing: "-0.015em" },
          h6: { fontWeight: 700, letterSpacing: "-0.01em" },
          button: { textTransform: "none", fontWeight: 700, letterSpacing: 0 },
          overline: { fontSize: "0.68rem", fontWeight: 750, letterSpacing: "0.12em" },
          caption: { letterSpacing: "0.01em" },
        },
        components: {
          MuiDialog: {
            styleOverrides: {
              paper: {
                border: "1px solid rgba(220, 230, 238, 0.1)",
                borderRadius: 16,
                backgroundImage: "none",
                backgroundColor: "#191f26",
                boxShadow: "0 22px 70px rgba(0, 0, 0, 0.42)",
              },
            },
          },
          MuiListItemButton: {
            styleOverrides: {
              root: {
                minHeight: 44,
                borderRadius: 8,
                transition: "background-color 160ms ease, border-color 160ms ease",
                "&.Mui-selected": {
                  backgroundColor: "rgba(198, 161, 106, 0.09)",
                  color: "#e4c18a",
                },
                "&.Mui-selected:hover": {
                  backgroundColor: "rgba(198, 161, 106, 0.14)",
                },
              },
            },
          },
          MuiCard: {
            styleOverrides: {
              root: {
                borderRadius: 12,
                backgroundImage: "none",
                borderColor: "rgba(220, 230, 238, 0.1)",
              },
            },
          },
          MuiTooltip: {
            styleOverrides: {
              tooltip: {
                border: "1px solid rgba(220, 230, 238, 0.1)",
                backgroundColor: "#202832",
                color: "#f2f4f5",
                fontSize: "0.75rem",
                lineHeight: 1.5,
              },
            },
          },
          MuiCssBaseline: {
            styleOverrides: {
              body: {
                backgroundColor: "#090b0e",
                color: "#f2f4f5",
                minHeight: "100vh",
              },
              "::selection": {
                backgroundColor: "rgba(198, 161, 106, 0.34)",
                color: "#fff7e9",
              },
              "a:focus-visible, button:focus-visible, [role=button]:focus-visible": {
                outline: "2px solid #e4c18a",
                outlineOffset: 3,
              },
            },
          },
          MuiPaper: {
            styleOverrides: {
              root: {
                backgroundImage: "none",
                backgroundColor: "#11151a",
              },
              outlined: {
                borderColor: "rgba(220, 230, 238, 0.1)",
                backgroundColor: "#11151a",
              },
            },
          },
          MuiAppBar: {
            styleOverrides: {
              root: {
                backgroundColor: "rgba(9, 11, 14, 0.9)",
                backgroundImage: "none",
                borderBottom: "1px solid rgba(220, 230, 238, 0.1)",
              },
            },
          },
          MuiButton: {
            styleOverrides: {
              root: {
                minHeight: 40,
                borderRadius: 7,
                boxShadow: "none",
                transition: "background-color 160ms ease, border-color 160ms ease, transform 160ms ease",
                "&:hover": { boxShadow: "none", transform: "translateY(-1px)" },
                "&:active": { transform: "translateY(0) scale(0.985)" },
              },
              contained: {
                backgroundColor: "#c6a16a",
                color: "#171614",
                "&:hover": { backgroundColor: "#e4c18a" },
              },
              outlined: {
                borderColor: "rgba(220, 230, 238, 0.14)",
                color: "#e6eaed",
                "&:hover": {
                  borderColor: "#c6a16a",
                  backgroundColor: "rgba(198, 161, 106, 0.08)",
                },
              },
              text: {
                color: "#d7c09a",
                "&:hover": { backgroundColor: "rgba(215, 192, 154, 0.09)" },
              },
            },
          },
          MuiChip: {
            styleOverrides: {
              root: {
                borderRadius: 5,
                fontWeight: 650,
                borderColor: "rgba(220, 230, 238, 0.14)",
              },
              outlined: { backgroundColor: "rgba(151, 173, 193, 0.045)" },
            },
          },
          MuiTab: {
            styleOverrides: {
              root: {
                minHeight: 48,
                fontWeight: 650,
                textTransform: "none",
                color: "#9ba5ad",
                "&.Mui-selected": { color: "#e4c18a" },
              },
            },
          },
          MuiTabs: {
            styleOverrides: {
              indicator: { height: 2, backgroundColor: "#c6a16a" },
            },
          },
          MuiTextField: {
            defaultProps: { size: "medium" },
          },
          MuiOutlinedInput: {
            styleOverrides: {
              root: {
                borderRadius: 7,
                backgroundColor: "#111922",
                "& .MuiOutlinedInput-notchedOutline": { borderColor: "rgba(220, 230, 238, 0.12)" },
                "&:hover .MuiOutlinedInput-notchedOutline": { borderColor: "rgba(220, 230, 238, 0.28)" },
                "&.Mui-focused .MuiOutlinedInput-notchedOutline": { borderColor: "#c6a16a" },
              },
            },
          },
          MuiLinearProgress: {
            styleOverrides: {
              root: { borderRadius: 4, backgroundColor: "#252d36" },
              bar: { borderRadius: 4 },
            },
          },
          MuiSlider: {
            styleOverrides: {
              thumb: { boxShadow: "0 0 0 4px rgba(198, 161, 106, 0.14)" },
              markLabel: { color: "#9ba5ad" },
            },
          },
          MuiDivider: {
            styleOverrides: { root: { borderColor: "rgba(220, 230, 238, 0.1)" } },
          },
        },
      }),
    [],
  );

  const content = (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      {children}
    </ThemeProvider>
  );
  return authEnabled ? <SessionProvider>{content}</SessionProvider> : content;
}
