---
type: system
id: "village-economy-model"

---

# Village Economy Model and Ledger

## Monthly processing sequence
1. Advance physical village conditions and monthly resource effects.
2. Calculate population, workforce, wages and food demand.
3. Allocate the configured relief budget to the least wealthy households first.
4. Pay requested wages from the public treasury; unpaid payroll is recorded.
5. Collect household tax after wages and add it to the treasury.
6. Transfer rice from field reserve into the cooperative shop as required.
7. Process household food purchases from shop inventory.
8. Use bounded credit after household wealth is exhausted.
9. Charge monthly interest on existing household debt.
10. Record food consumption, shortage, relief, purchases, debt, taxes, wages and treasury movement.

## Price formation
The rice price is based on demand relative to supply and is constrained by the configured minimum/maximum price factors. It is not a random price roll.

## Separate ownership
- Treasury: public funds.
- Shop cash and inventory: owned by each shop.
- Household wealth, food and debt: owned by each household.
- Resource stock: owned by each regional resource node.

Rice moved from the field resource into shop stock is a transfer, not a duplicate quantity.

## Implementation boundary
The model is a deterministic domain foundation. Durable storage, player-facing trade, credit collection, payroll UI and server-authoritative shared market transactions remain future integration work.
