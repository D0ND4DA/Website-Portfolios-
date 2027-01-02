# HUSTL3R Virtual Store

A walk-in 3D store: look around the room, step up to a wall, pick a piece, add it to the cart.

```bash
npm install
npm run dev      # http://localhost:3000
npm run build    # static site in /out
npm start        # serves /out
```

## Changing the store

- **Products:** `data/products.ts` holds names, prices, colorways, sizes, cloth and fit. The order there is the order on the wall.
- **Colours and prints:** `lib/looks.ts` says which 3D pattern each product is cut from, its fabric, and the colour of every part. Change a hex value and the 3D piece changes.
- **Artwork:** finished prints are in `public/prints/`, and `prints` in `lib/looks.ts` says which goes on which part of a garment (front, chest, back, sleeve, leg). The campaign posters on the wall are in `public/posters/`.
- **Cloth detail:** tees and crewnecks keep their folds, seams and stitching in `public/cloth/` (a normal map and an occlusion map each). `lib/cut.json` holds where each print area sits, and `lib/tailor.ts` mixes the artwork into the fabric.
- **Using a photo instead:** put a square, transparent, front-facing PNG (800px or larger) in `public/products/` and delete that product's entry in `lib/looks.ts`. The photo is then given depth and hung in the store (`lib/relief.ts`). If you keep the entry, the picture is only used in the cart.
- **Room:** wall positions, display scale and the pop-forward pose are in `lib/layout.ts`. The light in `public/room/` was calculated in advance for this exact layout, so moving shelves or the rail means recalculating it.
- **Logo:** `lib/logo.ts` was traced from a garment photo. Swap in the original vector when available.

Models and the room are stored gzipped (`.glb.gz`) and unpacked in the browser. They work whether or not the host adds its own compression header.

## Credits

- **Fabric, oak, plaster and concrete textures:** [Poly Haven](https://polyhaven.com), CC0.
- Garments, hats and the room were made for this project.

## Assumptions

- The brief described a Nike store. This is built as HUSTL3R University instead: no Nike marks, product names or slogans. Colors and order follow the brief.
- The clothing follows photos of the real garments. The Chasing Paper print was redrawn as vectors; the Rose and Sea to Sea prints were cut out of the photos, so swap in the original files when available.
- The tee shape is measured from the brand's 360 product sheet of the orange Rose Tee, and every tee uses it.
- Both crewnecks are measured from the brand's 360 product sheet of the Gold Varsity Crewneck. Its lettering and crest were redrawn as vectors from that sheet.
- The joggers are measured from their own 360 sheet. Its left-side view misspells the leg print as "HUSTL3H"; the store uses the correct spelling.
- Tees are $35, and crewnecks and joggers $40, as set by the owner. The fitted hats' designs and prices are placeholders, and so are most product names.
- Cloth and fit descriptions are placeholders too.
- Clothing uses XS to XXL. Hats use fitted sizes, 7 to 8.
- Checkout is a demo: it takes no payment and places no order. The cart is saved in the browser.
- The header and wall logo use the brand's own lettering in place of a bold italic condensed wordmark.
- With "reduce motion" switched on, the camera cuts between views instead of gliding.
