"use client";

import { Button, Container, Stack, Alert, Typography } from "@mui/material";

type RouteErrorProps = {
  title: string;
  description: string;
  reset: () => void;
};

export function RouteError({ title, description, reset }: RouteErrorProps) {
  return (
    <Container maxWidth="md" sx={{ py: 6 }}>
      <Stack spacing={2}>
        <Typography variant="h4" component="h1">{title}</Typography>
        <Alert severity="error">{description}</Alert>
        <Button variant="contained" onClick={reset} sx={{ alignSelf: "flex-start" }}>
          Try again
        </Button>
      </Stack>
    </Container>
  );
}
