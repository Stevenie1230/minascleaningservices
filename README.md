# minascleaningservices.net

The website for Mina's Cleaning Services. Plain HTML, CSS and JavaScript with nothing to build: GitHub Pages serves these files as they are.

- `index.html`: all the text, the services and the contact details
- `styles.css`: colors, type and layout
- `main.js`: the menu, the before and after sliders, the intro and the 3D uniform, the ribbon, the scroll movement and the quote form
- `logo.svg`, `favicon.svg`: the logo, traced from a 500 px PNG. Replace them if the original vector file turns up.
- `images/`: photos. `job-aircraft`, `job-cockpit`, `job-house`, `job-walkway`, `job-restaurant` and `job-tent` come from original files. The other `job-*`, `before-*` and `after-*` photos were captured from the business's Instagram; replace them with the originals under the same names when you have them. `carpet`, `kitchen` and `restroom` are CC0 stock photos, which need no credit. Check the license before adding any other stock photo.
- The uniform: `images/shirt.webp` is the owner's picture of a man wearing the shirt, seen from the back, enlarged and cut out of its background. The picture was made with an AI image tool, so it is not a real person or a real photo. `images/shirt-depth.bin` holds how far each point of it stands out, and `main.js` uses it to turn him a little towards the text and to follow the pointer. On the finished page he stands on the right, on light blue, with the business name on the left. `images/shirt-light.webp` holds the shape and edges for the soft light around the shirt. `images/shirt-logo.webp` is the print alone, for the first seconds. Browsers without WebGL and visitors who ask for reduced motion see `shirt.webp` as a still picture. His place and size are set on `.shirt` in `styles.css`; `--turn`, `--cloth` and `--ink` on `.hero` set the turn and how bright the shirt and its print are.
- The intro (logo on black, the logo becomes the print on his back, a small zoom out, the light comes on, then he moves to the right as the text appears) is in the last part of `main.js`. It plays when the page is opened at the top. To turn it off, remove `" intro"` from the short script at the top of `index.html`.
- Our work: the photos are one list in `index.html`. To add one, copy an `<li>`; the first photo grows to the full width, the first five show, and the rest wait behind "Show more photos". The About us photos are a list of `<img>` tags; the `alt` text is shown as the caption.
- The site is made to be easy for older visitors: no text under 17 px, buttons at least 44 px high with words on them, and nothing that only works by dragging. Keep it that way when you add something.
- `fonts/`: Michroma for the name (close to the logo's lettering) and Host Grotesk for everything else. Both are free under the Open Font License; keep the two `OFL-*.txt` files with them. `--a` to `--c` in `styles.css` are the widths of the three lines of the name, so change them if that font changes.
- The blue ribbon behind About us is drawn by `main.js` from the short lists of points in `LINES`, one for laptops and one for iPads and phones.
- `videos/`: short silent clips cut from the original job videos. They play while on screen.
- The service area map is an SVG in `index.html` (California county shapes, Natural Earth highways) with one circle, 120 miles around downtown Los Angeles. `places.js` lets visitors check a city or ZIP. To change the radius, change `data-miles`, the circle and the text together.
- Partners: that section in `index.html` is hidden until there are real names. Add the logos and remove `hidden`.
- `og.png`: the picture shown when someone shares the link
- `CNAME`: ties the site to its domain. Don't delete it.

The phone number and email appear in several places in `index.html`, and once in `main.js`. Search for them and change every one.

The quote form writes an email in the visitor's own email app. Nothing is stored or sent by the site itself.

To preview: run `python3 -m http.server` in this folder and open http://localhost:8000.

CC0 photo sources (Wikimedia Commons): `kitchen` "Kitchen (Unsplash).jpg", `carpet` "120 E 8th St, Los Angeles, United States (Unsplash).jpg", `restroom` "Baños del Mazatlán International Center, 3 de febrero de 2023.jpg".
