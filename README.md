# TingA Rentals

Open `index.html` to view the site. It works without a build step. The rental planner, machine purchase enquiries and resale enquiries prepare separate WhatsApp messages. Customers review and send messages in WhatsApp.

## Manage machines for sale

1. Open `catalogue-editor.html` from the local project folder. This is a local editing tool. It does not need to be linked from the public site.
2. Enter the make and model, new or used condition, location, specifications and a photo. Price is in Kenyan shillings. Leave the price blank to display “Price on request”.
3. Choose **Add to catalogue**. Use **Edit** to update a machine or **Remove** for sold equipment.
4. Choose **Save catalogue** and select this site's existing `assets/machines.js` in a browser that supports direct file saving. If unavailable, choose **Download file** and replace `assets/machines.js` with the download. Keep the exact filename. Make a backup of the old file if you need to recover previous stock.
5. Refresh `index.html#sales` to check the listings. Reload the editor after replacing the file outside the editor.

The photo is resized in the browser and included in the exported catalogue. Unsaved edits live only in the editor tab. Use only public listing data. If no listings match a filter, visitors can request options by category. The category photos are illustrative.

## Publish

Deploy `index.html`, `assets/` and `frames/` together. For later stock-only updates, publish the changed `assets/machines.js` and refresh any site cache. The editor cannot change a hosted website directly. Customer offers go to TingA on WhatsApp for review and never create a listing automatically.

## Files

- `assets/site.js` handles navigation, rental bookings, the sales catalogue and WhatsApp enquiries. Update `WA_NUMBER` here and the contact links in `index.html` if the business number changes.
- `assets/editor.js` runs the local catalogue editor.
- `assets/hero.js` handles the opening scenes, dust, birds and the original tractor animation in About.
- `assets/styles.css` includes responsive layouts and reduced-motion styles.
- `assets/images/field.webp`, `harvest.webp` and `purchase.webp` are AI-generated illustrations.
- `assets/fonts/` includes Sora and Manrope with their Open Font Licenses.
