# AR model unified refactor (phase 1 without Prisma migration)

**Status:** Phase 1 implemented. Shared write logic: [`backend/src/utils/arProductWrite.js`](../../backend/src/utils/arProductWrite.js). “No AR” clears AI, realtime, and 3D. `arPrimaryMode` in API responses via `serializeProduct` (not a DB column).

---

## Current problem summary

- **`arLevel` (`none` | `basic` | `advanced`)** is used as a *tier* that drives different admin save shapes, field visibility, and **backend** branching ([`buildArContentPayload`](../../backend/src/controllers/productController.js): e.g. `basic` strips realtime, `none` clears everything, `advanced` required for realtime in AR3D form validation).
- **Admin** and **AR3D Manager** ([`AdminProducts.js`](../../frontend/src/pages/admin/AdminProducts.js), [`AdminArContent.js`](../../frontend/src/pages/admin/AdminArContent.js)) encode overlapping but not identical rules (e.g. AR3D ties `aiTryOnEnabled` to `arLevel !== "none"`), so the **same product** can be saved differently depending on surface.
- **Storefront** [`normalizeProduct`](../../frontend/src/models/productModel.js) only loads `realtimeMode`/URLs from the API when `arLevel === "advanced"`, so “With AR + virtual” semantics are inconsistent with a field-driven model.
- **Downstream** (e.g. [`aiController`](../../backend/src/controllers/aiController.js) `arLevel === 'none'`, analytics, chatbot) use `arLevel` as a proxy for “has AR” instead of **primary mode** from `aiTryOnEnabled` / `realtime*`.

## Recommended target logic (phase 1 — no DB migration)

### Reinterpret `arLevel` (storage compatibility only)

| Stored `arLevel` | Meaning for business logic |
|------------------|----------------------------|
| `none` | **No AR** (off) |
| `basic`, `advanced`, or any other non-`none` value | **With AR** (lump “has AR” — do **not** branch features on basic vs advanced) |

**Do not** use `basic` vs `advanced` for product rules anymore. Existing rows keep their enum values; code treats all non-`none` as “AR enabled” for gating. Optional **later** Prisma cleanup: collapse enum to `none` | `enabled` (phase 2).

### Derive **primary mode** (read model — single source of truth for UI)

Conceptual states:

1. **off** — `arLevel === "none"` (and/or treat as off after write invariants; see below).
2. **ai_try_on** — `aiTryOnEnabled === true` (primary mode for try-on is AI).
3. **virtual_try_on** — `aiTryOnEnabled !== true` **and** (`realtimeMode` is `space` or `virtual_try_on` **or** required realtime fields are non-empty, per product policy).
4. **incomplete** — `arLevel !== "none"` but neither AI primary nor a complete virtual configuration (admin should surface validation).

**Virtual try-on** in this model = the **non-AI** realtime path using existing `realtimeMode` / `realtimeProvider` / `realtimeAssetId` / `realtimeEmbedUrl` / `realtimeLaunchUrl` (MyWebAR and similar). `space` vs `virtual_try_on` remain **sub-variants** of the same “virtual” primary mode; exclusivity is **AI vs realtime**, not space vs VTO.

### 3D (optional, coexists)

- `has3DModel` + `modelUrl` may be set when **With AR** for either primary mode. **No** requirement to clear 3D when switching AI ↔ virtual (unless a product decision says otherwise later).

### Write invariants (must be identical for Admin, AR3D Manager, and API)

On every **create/update** that touches AR fields (single shared helper, called from one code path in the backend):

| Target | `arLevel` | AI fields | Realtime fields | 3D fields |
|--------|-----------|-----------|-----------------|-----------|
| **off** | `none` | cleared | cleared | cleared **or** preserved per policy — **recommend:** clear 3D only if “no AR” means no 3D for Eve; if 3D should exist without AR, allow 3D with `arLevel === "none"` only if product policy allows (clarify: current code clears 3D when `arLevel === "none"` — see risks) |
| **ai_try_on** | non-`none` (e.g. keep `basic` or normalize to a single non-none sentinel in memory before save) | set as provided | **cleared** | optional preserve |
| **virtual_try_on** | non-`none` | **cleared** (incl. `aiTryOnEnabled: false`, provider/endpoint null) | set as provided | optional preserve |

