"use client";

import { FormControl, MenuItem, Select } from "@mui/material";
import { useLocale, type AtomLocale } from "@/i18n/locale";

export function LocaleSwitcher() {
  const { locale, setLocale } = useLocale();
  return (
    <FormControl size="small" sx={{ minWidth: 132 }}>
      <Select
        value={locale}
        onChange={(event) => setLocale(event.target.value as AtomLocale)}
        inputProps={{ "aria-label": "Language" }}
      >
        <MenuItem value="en">English</MenuItem>
        <MenuItem value="zh-CN">简体中文</MenuItem>
      </Select>
    </FormControl>
  );
}
