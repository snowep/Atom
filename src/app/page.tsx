import JianghuGame from "@/components/JianghuGame";

const authEnabled = Boolean(process.env.AUTH_GOOGLE_ID && process.env.AUTH_GOOGLE_SECRET && process.env.AUTH_SECRET && process.env.AUTH_DRIZZLE_URL);

export default function Home() {
  return (
    <main id="main-content" tabIndex={-1}>
      <JianghuGame authEnabled={authEnabled} />
    </main>
  );
}
