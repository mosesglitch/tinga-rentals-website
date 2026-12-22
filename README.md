# Tinga Rentals Website

Landing page for Tinga Rentals, which hires out tractors, ploughs and other farm equipment.

The hero plays a scroll-driven animation from the WebP frames in `frames/`: a tractor on white, then farmland and a sky appear around it as you scroll. The first frames autoplay on load. On top of it, a second canvas adds clouds, birds, pollen, exhaust smoke, the cab beacon and swaying grass (click the sky to send up birds).

Further down, the booking planner writes a WhatsApp message from the form; nothing is stored or sent by the site itself.

## Files

- `index.html`: page content
- `assets/styles.css`: all styling
- `assets/hero.js`: frame animation and the ambient layer
- `assets/site.js`: WhatsApp links, planner, menu and scroll effects
- `assets/venom.js`: the tendrils that pull the mouse to the top Book now button (`REACH` and `PULL` set how strong it is)

Fonts (Bricolage Grotesque and Figtree) load from Google Fonts, with system fonts as the fallback.

## Run locally

Open `index.html` in a browser, or serve the folder:

```
python -m http.server 8000
```

## Settings

In `assets/hero.js`:

- `KEYS`: which frame shows at which point of the scroll
- `INTRO_DURATION`: length of the autoplay intro, in milliseconds
- `SKY_TOP` / `SKY_LOW`: sky gradient colours
- `PORTRAIT`: crop, zoom and spacing of the image on phones

The WhatsApp number is `WA_NUMBER` in `assets/site.js` (the phone numbers shown on the page are in `index.html`).

Scroll length is set by `height` on `.scrolly` in `assets/styles.css` (400vh desktop, 225vh on portrait screens).
