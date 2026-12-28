INSERT OR IGNORE INTO "world_markets"
  ("id", "world_id", "location_id", "item_id", "stock", "base_price", "current_price", "supply", "demand", "updated_at")
SELECT 'market-kaifeng-straight-sword', 'murim-world-01', 'loc-kaifeng', 'straight-sword', 3, 35, 35, 3, 3, CAST(strftime('%s','now') AS INTEGER) * 1000
FROM "worlds" WHERE "id" = 'murim-world-01'
UNION ALL
SELECT 'market-kaifeng-spear', 'murim-world-01', 'loc-kaifeng', 'spear', 3, 30, 30, 3, 3, CAST(strftime('%s','now') AS INTEGER) * 1000
FROM "worlds" WHERE "id" = 'murim-world-01'
UNION ALL
SELECT 'market-kaifeng-staff', 'murim-world-01', 'loc-kaifeng', 'wooden-staff', 5, 8, 8, 5, 5, CAST(strftime('%s','now') AS INTEGER) * 1000
FROM "worlds" WHERE "id" = 'murim-world-01'
UNION ALL
SELECT 'market-kaifeng-shortbow', 'murim-world-01', 'loc-kaifeng', 'shortbow', 2, 25, 25, 2, 2, CAST(strftime('%s','now') AS INTEGER) * 1000
FROM "worlds" WHERE "id" = 'murim-world-01'
UNION ALL
SELECT 'market-kaifeng-leather-armor', 'murim-world-01', 'loc-kaifeng', 'leather-armor', 2, 22, 22, 2, 2, CAST(strftime('%s','now') AS INTEGER) * 1000
FROM "worlds" WHERE "id" = 'murim-world-01'
UNION ALL
SELECT 'market-kaifeng-shield', 'murim-world-01', 'loc-kaifeng', 'shield', 3, 15, 15, 3, 3, CAST(strftime('%s','now') AS INTEGER) * 1000
FROM "worlds" WHERE "id" = 'murim-world-01'
UNION ALL
SELECT 'market-kaifeng-rations', 'murim-world-01', 'loc-kaifeng', 'travel-rations', 20, 2, 2, 20, 20, CAST(strftime('%s','now') AS INTEGER) * 1000
FROM "worlds" WHERE "id" = 'murim-world-01';
