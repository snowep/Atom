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
    <Box
      component="header"
      sx={{
        mb: { xs: 2.5, md: 3.25 },
        pb: { xs: 1.75, md: 2.25 },
        borderBottom: "1px solid",
        borderColor: "divider",
      }}
    >
      <Stack
        direction={{ xs: "column", sm: "row" }}
        spacing={2}
        sx={{
          justifyContent: "space-between",
          alignItems: { xs: "stretch", sm: "flex-end" },
        }}
      >
        <Box sx={{ minWidth: 0 }}>
          {eyebrow && (
            <Stack direction="row" spacing={1} sx={{ mb: 0.75, alignItems: "center" }}>
              <Box sx={{ width: 20, height: 2, borderRadius: 1, bgcolor: "primary.main" }} />
              <Typography variant="overline" color="primary.light">
                {eyebrow}
              </Typography>
            </Stack>
          )}
          <Typography
            component="h1"
            variant="h4"
            sx={{
              mt: 0.25,
              fontSize: { xs: "1.9rem", sm: "2.25rem" },
              textWrap: "balance",
            }}
          >
            {title}
          </Typography>
          {description && (
            <Typography
              variant="body2"
              color="text.secondary"
              sx={{ mt: 1, maxWidth: 760, lineHeight: 1.75, textWrap: "pretty" }}
            >
              {description}
            </Typography>
          )}
        </Box>
        {action && <Box sx={{ flexShrink: 0, alignSelf: { xs: "flex-start", sm: "auto" } }}>{action}</Box>}
      </Stack>
    </Box>
  );
}
