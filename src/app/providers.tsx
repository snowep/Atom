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
            default: "#17120e",
            paper: "#241b14",
          },
          primary: {
            main: "#c2a16b",
            light: "#dfc38f",
            dark: "#8d7045",
            contrastText: "#21170d",
          },
          secondary: {
            main: "#899875",
            light: "#aab995",
            dark: "#596747",
          },
          success: { main: "#91a77b" },
          warning: { main: "#d1a45e" },
          error: { main: "#c87966" },
          text: {
            primary: "#eee3cf",
            secondary: "#b4a48c",
          },
          divider: "rgba(194, 161, 107, 0.2)",
        },
        shape: { borderRadius: 10 },
        typography: {
          fontFamily: '"Trebuchet MS", "Segoe UI", sans-serif',
          h1: { fontFamily: 'Georgia, "Times New Roman", serif', fontWeight: 700, letterSpacing: "-0.035em" },
          h2: { fontFamily: 'Georgia, "Times New Roman", serif', fontWeight: 700, letterSpacing: "-0.03em" },
          h3: { fontFamily: 'Georgia, "Times New Roman", serif', fontWeight: 700, letterSpacing: "-0.025em" },
          h4: { fontFamily: 'Georgia, "Times New Roman", serif', fontWeight: 700, letterSpacing: "-0.02em" },
          h5: { fontFamily: 'Georgia, "Times New Roman", serif', fontWeight: 700, letterSpacing: "-0.015em" },
          h6: { fontFamily: 'Georgia, "Times New Roman", serif', fontWeight: 700, letterSpacing: "0" },
          button: { textTransform: "none", fontWeight: 700, letterSpacing: "0.01em" },
          overline: { fontSize: "0.67rem", fontWeight: 750, letterSpacing: "0.16em" },
          caption: { letterSpacing: "0.015em" },
        },
        components: {
          MuiCssBaseline: {
            styleOverrides: {
              body: {
                backgroundColor: "#17120e",
                color: "#eee3cf",
                minHeight: "100vh",
              },
              "::selection": {
                backgroundColor: "rgba(194, 161, 107, 0.35)",
                color: "#fff6e7",
              },
              "a:focus-visible, button:focus-visible, [role=button]:focus-visible": {
                outline: "2px solid #dfc38f",
                outlineOffset: 3,
              },
            },
          },
          MuiPaper: {
            styleOverrides: {
              root: {
                backgroundImage: "none",
                backgroundColor: "#241b14",
              },
              outlined: {
                borderColor: "rgba(194, 161, 107, 0.24)",
                backgroundImage: "linear-gradient(145deg, rgba(255, 239, 205, 0.025), transparent 46%)",
              },
            },
          },
          MuiAppBar: {
            styleOverrides: {
              root: {
                backgroundColor: "rgba(28, 21, 15, 0.96)",
                backgroundImage: "none",
                borderBottom: "1px solid rgba(194, 161, 107, 0.32)",
              },
            },
          },
          MuiButton: {
            styleOverrides: {
              root: {
                minHeight: 40,
                borderRadius: 8,
                boxShadow: "none",
                transition: "background-color 180ms ease, border-color 180ms ease, transform 180ms ease",
                "&:hover": { boxShadow: "none", transform: "translateY(-1px)" },
                "&:active": { transform: "translateY(0) scale(0.985)" },
              },
              contained: {
                backgroundImage: "linear-gradient(180deg, #d1b27b, #b18c54)",
                color: "#21170d",
                "&:hover": { backgroundImage: "linear-gradient(180deg, #dfc38f, #bd995e)" },
              },
              outlined: {
                borderColor: "rgba(194, 161, 107, 0.38)",
                color: "#e6d4b4",
                "&:hover": {
                  borderColor: "#c2a16b",
                  backgroundColor: "rgba(194, 161, 107, 0.08)",
                },
              },
              text: {
                color: "#d4bd96",
                "&:hover": { backgroundColor: "rgba(194, 161, 107, 0.08)" },
              },
            },
          },
          MuiChip: {
            styleOverrides: {
              root: {
                borderRadius: 6,
                fontWeight: 700,
                borderColor: "rgba(194, 161, 107, 0.3)",
              },
              outlined: { backgroundColor: "rgba(194, 161, 107, 0.045)" },
            },
          },
          MuiTab: {
            styleOverrides: {
              root: {
                minHeight: 50,
                fontWeight: 700,
                textTransform: "none",
                color: "#b4a48c",
                "&.Mui-selected": { color: "#e0c18a" },
              },
            },
          },
          MuiTabs: {
            styleOverrides: {
              indicator: { height: 3, borderRadius: "3px 3px 0 0", backgroundColor: "#c2a16b" },
            },
          },
          MuiTextField: {
            defaultProps: { size: "medium" },
          },
          MuiOutlinedInput: {
            styleOverrides: {
              root: {
                borderRadius: 8,
                backgroundColor: "rgba(12, 9, 6, 0.28)",
                "& .MuiOutlinedInput-notchedOutline": { borderColor: "rgba(194, 161, 107, 0.28)" },
                "&:hover .MuiOutlinedInput-notchedOutline": { borderColor: "rgba(194, 161, 107, 0.55)" },
                "&.Mui-focused .MuiOutlinedInput-notchedOutline": { borderColor: "#c2a16b" },
              },
            },
          },
          MuiLinearProgress: {
            styleOverrides: {
              root: { borderRadius: 5, backgroundColor: "rgba(194, 161, 107, 0.15)" },
              bar: { borderRadius: 5 },
            },
          },
          MuiSlider: {
            styleOverrides: {
              thumb: { boxShadow: "0 0 0 4px rgba(194, 161, 107, 0.12)" },
              markLabel: { color: "#a9977b" },
            },
          },
          MuiDivider: {
            styleOverrides: { root: { borderColor: "rgba(194, 161, 107, 0.18)" } },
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
