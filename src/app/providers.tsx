"use client";
import { CssBaseline, ThemeProvider, createTheme } from "@mui/material";
import { useMemo, type ReactNode } from "react";
export default function Providers({children}:{children:ReactNode}) {
 const theme=useMemo(()=>createTheme({
  palette:{mode:"dark",background:{default:"#101512",paper:"#171e1a"},primary:{main:"#c5d3ad",contrastText:"#172018"},secondary:{main:"#b69a72"},text:{primary:"#edf0e9",secondary:"#a0aa9d"},divider:"rgba(198,211,190,.13)"},
  shape:{borderRadius:12},
  typography:{fontFamily:'ui-sans-serif,system-ui,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif',h1:{fontWeight:700,letterSpacing:"-.045em"},h2:{fontWeight:700,letterSpacing:"-.04em"},button:{textTransform:"none",fontWeight:650}},
  components:{MuiCssBaseline:{styleOverrides:{body:{background:"#101512"}}},MuiButton:{styleOverrides:{root:{borderRadius:9,minHeight:40,boxShadow:"none"}}}}
 }),[]);
 return <ThemeProvider theme={theme}><CssBaseline/>{children}</ThemeProvider>;
}