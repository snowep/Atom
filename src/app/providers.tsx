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
    primary: {
      main: "#c4a06a",
      light: "#e5c58f",
      dark: "#8b6d42",
      contrastText: "#1c1913",
    },
    secondary: {
      main: "#91a28f",
      light: "#b9c5ad",
      dark: "#5e705d",
    },
    success: { main: "#83aa8a" },
    warning: { main: "#d5a45c" },
    error: { main: "#c8796a" },
    info: { main: "#91a5a0" },
    text: { primary: "#eeeade", secondary: "#adb2a6" },
    divider: "rgba(224, 226, 209, 0.12)",
  },
  shape: { borderRadius: 12 },
  typography: {
    fontFamily: 'ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
    h1: {
      fontFamily: '"Iowan Old Style", "Palatino Linotype", "Book Antiqua", Georgia, serif',
      fontWeight: 700,
      letterSpacing: "-0.045em",
      lineHeight: 1.04,
    },
    h2: {
      fontFamily: '"Iowan Old Style", "Palatino Linotype", "Book Antiqua", Georgia, serif',
      fontWeight: 700,
      letterSpacing: "-0.04em",
      lineHeight: 1.08,
    },
    h3: {
      fontFamily: '"Iowan Old Style", "Palatino Linotype", "Book Antiqua", Georgia, serif',
      fontWeight: 680,
      letterSpacing: "-0.03em",
      lineHeight: 1.12,
    },
    h4: { fontWeight: 720, letterSpacing: "-0.025em", lineHeight: 1.15 },
    h5: { fontWeight: 700, letterSpacing: "-0.02em", lineHeight: 1.2 },
    h6: { fontWeight: 700, letterSpacing: "-0.015em", lineHeight: 1.25 },
    button: { textTransform: "none", fontWeight: 650, letterSpacing: 0 },
    overline: { fontSize: "0.68rem", fontWeight: 700, letterSpacing: "0.13em" },
    caption: { letterSpacing: "0.01em" },
  },
  components: {
    MuiCssBaseline: {
      styleOverrides: {
        body: {
          minHeight: "100vh",
          backgroundColor: "#0d100e",
          color: "#eeeade",
          fontVariantNumeric: "tabular-nums",
        },
        "::selection": {
          backgroundColor: "rgba(196, 160, 106, 0.34)",
          color: "#fffaf0",
        },
        "a:focus-visible, button:focus-visible, [role=button]:focus-visible": {
          outline: "2px solid #e5c58f",
          outlineOffset: 3,
        },
      },
    },
    MuiPaper: {
      styleOverrides: {
        root: { backgroundImage: "none", backgroundColor: "#151a16" },
        outlined: {
          borderColor: "rgba(224, 226, 209, 0.12)",
          backgroundColor: "#151a16",
        },
      },
    },
    MuiCard: {
      styleOverrides: {
        root: {
          borderRadius: 12,
          backgroundImage: "none",
          borderColor: "rgba(224, 226, 209, 0.12)",
        },
      },
    },
    MuiAppBar: {
      styleOverrides: {
        root: {
          backgroundColor: "rgba(13, 16, 14, 0.92)",
          backgroundImage: "none",
          borderBottom: "1px solid rgba(224, 226, 209, 0.12)",
        },
      },
    },
    MuiDrawer: {
      styleOverrides: {
        paper: {
          backgroundColor: "#111713",
          backgroundImage: "none",
          borderColor: "rgba(224, 226, 209, 0.12)",
        },
      },
    },
    MuiButton: {
      styleOverrides: {
        root: {
          minHeight: 44,
          borderRadius: 8,
          boxShadow: "none",
          fontWeight: 650,
          transition: "background-color 160ms ease, border-color 160ms ease, transform 160ms ease",
          "&:hover": { boxShadow: "none", transform: "translateY(-1px)" },
          "&:active": { transform: "translateY(0) scale(0.985)" },
          "&.Mui-disabled": { opacity: 0.48 },
        },
        sizeSmall: { minHeight: 40 },
        contained: {
          backgroundColor: "#c4a06a",
          color: "#1c1913",
          "&:hover": { backgroundColor: "#e5c58f" },
        },
        outlined: {
          borderColor: "rgba(224, 226, 209, 0.18)",
          "&:hover": {
            borderColor: "#c4a06a",
            backgroundColor: "rgba(196, 160, 106, 0.08)",
          },
        },
      },
    },
    MuiIconButton: {
      styleOverrides: {
        root: { minWidth: 44, minHeight: 44, borderRadius: 8 },
        sizeSmall: { minWidth: 44, minHeight: 44 },
      },
    },
    MuiListItemButton: {
      styleOverrides: {
        root: {
          minHeight: 44,
          borderRadius: 8,
          transition: "background-color 160ms ease, color 160ms ease",
          "&.Mui-selected": {
            backgroundColor: "rgba(196, 160, 106, 0.11)",
            color: "#e5c58f",
          },
          "&.Mui-selected:hover": {
            backgroundColor: "rgba(196, 160, 106, 0.16)",
          },
        },
      },
    },
    MuiChip: {
      styleOverrides: {
        root: { borderRadius: 6, fontWeight: 650, borderColor: "rgba(224, 226, 209, 0.16)" },
      },
    },
    MuiDialog: {
      styleOverrides: {
        paper: {
          border: "1px solid rgba(224, 226, 209, 0.14)",
          borderRadius: 14,
          backgroundImage: "none",
          backgroundColor: "#1b241e",
          boxShadow: "0 22px 70px rgba(0, 0, 0, 0.42)",
        },
      },
    },
    MuiTooltip: {
      styleOverrides: {
        tooltip: {
          border: "1px solid rgba(224, 226, 209, 0.14)",
          backgroundColor: "#202820",
          color: "#eeeade",
          fontSize: "0.75rem",
          lineHeight: 1.5,
        },
      },
    },
    MuiOutlinedInput: {
      styleOverrides: {
        root: {
          borderRadius: 8,
          backgroundColor: "rgba(9, 14, 11, 0.48)",
          "& .MuiOutlinedInput-notchedOutline": { borderColor: "rgba(224, 226, 209, 0.16)" },
          "&:hover .MuiOutlinedInput-notchedOutline": { borderColor: "rgba(224, 226, 209, 0.3)" },
          "&.Mui-focused .MuiOutlinedInput-notchedOutline": { borderColor: "#c4a06a" },
        },
      },
    },
    MuiLinearProgress: {
      styleOverrides: {
        root: { borderRadius: 4, backgroundColor: "#29332b" },
        bar: { borderRadius: 4 },
      },
    },
    MuiTabs: {
      styleOverrides: {
        indicator: { height: 2, backgroundColor: "#c4a06a" },
      },
    },
    MuiTab: {
      styleOverrides: {
        root: {
          minHeight: 48,
          fontWeight: 650,
          textTransform: "none",
          "&.Mui-selected": { color: "#e5c58f" },
        },
      },
    },
    MuiSlider: {
      styleOverrides: {
        thumb: { boxShadow: "0 0 0 4px rgba(196, 160, 106, 0.14)" },
        markLabel: { color: "#adb2a6" },
      },
    },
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
