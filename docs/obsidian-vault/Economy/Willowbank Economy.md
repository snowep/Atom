---
type: economy
id: "willowbank-economy"
population: 86
treasury: 240
public_food_stores: 20
---

# Willowbank Economy

## Settlement baseline
- Population: 86 residents.
- Prosperity: 58/100.
- Public trust: 62/100.
- Safety: 68/100.
- Public treasury: 240 coins.
- Public grain reserve: 20 food units.
- Households: 4.
- Working adults: 44.

## Household balance sheets
- [[Households/Lin Household]]: 5 residents, 2 workers, 42 coins wealth, 48 food units, 0 coins debt. weaving, herbal apprenticeship and household care.
- [[Households/Rulan Household]]: 4 residents, 2 workers, 56 coins wealth, 52 food units, 0 coins debt. herbal medicine, treatment and preservation.
- [[Households/Farmer Household]]: 46 residents, 24 workers, 38 coins wealth, 61 food units, 0 coins debt. rice farming, seed keeping and field maintenance.
- [[Households/Smith Household]]: 31 residents, 16 workers, 51 coins wealth, 44 food units, 0 coins debt. smithing, tool repair and agricultural implements.

## Monthly policy
- Wage: 4 coins per worker per month.
- Tax: 500 basis points (5%).
- Food demand: 2 units per person per month.
- Base rice price: 3 coins per unit.
- Public relief budget: 8 food units per month.
- Household credit limit: 16 coins per household.
- Monthly debt interest: 200 basis points (2%).
- Rice price band: 0.7x to 1.5x the base price.

## Shops
- [[Economy/Willowbank Rice Cooperative]]
- [[Economy/Willowbank Herbalist Stall]]
- [[Economy/Willowbank Smithy]]

## Resources
[[Economy/Willowbank Resources]]

## Monthly settlement accounting
The monthly reducer advances physical village conditions, calculates payroll and food demand, distributes public relief to the least wealthy households, pays wages up to treasury capacity, collects taxes, transfers field rice to the cooperative shop, resolves household purchases and bounded credit, charges debt interest, and records food shortages and treasury changes.

## Implementation boundary
This is a deterministic domain simulation, not yet a persisted shared economy. The monthly ledger and shop inventory are not yet connected to the player save, online multiplayer authority, or a complete player-facing shop UI. Do not mistake opening stock for a live market ledger.
