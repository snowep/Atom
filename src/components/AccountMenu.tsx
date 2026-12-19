"use client";

import { Avatar, Button, Chip, CircularProgress, Stack, Tooltip, Typography } from "@mui/material";
import { signIn, signOut, useSession } from "next-auth/react";

export default function AccountMenu({ enabled }: { enabled: boolean }) {
  if (!enabled) {
    return (
      <Tooltip title="Configure AUTH_GOOGLE_ID, AUTH_GOOGLE_SECRET, AUTH_SECRET, and AUTH_DRIZZLE_URL to enable online accounts.">
        <Chip size="small" variant="outlined" label="SOLO MODE" />
      </Tooltip>
    );
  }
  return <ConfiguredAccountMenu />;
}

function ConfiguredAccountMenu() {
  const { data, status } = useSession();
  if (status === "loading") return <CircularProgress size={20} aria-label="Loading account" />;
  if (!data?.user) {
    return <Button size="small" variant="outlined" onClick={() => void signIn("google")}>Sign in with Google</Button>;
  }
  return (
    <Stack direction="row" spacing={1} sx={{ alignItems: "center" }}>
      <Avatar src={data.user.image ?? undefined} alt={data.user.name ?? "Player"} sx={{ width: 30, height: 30 }}>
        {(data.user.name ?? data.user.email ?? "P").slice(0, 1).toUpperCase()}
      </Avatar>
      <Typography variant="caption" sx={{ maxWidth: 120 }} noWrap>{data.user.name ?? data.user.email}</Typography>
      <Button size="small" color="inherit" onClick={() => void signOut()}>Sign out</Button>
    </Stack>
  );
}
