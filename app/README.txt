NFIL3D App — Demo v1  (source export)
=====================================
Exported: 2026-12-02
Artifact: https://claude.ai/artifact/EPVHNXipxfmLT4tRJYKgEb

WHAT'S IN THIS ZIP
------------------
project/
  Main.dc.html      The whole interactive app — every screen, all logic,
                    the product catalog, models, quiz and guides data.
                    This is the file you "play".
  Login.dc.html     Thin artboard that opens Main at the Login screen.
  Home.dc.html      Opens Main at Home.
  Shop.dc.html      Opens Main at Shop.
  Community.dc.html Opens Main at the Models feed.
  Model.dc.html     Opens Main at Model detail.
  Printer.dc.html   Opens Main at Pair printer.
  Quiz.dc.html      Opens Main at the weekly quiz.
  Profile.dc.html   Opens Main at Profile.
  canvas.json       Canvas layout: board positions, titles and the
                    "to confirm with Granth" note.

The 8 small .dc.html files are not separate screens — each one just
imports Main.dc.html and starts it on a given screen
(<dc-import name="Main" start="..."></dc-import>).

NOT INCLUDED (and why)
----------------------
1. Product/model IMAGES. They are referenced as hosted assets
   (src="/_blob/<hash>"), not stored as files in the project. They
   render inside the Claude artifact runtime; they are not bundled here.
2. The DC RUNTIME (artifact-type/app.js, app.css, dc-runtime.js, i18n,
   support.js, etc.). That is the generic Claude "design canvas" engine,
   not NFIL3D content, and it's several MB. The .dc.html files reference
   support.js, so opening them directly in a plain browser will NOT run —
   they only play inside the Claude artifact.

HOW TO USE THIS EXPORT
----------------------
- To keep editing the live, playable prototype: use the artifact link above.
- This zip is the source of record / backup of the screens and data.
- If you want a standalone build that runs offline (plain HTML/CSS/JS,
  no Claude runtime), ask and I'll produce that separately.

OPEN ITEMS (from the canvas note)
---------------------------------
- Mini-N / N1 / N2: Wi-Fi? Firmware (Marlin / Klipper / own)? — confirm with Granth
- N2 "online or SD/pendrive" — is online = USB to PC?
- N1 spec lists both 120 and 200 mm/s — which is correct?
- Website 3D-pen prices differ between category and product pages;
  app uses product-page prices.
- Splash animation is 5s — recommend cutting to ~2–2.5s. Pending: SVG logo, brand guide.
