# Tinga Rentals Website

Landing page for Tinga Rentals, which hires out tractors, ploughs and other farm equipment.

The hero plays a scroll-driven animation from the WebP frames in `frames/`: a tractor on white, then farmland and a sky appear around it as you scroll. The first frames autoplay on load.

## Run locally

Open `index.html` in a browser, or serve the folder:

```
python -m http.server 8000
```

## Settings

In the script at the bottom of `index.html`:

- `KEYS`: which frame shows at which point of the scroll
- `INTRO_DURATION`: length of the autoplay intro, in milliseconds
- `SKY_TOP` / `SKY_LOW`: sky gradient colours
- `PORTRAIT`: crop, zoom and spacing of the image on phones

Scroll length is set by `height` on `.scrolly` (400vh desktop, 225vh on portrait screens).
