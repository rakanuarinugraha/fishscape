# Recovery Notes

Recovered candidate snapshots from unreachable git objects:

- `78972294cbe4f35f3c6eb89c26d741f83b1a3214`
  - Extracted to `recovered-tree-78972294/`
  - Most complete Day 4/5 snapshot found
  - Includes:
    - auth pages
    - admin dashboard
    - cart
    - checkout
    - orders
    - product detail
    - Midtrans webhook
    - product image upload
    - email/midtrans/order helpers
    - Zustand cart store
- `c2d7c6d12400845da39620dfb75f4c049a0ad5c2`
  - Seller-oriented branch candidate
- `eb3818db411331c16e2fa3bcea87539399a02407`
  - Checkout/order/payment candidate, less complete than `78972294...`

Verification notes:

- `recovered-tree-78972294/app/page.tsx` contains the product listing homepage.
- `recovered-tree-78972294` does not build cleanly yet on current setup:
  - `app/checkout/page.tsx` references `profile.address` and `profile.phone`
  - `AuthProfile` typing appears incomplete in the recovered snapshot

Recommended next step:

- Diff `recovered-tree-78972294/` against the current workspace
- Restore the recovered source into the main app
- Fix type/runtime regressions on top of the recovered snapshot