**FASHN / AI try-on:** unchanged integration in [`aiTryOnService`](../../backend/src/services/aiTryOnService.js); only product configuration must ensure `aiTryOnEnabled` and provider fields when mode is AI.

**MyWebAR / realtime:** unchanged column usage; virtual mode must leave `realtimeMode` + URLs/provider/asset as today.

**Shared write shape:** Admin and AR3D Manager both send the same JSON field names; backend [`buildArContentPayload`](../../backend/src/controllers/productController.js) (or a new `normalizeArProductWrite(payload)` used inside it) applies invariants **once** so both roles cannot diverge.

---

## Exact files impacted

### Backend (single source of truth for writes + reads used by API)

- [`backend/src/controllers/productController.js`](../../backend/src/controllers/productController.js) — `buildArContentPayload`, `ALLOWED_AR_LEVELS` (keep three enum values for DB; change **logic** to basic/advanced-agnostic invariants), `buildProductMutation`, any list/detail `arLevel` usage for **filters** if they assume basic/advanced.
- New small module (recommended): e.g. `backend/src/utils/arProductWrite.js` or `backend/src/services/arProductWriteService.js` — `applyArWriteInvariants(data)` + `deriveArPrimaryMode(product)` for reuse in controllers/tests.
- [`backend/src/controllers/aiController.js`](../../backend/src/controllers/aiController.js) — gate try-on on `aiTryOnEnabled` (and not merely `arLevel`); keep FASHN path.
- [`backend/src/controllers/analyticsController.js`](../../backend/src/controllers/analyticsController.js) — replace `arLevel: { not: "none" }` where needed with “has primary mode” or `aiTryOnEnabled`/realtime predicates.
- [`backend/src/controllers/chatbotController.js`](../../backend/src/controllers/chatbotController.js) — AR phrasing from derived mode.
- [`backend/src/controllers/adminController.js`](../../backend/src/controllers/adminController.js) — product filters if AR-specific.
- Catalogue role: [`stripArFields`](../../backend/src/controllers/productController.js) / `catalogue_manager` — unchanged (still no AR edits).

### Admin UI (full product editor)

- [`frontend/src/pages/admin/AdminProducts.js`](../../frontend/src/pages/admin/AdminProducts.js) — AR section: replace basic/advanced **UX** with **mode** radio/segment: Off | AI try-on | Virtual (realtime); 3D optional; submit same payload the backend normalizes.
- May share: small helper module e.g. `frontend/src/utils/arProductForm.js` — `modeFromProduct(product)`, `payloadFromMode(form)` aligned with backend expectations.

### AR3D Manager UI

- [`frontend/src/pages/admin/AdminArContent.js`](../../frontend/src/pages/admin/AdminArContent.js) — same mode UX and validation as Admin (no duplicate divergent rules); `getArBadgeLabel` from derived mode, not `arLevel` tier.

### Storefront / shared product model

- [`frontend/src/models/productModel.js`](../../frontend/src/models/productModel.js) — `normalizeProduct`: stop requiring `arLevel === "advanced"` to read realtime; derive `aiTryOnEnabled`, `realtimeMode`, URLs; optional `arPrimaryMode` / `arIncomplete` for UI; update [`getProductImmersiveOptions`](../../frontend/src/models/productModel.js) and [`hasProductImmersiveExperience`](../../frontend/src/models/productModel.js) if “incomplete” should not show a broken primary tab.
- [`frontend/src/pages/ProductDetails.js`](../../frontend/src/pages/ProductDetails.js), [`frontend/src/components/ProductCard.js`](../../frontend/src/components/ProductCard.js), [`frontend/src/components/ImmersiveExperienceModal.js`](../../frontend/src/components/ImmersiveExperienceModal.js) — only if entry points or copy depend on basic/advanced; otherwise driven by `productModel` options.

### Analytics / other admin surfaces

