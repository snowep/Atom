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
            default: "#10161d",
            paper: "#18212b",
          },
          primary: {
            main: "#d79b4b",
            light: "#f0b965",
            dark: "#a76e2b",
            contrastText: "#17130e",
          },
          secondary: {
            main: "#789bb8",
            light: "#a5c6e1",
            dark: "#4f718e",
          },
          success: { main: "#78a88a" },
          warning: { main: "#d8a45a" },
          error: { main: "#d47b72" },
          info: { main: "#82b3d6" },
          text: {
            primary: "#e6edf3",
            secondary: "#9eacb9",
          },
          divider: "#344453",
        },
        shape: { borderRadius: 8 },
        typography: {
          fontFamily: '"Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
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
          MuiCssBaseline: {
            styleOverrides: {
              body: {
                backgroundColor: "#10161d",
                color: "#e6edf3",
                minHeight: "100vh",
              },
              "::selection": {
                backgroundColor: "rgba(215, 155, 75, 0.32)",
                color: "#fff7e9",
              },
              "a:focus-visible, button:focus-visible, [role=button]:focus-visible": {
                outline: "2px solid #f0b965",
                outlineOffset: 3,
              },
            },
          },
          MuiPaper: {
            styleOverrides: {
              root: {
                backgroundImage: "none",
                backgroundColor: "#18212b",
              },
              outlined: {
                borderColor: "#344453",
                backgroundColor: "#18212b",
              },
            },
          },
          MuiAppBar: {
            styleOverrides: {
              root: {
                backgroundColor: "rgba(16, 22, 29, 0.94)",
                backgroundImage: "none",
                borderBottom: "1px solid #344453",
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
                backgroundColor: "#d79b4b",
                color: "#17130e",
                "&:hover": { backgroundColor: "#f0b965" },
              },
              outlined: {
                borderColor: "#526575",
                color: "#dce6ee",
                "&:hover": {
                  borderColor: "#d79b4b",
                  backgroundColor: "rgba(215, 155, 75, 0.08)",
                },
              },
              text: {
                color: "#a5c6e1",
                "&:hover": { backgroundColor: "rgba(141, 185, 220, 0.09)" },
              },
            },
          },
          MuiChip: {
            styleOverrides: {
              root: {
                borderRadius: 5,
                fontWeight: 650,
                borderColor: "#526575",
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
                color: "#9eacb9",
                "&.Mui-selected": { color: "#f0b965" },
              },
            },
          },
          MuiTabs: {
            styleOverrides: {
              indicator: { height: 2, backgroundColor: "#d79b4b" },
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
                "& .MuiOutlinedInput-notchedOutline": { borderColor: "#40515f" },
                "&:hover .MuiOutlinedInput-notchedOutline": { borderColor: "#71889a" },
                "&.Mui-focused .MuiOutlinedInput-notchedOutline": { borderColor: "#d79b4b" },
              },
            },
          },
          MuiLinearProgress: {
            styleOverrides: {
              root: { borderRadius: 4, backgroundColor: "#2b3945" },
              bar: { borderRadius: 4 },
            },
          },
          MuiSlider: {
            styleOverrides: {
              thumb: { boxShadow: "0 0 0 4px rgba(215, 155, 75, 0.14)" },
              markLabel: { color: "#9eacb9" },
            },
          },
          MuiDivider: {
            styleOverrides: { root: { borderColor: "#344453" } },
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
