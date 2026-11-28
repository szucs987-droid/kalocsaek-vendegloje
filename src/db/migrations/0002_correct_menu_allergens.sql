-- Add verified markings without replacing other allergen codes.
UPDATE menu_items
SET allergens = CASE
      WHEN TRIM(COALESCE(allergens, '')) = '' THEN '6'
      ELSE RTRIM(TRIM(allergens), ',') || ',6'
    END,
    updated_at = datetime('now')
WHERE category = 'Sültes tálak'
  AND name IN ('Szerelmes tál', '1957 Retró tál')
  AND instr(',' || replace(COALESCE(allergens, ''), ' ', '') || ',', ',6,') = 0;

UPDATE menu_items
SET allergens = CASE
      WHEN TRIM(COALESCE(allergens, '')) = '' THEN '4'
      ELSE RTRIM(TRIM(allergens), ',') || ',4'
    END,
    updated_at = datetime('now')
WHERE category = 'Sültes tálak'
  AND name = '1957 Retró tál'
  AND instr(',' || replace(COALESCE(allergens, ''), ' ', '') || ',', ',4,') = 0;

UPDATE menu_items
SET allergens = CASE
      WHEN TRIM(COALESCE(allergens, '')) = '' THEN '2'
      ELSE RTRIM(TRIM(allergens), ',') || ',2'
    END,
    updated_at = datetime('now')
WHERE category = 'Saláták, savanyúk'
  AND name = 'Tejfölös uborkasaláta'
  AND instr(',' || replace(COALESCE(allergens, ''), ' ', '') || ',', ',2,') = 0;
