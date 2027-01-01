# HUSTL3R Virtual Store

A walk-in 3D store: look around the room, step up to a wall, pick a piece, add it to the cart.

```bash
npm install
npm run dev      # http://localhost:3000
npm run build    # static site in /out
npm start        # serves /out
```

## Changing the store

- **Products:** `data/products.ts` holds names, prices, colorways, sizes and image paths. The order there is the order on the wall.
- **Images:** replace any file in `public/products/`, keeping its name. Use a square, transparent PNG, 800px or larger, with the product facing front. Flat images are given depth automatically (`lib/art.ts`).
- **Room:** wall positions, camera distances and the pop-forward pose are in `lib/layout.ts`.
- **Logo:** `lib/logo.ts` was traced from a garment photo. Swap in the original vector when available.

## Assumptions

- The brief described a Nike store. This is built as HUSTL3R University instead: no Nike marks, product names or slogans. Colors and order follow the brief.
- All products, prices and images are placeholders. The Crest Crewneck is based on the real garment.
- Clothing uses XS to XXL. Caps, shoes and bags use sizes that suit them.
- Checkout is a demo: it takes no payment and places no order. The cart is saved in the browser.
- The header and wall logo use the brand's own lettering in place of a bold italic condensed wordmark.
- With "reduce motion" switched on, the camera cuts between views instead of gliding.
