"use client";

import { useEffect, useState } from "react";
import { Alert, Button, Card, CardContent, Chip, Divider, Stack, Typography } from "@mui/material";
import type { EconomySnapshot } from "@/server/game/economy";

type Props = { characterId: string; locationId: string; onRefresh: () => void };
type ApiResponse = { economy?: EconomySnapshot; error?: string };

export function EconomyPanel({ characterId, locationId, onRefresh }: Props) {
  const [snapshot, setSnapshot] = useState<EconomySnapshot | null>(null);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");


  async function act(path: string, body: Record<string, string | number>) {
    setBusy(path + JSON.stringify(body));
    setError("");
    setMessage("");
    try {
      const response = await fetch(path, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...body, characterId, actionId: crypto.randomUUID() }),
      });
      const result = await response.json() as ApiResponse;
      if (!response.ok || !result.economy) throw new Error(result.error ?? "Economy action could not be completed.");
      setSnapshot(result.economy);
      setMessage("Transaction completed. World time advanced.");
      onRefresh();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Economy action could not be completed.");
    } finally {
      setBusy("");
    }
  }

  useEffect(() => {
    let cancelled = false;
    void fetch("/api/economy?characterId=" + encodeURIComponent(characterId), { cache: "no-store" })
      .then(async (response) => {
        const result = await response.json() as ApiResponse;
        if (!response.ok || !result.economy) throw new Error(result.error ?? "Economy state could not be loaded.");
        if (!cancelled) {
          setError("");
          setSnapshot(result.economy);
        }
      })
      .catch((caught: unknown) => {
        if (!cancelled) setError(caught instanceof Error ? caught.message : "Economy state could not be loaded.");
      });
    return () => { cancelled = true; };
  }, [characterId, locationId]);

  const inventory = snapshot?.inventory ?? [];
  const quantityOf = (itemId: string) => inventory.find((item) => item.itemId === itemId)?.quantity ?? 0;

  return (
    <Card variant="outlined">
      <CardContent>
        <Stack spacing={2}>
          <Stack direction={{ xs: "column", sm: "row" }} sx={{ alignItems: { sm: "center" }, justifyContent: "space-between" }} spacing={1}>
            <Stack spacing={0.5}>
              <Typography variant="overline" color="text.secondary">M3 · Economy and professions</Typography>
              <Typography variant="h5" component="h2">Market and crafting</Typography>
              <Typography variant="body2" color="text.secondary">{snapshot?.player.locationName ?? "Loading market…"}</Typography>
            </Stack>
            {snapshot ? <Chip color="warning" variant="outlined" label={snapshot.player.currency + " copper"} /> : null}
          </Stack>
          {error ? <Alert severity="error">{error}</Alert> : null}
          {message ? <Alert severity="success">{message}</Alert> : null}
          <Stack spacing={1}>
            <Typography variant="h6">Local market</Typography>
            {snapshot?.markets.length ? snapshot.markets.map((market) => (
              <Stack key={market.itemId} direction={{ xs: "column", sm: "row" }} spacing={1} sx={{ alignItems: { sm: "center" }, justifyContent: "space-between", borderBottom: 1, borderColor: "divider", py: 1 }}>
                <Stack spacing={0.25}>
                  <Typography sx={{ fontWeight: 600 }}>{market.name}</Typography>
                  <Typography variant="body2" color="text.secondary">Stock {market.stock} · Buy {market.unitPrice} copper · Sell {market.sellPrice} copper</Typography>
                  <Typography variant="caption" color="text.secondary">Owned: {quantityOf(market.itemId)}</Typography>
                </Stack>
                <Stack direction="row" spacing={1}>
                  <Button size="small" variant="contained" disabled={Boolean(busy) || market.stock < 1 || (snapshot.player.currency < market.unitPrice) || (!market.stackable && quantityOf(market.itemId) > 0)} onClick={() => void act("/api/economy/buy", { itemId: market.itemId, quantity: 1 })}>Buy 1</Button>
                  <Button size="small" variant="outlined" disabled={Boolean(busy) || quantityOf(market.itemId) < 1} onClick={() => void act("/api/economy/sell", { itemId: market.itemId, quantity: 1 })}>Sell 1</Button>
                </Stack>
              </Stack>
            )) : <Typography color="text.secondary" variant="body2">No merchant stock is listed at this location.</Typography>}
          </Stack>
          {inventory.length ? (
            <>
              <Divider />
              <Stack spacing={1}>
                <Typography variant="h6">Inventory and consumables</Typography>
                {inventory.map((item) => item.useEffect ? (
                  <Stack key={item.itemId} direction="row" spacing={1} sx={{ alignItems: "center", justifyContent: "space-between" }}>
                    <Stack spacing={0.25}>
                      <Typography sx={{ fontWeight: 600 }}>{item.name} × {item.quantity}</Typography>
                      <Typography variant="caption" color="text.secondary">
                        {item.useEffect.kind === "heal" ? "Restores HP · " + item.useEffect.diceExpression : "Usable item"}
                      </Typography>
                    </Stack>
                    <Button size="small" variant="contained" disabled={Boolean(busy) || item.quantity < 1}
                      onClick={() => void act("/api/economy/use", { itemId: item.itemId })}>
                      Use
                    </Button>
                  </Stack>
                ) : null)}
                {!inventory.some((item) => item.useEffect) ? (
                  <Typography variant="body2" color="text.secondary">No consumable items available.</Typography>
                ) : null}
              </Stack>
            </>
          ) : null}
          <Divider />
          <Stack spacing={1}>
            <Typography variant="h6">Crafting stations</Typography>
            {snapshot?.recipes.map((recipe) => (
              <Card key={recipe.id} variant="outlined">
                <CardContent>
                  <Stack spacing={1}>
                    <Stack direction={{ xs: "column", sm: "row" }} sx={{ justifyContent: "space-between" }} spacing={1}>
                      <Stack spacing={0.25}>
                        <Typography sx={{ fontWeight: 600 }}>{recipe.name}</Typography>
                        <Typography variant="caption" color="text.secondary">{recipe.station} · Recipe v{recipe.version}</Typography>
                      </Stack>
                      <Chip size="small" label={recipe.available ? "Ready to craft" : "Requirements missing"} color={recipe.available ? "success" : "default"} />
                    </Stack>
                    <Typography variant="body2">{recipe.description}</Typography>
                    <Typography variant="body2" color="text.secondary">
                      Requires: {recipe.ingredients.map((item) => item.quantity + " × " + item.name).join(", ")}
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      Produces: {recipe.output.quantity} × {recipe.output.name}
                    </Typography>
                    {recipe.missingIngredients.length ? <Typography variant="caption" color="text.secondary">Missing: {recipe.missingIngredients.join(", ")}</Typography> : null}
                    {!recipe.available && locationId !== "loc-kaifeng" ? <Typography variant="caption" color="text.secondary">Crafting is available in Kaifeng.</Typography> : null}
                    <Button variant="outlined" disabled={Boolean(busy) || !recipe.available} onClick={() => void act("/api/economy/craft", { recipeId: recipe.id })}>Craft {recipe.output.name}</Button>
                  </Stack>
                </CardContent>
              </Card>
            ))}
          </Stack>
          {snapshot?.recentTransactions.length ? (
            <>
              <Divider />
              <Typography variant="subtitle2">Recent transactions</Typography>
              {snapshot.recentTransactions.slice(0, 5).map((event) => (
                <Typography key={event.id} variant="body2" color="text.secondary">
                  {event.eventType.toUpperCase()} · {new Date(event.createdAt).toLocaleString()}
                </Typography>
              ))}
            </>
          ) : null}
        </Stack>
      </CardContent>
    </Card>
  );
}

