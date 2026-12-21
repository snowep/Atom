import type { ReactNode } from "react";
import { Box, Stack, Typography } from "@mui/material";

type Props = {
  eyebrow?: string;
  title: string;
  description?: ReactNode;
  action?: ReactNode;
};

export default function GamePageHeader({ eyebrow, title, description, action }: Props) {
  return (
    <Box component="header" sx={{ mb: 1 }}>
      <Stack
        direction={{ xs: "column", sm: "row" }}
        spacing={1.5}
        sx={{
          justifyContent: "space-between",
          alignItems: { xs: "stretch", sm: "flex-end" },
        }}
      >
        <Box sx={{ minWidth: 0 }}>
          {eyebrow && (
            <Typography variant="overline" color="primary.main" sx={{ display: "block" }}>
              {eyebrow}
            </Typography>
          )}
          <Typography
            component="h1"
            variant="h4"
            sx={{
              mt: 0.5,
              fontFamily: "var(--atom-font-display)",
              fontSize: { xs: 28, sm: 32, md: 36 },
              lineHeight: 1.12,
            }}
          >
            {title}
          </Typography>
          {description && (
            <Typography variant="body2" color="text.secondary" sx={{ mt: 0.75, maxWidth: 760, lineHeight: 1.7 }}>
              {description}
            </Typography>
          )}
        </Box>
        {action && <Box sx={{ flexShrink: 0 }}>{action}</Box>}
      </Stack>
    </Box>
  );
}
