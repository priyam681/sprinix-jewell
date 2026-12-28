# Filigree: what is left before submission

## Test data
1. Import `test-data/sample-variant-product.csv` (Products, then Import). The product is active, so delete it after testing.
2. Create a gift card product (Products, then Gift cards).
3. Create a blog article and turn comments on.
4. Turn on Bogus Gateway or Shopify Payments test mode.

## Manual checks
- [ ] Choose a variant: price, image and swatch update
- [ ] Send a gift card to a recipient and add it to the cart
- [ ] Post a blog comment
- [ ] Add to cart, change quantity in the drawer and cart page
- [ ] Account button, search, quick view, mobile menu
- [ ] Keyboard only: menus, popups and forms

## Outside the theme code
- [ ] Demo store (client transfer store from the Dev Dashboard) with real content
- [ ] Publish the documentation at the URL in `config/settings_schema.json`
- [ ] Public support contact form with: first and last name, email, store URL
      (example: http://www.storename.myshopify.com), theme name, subject,
      problem description, file upload, auto-reply after sending
- [ ] Reply to support requests within 2 business days
- [ ] Check that the name "Filigree" is free on themes.shopify.com

## Build the ZIP
`python3 scripts/build-theme-store-zip.py` creates `release/Filigree-1.0.0.zip`.

## Prepared files
- `docs/publish/theme-documentation.html` and `docs/publish/support.php`: upload both to the website, then set `theme_documentation_url` in `config/settings_schema.json` to the public address and rebuild the ZIP
- `docs/submission/listing.md`: release notes, tagline, alt text, testing instructions
- `docs/submission/licenses.md`: asset sources still to confirm
- `release/screenshots-draft/`: drafts from the development store; retake on the demo store