- [`frontend/src/pages/admin/AdminArAnalytics.js`](../../frontend/src/pages/admin/AdminArAnalytics.js) — show derived mode or `arLevel` as “on/off” + mode column.

### Docs (phase 1 optional)

- [`docs/domain/product-types.md`](../../docs/domain/product-types.md), [`docs/domain/entities.md`](../../docs/domain/entities.md) — update when you want docs to match (not blocking code).

### Phase 2 only (later)

- [`backend/prisma/schema.prisma`](../../backend/prisma/schema.prisma) — optional enum simplification; [`prisma/seed.js`](../../prisma/seed.js), [`prisma/backfillArProductData.js`](../../prisma/backfillArProductData.js) — align seed/backfill to new **write** rules.

---

## Step-by-step implementation plan (phase 1, no migration)

1. **Add backend helper** — Implement `deriveArPrimaryMode({ arLevel, aiTryOnEnabled, realtimeMode, ... })` and `applyArWriteInvariants(payload)` (document matrix: off / AI / virtual; 3D preserved for “with AR”; **decide and document** whether off clears 3D to match current `buildArContentPayload` L622–626).
2. **Integrate in `buildArContentPayload`** — After normalizing `arLevel`, run invariants on the AR subset so **every** product create/update through `productController` gets the same result whether from Admin or AR3D.
3. **aiController** — Eligibility: `aiTryOnEnabled` + existing checks; do not use `arLevel` alone as “AR off” for try-on.
4. **Admin + AR3D forms** — Replace basic/advanced selects with **primary mode** + optional 3D; on submit send explicit `aiTryOnEnabled` + `realtimeMode` + fields; let backend clear opposite side.
5. **productModel** — Read path: load realtime for any `arLevel !== "none"` when `realtimeMode`/`realtimeUrl` data exists (not only `advanced`).
6. **Analytics / chatbot / badges** — Switch to derived mode or `arLevel !== "none"` + mode for reporting.
7. **Manual QA matrix** — Off; AI+3D; virtual+3D; incomplete AR on; FASHN try-on; MyWebAR embed; catalogue manager cannot change AR.
8. **Phase 2 (later)** — Optional Prisma `ArLevel` shrink + one-shot data migration; seed/backfill update.

---

## Risks / edge cases

- **`arLevel` coexisting with contradictory flags** (e.g. `basic` in DB, `aiTryOnEnabled: false`, realtime set): invariants on write should **normalize**; on read, `deriveArPrimaryMode` should define **precedence** (e.g. `aiTryOnEnabled === true` → AI; else if realtime **→** virtual; else incomplete).
- **“No AR” and 3D today:** `buildArContentPayload` currently clears `has3DModel`/`modelUrl` when `arLevel === "none"`. If Eve wants **3D without “AR”** in the new sense, that requires a **product decision** and a deliberate change to those lines; otherwise **keep** current behavior: off clears 3D too.
- **Legacy products** with `arLevel: advanced` and both AI and realtime in DB: first write after deploy should **apply invariants** and drop one side — **risk of data loss**; consider a one-time **read-only** report or migration script **without** schema change (SQL or admin export) to list conflicts before go-live.
- **Enum still has three non-none values in DB** — all treated as “on”; optional habit to always save a single chosen sentinel (e.g. always `basic` when AR on) to reduce confusion in raw DB viewers (cosmetic, phase 1).
- **Roles:** `ar_3d_developer` vs `admin` — both must hit the same `buildArContentPayload` path (verify [AdminArContent](...) PATCH uses same `productController` as [AdminProducts](...)).

## Working integrations (must remain)

- **FASHN** — continues to use `aiTryOnEnabled`, `aiTryOnProvider`, `aiTryOnEndpoint`, product images, env for public garment URL; invariants only ensure realtime cleared in AI mode.
- **MyWebAR / realtime** — same fields; invariants only clear AI fields in virtual mode.

---

*This document supersedes earlier AR-simplification notes that assumed an immediate Prisma `ArLevel` change. Phase 1 is intentionally **logic-only** with `arLevel` as off vs non-off.*
