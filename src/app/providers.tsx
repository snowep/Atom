"use client";

import CssBaseline from "@mui/material/CssBaseline";
import { ThemeProvider, createTheme } from "@mui/material/styles";
import { SessionProvider } from "next-auth/react";
import type { ReactNode } from "react";
import { SoundProvider } from "@/components/SoundProvider";
import { MotionConfig } from "framer-motion";

const theme = createTheme({
  cssVariables: true,
  shape: { borderRadius: 12 },
  palette: {
    mode: "dark",
    background: { default: "#0b100e", paper: "#131a16" },
    primary: {
      main: "#c9a66b",
      light: "#e8cb98",
      dark: "#927448",
      contrastText: "#1c1913",
    },
    secondary: { main: "#91aa98" },
    success: { main: "#83aa8a" },
    warning: { main: "#d5a45c" },
    error: { main: "#c8796a" },
    info: { main: "#91a5a0" },
    text: { primary: "#f0ecdf", secondary: "#aeb8aa" },
    divider: "rgba(224, 226, 209, 0.12)",
  },
  typography: {
    fontFamily: '"Segoe UI", "Noto Sans", system-ui, sans-serif',
    h1: {
      fontFamily: '"Iowan Old Style", "Palatino Linotype", "Noto Serif", Georgia, serif',
      fontWeight: 700,
      letterSpacing: "-0.035em",
      lineHeight: 1.12,
    },
    h2: {
      fontFamily: '"Iowan Old Style", "Palatino Linotype", "Noto Serif", Georgia, serif',
      fontWeight: 700,
      letterSpacing: "-0.03em",
      lineHeight: 1.15,
    },
    h3: {
      fontFamily: '"Iowan Old Style", "Palatino Linotype", "Noto Serif", Georgia, serif',
      fontWeight: 700,
      letterSpacing: "-0.025em",
      lineHeight: 1.18,
    },
    h4: {
      fontFamily: '"Iowan Old Style", "Palatino Linotype", "Noto Serif", Georgia, serif',
      fontWeight: 700,
      letterSpacing: "-0.025em",
      lineHeight: 1.2,
    },
    body1: { lineHeight: 1.7 },
    body2: { lineHeight: 1.6 },
    overline: {
      fontSize: "0.68rem",
      fontWeight: 700,
      letterSpacing: "0.13em",
      lineHeight: 1.5,
    },
    button: {
      fontWeight: 650,
      letterSpacing: 0,
      textTransform: "none",
    },
  },
  components: {
    MuiCssBaseline: {
      styleOverrides: {
        body: {
          backgroundColor: "#0b100e",
          backgroundImage: "radial-gradient(ellipse at 12% 0%, rgba(196,160,106,.065), transparent 34%)",
          backgroundAttachment: "fixed",
        },
      },
    },
    MuiPaper: {
      styleOverrides: {
        root: { backgroundImage: "none" },
        outlined: {
          borderColor: "rgba(224, 226, 209, 0.12)",
          borderRadius: 12,
        },
      },
    },
    MuiButton: {
      styleOverrides: {
        root: {
          minHeight: 40,
          borderRadius: 10,
          fontWeight: 650,
          textTransform: "none",
          transition: "background-color 160ms ease, border-color 160ms ease, transform 160ms ease",
          "&:active": { transform: "translateY(1px)" },
        },
        sizeSmall: { minHeight: 36, borderRadius: 9 },
        contained: { boxShadow: "none", "&:hover": { boxShadow: "none" } },
        outlined: { borderColor: "rgba(224, 226, 209, 0.2)" },
      },
    },
    MuiIconButton: {
      styleOverrides: {
        root: { minWidth: 44, minHeight: 44, borderRadius: 10 },
        sizeSmall: { minWidth: 40, minHeight: 40 },
      },
    },
    MuiListItemButton: {
      styleOverrides: {
        root: {
          minHeight: 44,
          borderRadius: 10,
          transition: "background-color 160ms ease, border-color 160ms ease",
          "&.Mui-selected": {
            backgroundColor: "rgba(196, 160, 106, 0.13)",
            color: "#e5c58f",
          },
          "&.Mui-selected:hover": {
            backgroundColor: "rgba(196, 160, 106, 0.18)",
          },
        },
      },
    },
    MuiCard: { styleOverrides: { root: { border: "1px solid rgba(226,220,198,.10)", backgroundImage: "linear-gradient(145deg, rgba(255,255,255,.02), transparent 60%)" } } },\n    MuiDivider: { styleOverrides: { root: { borderColor: "rgba(226,220,198,.12)" } } },\n    MuiMenu: { styleOverrides: { paper: { border: "1px solid rgba(201,166,107,.22)", backgroundImage: "none", boxShadow: "0 18px 48px rgba(0,0,0,.38)" } } },\n    MuiChip: {
      styleOverrides: {
        root: { height: 26, borderRadius: 8, fontWeight: 650 },
        label: { paddingLeft: 9, paddingRight: 9, fontSize: "0.72rem" },
      },
    },
    MuiOutlinedInput: {
      styleOverrides: {
        root: {
          borderRadius: 10,
          backgroundColor: "rgba(255, 255, 255, 0.018)",
          "& .MuiOutlinedInput-notchedOutline": { borderColor: "rgba(224, 226, 209, 0.18)" },
          "&:hover .MuiOutlinedInput-notchedOutline": { borderColor: "rgba(224, 226, 209, 0.34)" },
          "&.Mui-focused .MuiOutlinedInput-notchedOutline": { borderWidth: 1.5 },
        },
      },
    },
    MuiTabs: {
      styleOverrides: {
        indicator: { height: 3, borderRadius: "3px 3px 0 0" },
      },
    },
    MuiTab: {
      styleOverrides: {
        root: {
          minHeight: 44,
          fontWeight: 650,
          textTransform: "none",
          letterSpacing: 0,
        },
      },
    },
    MuiLinearProgress: {
      styleOverrides: {
        root: { height: 7, borderRadius: 99, backgroundColor: "rgba(224, 226, 209, 0.1)" },
        bar: { borderRadius: 99 },
      },
    },
    MuiAlert: {
      styleOverrides: {
        root: { borderRadius: 12, alignItems: "flex-start" },
        message: { minWidth: 0, lineHeight: 1.6 },
      },
    },
    MuiAccordion: {
      styleOverrides: {
        root: {
          borderRadius: 10,
          backgroundImage: "none",
          "&:before": { display: "none" },
          "&.Mui-expanded": { margin: 0 },
        },
      },
    },
    MuiDrawer: {
      styleOverrides: {
        paper: { backgroundImage: "none", backgroundColor: "#151a16" },
      },
    },
    MuiTooltip: {
      styleOverrides: {
        tooltip: { border: "1px solid rgba(224, 226, 209, 0.14)", borderRadius: 8 },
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
      <SoundProvider><MotionConfig reducedMotion="user">{children}</MotionConfig></SoundProvider>
    </ThemeProvider>
  );
  return authEnabled ? <SessionProvider>{content}</SessionProvider> : content;
}
