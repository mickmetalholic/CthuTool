# Food

Database: `https://app.notion.com/p/7f92a17281ec4997accda914fa2cd4fb`.
Data source: `collection://c145c62c-ff29-4c9f-8de8-c873092da019`.

Use the user's `Name` for an ingredient, dish, drink or product. Compare
the label, variant, `Category` (select) and `Brand` (multi-select) before
creation. Keep different flavors, brands and recipes distinct. `Tag` is a
multi-select. Reuse live options. Product verification, when requested,
uses the manufacturer's label or official product page before retailer
listings. Never infer the user's recipe from a public ingredients list.

## Select the template

The six observed templates share the name `New page`. Verify the live
template ID, icon and defaults against the intended category.

| Category | Template hint | Gray icon |
| --- | --- | --- |
| Drink | `85f6abc1-7be0-4f22-8ec1-1b125ac20f08` | drink |
| Produce | `bcfbf205-c4ff-4628-8825-49dae14c0358` | broccoli |
| Meat & Seafood | `0c158cef-a6ba-4487-aa3d-1521abef03bd` | meat |
| Pantry | `a79a2416-f30d-4881-b9bb-c1538cc78958` | chemistry |
| Dish | `be4eb4b3-a2e4-4180-a0a1-83f61ef4821c` | plate-food |
| Snack & Dessert | `3faafcec-eb90-80c6-a386-c9ca816177b8` | cupcake |

The broccoli template now defaults to Produce. Verify the live category
and recheck the created entry. Use the current effective view filters,
including advanced filters. Never rely on an old quick-filter label. A matching
icon alone cannot prove template application. Clarify an ambiguous food
category before creation.

## Recipe links

`Ingredients` and `Dishes` are reciprocal relations within Food. Match
existing ingredients, offer missing ingredients via [selection](../common/relations.md), update the dish's `Ingredients` once and verify the
inverse. Avoid self-links and cycles. A request to remove one ingredient
from a dish only unlinks it. Do not remove the ingredient page, create
missing ingredients silently or infer quantities.
