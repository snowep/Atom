"use client";

import type { ReactNode } from "react";
import { Box, CssBaseline, ThemeProvider, createTheme } from "@mui/material";
import { LocaleProvider } from "@/i18n/locale";
import { LocaleSwitcher } from "@/components/LocaleSwitcher";

const theme = createTheme();

export function Providers({ children }: { children: ReactNode }) {
  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <LocaleProvider>
        <Box sx={{ display: "flex", justifyContent: "flex-end", px: 2, pt: 1 }}>
          <LocaleSwitcher />
        </Box>
        {children}
      </LocaleProvider>
    </ThemeProvider>
  );
}
