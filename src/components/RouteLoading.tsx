import { Container, Skeleton, Stack, Typography } from "@mui/material";

export function RouteLoading({ title }: { title: string }) {
  return (
    <Container maxWidth="lg" sx={{ py: 4 }}>
      <Stack spacing={3} role="status" aria-busy="true">
        <Typography variant="h4" component="h1">{title}</Typography>
        <Skeleton variant="rounded" height={112} />
        <Stack direction={{ xs: "column", md: "row" }} spacing={2}>
          <Skeleton variant="rounded" height={190} sx={{ flex: 1 }} />
          <Skeleton variant="rounded" height={190} sx={{ flex: 1 }} />
          <Skeleton variant="rounded" height={190} sx={{ flex: 1 }} />
        </Stack>
        <Skeleton variant="rounded" height={240} />
      </Stack>
    </Container>
  );
}
