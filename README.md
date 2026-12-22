# minascleaningservices.net

The website for Mina's Cleaning Services. Plain HTML, CSS and JavaScript with nothing to build: GitHub Pages serves these files as they are.

- `index.html`: all the text, the services and the contact details
- `styles.css`: colors, type and layout
- `main.js`: the menu, the before and after sliders, the 3D uniform, the scroll movement and the quote form
- `logo.svg`, `favicon.svg`: the logo, traced from a 500 px PNG. Replace them if the original vector file turns up.
- `images/`: photos. `job-aircraft`, `job-cockpit`, `job-house`, `job-walkway`, `job-restaurant` and `job-tent` come from original files. The other `job-*`, `before-*` and `after-*` photos were captured from the business's Instagram; replace them with the originals under the same names when you have them. `carpet`, `kitchen` and `restroom` are CC0 stock photos, which need no credit. Check the license before adding any other stock photo.
- `images/uniform.webp`: the back of the uniform shirt at the top of the page, cut out of a photo of the real shirt and reshaped to look worn. `uniform-depth.png` says how far each part sticks out, so `main.js` can turn it in 3D. Replace the two together.
- `videos/`: short silent clips cut from the original job videos. They play while on screen.
- The service area map is an SVG in `index.html` (California county shapes, Natural Earth highways) with one circle, 120 miles around downtown Los Angeles. `places.js` lets visitors check a city or ZIP. To change the radius, change `data-miles`, the circle and the text together.
- Partners: that section in `index.html` is hidden until there are real names. Add the logos and remove `hidden`.
- `og.png`: the picture shown when someone shares the link
- `CNAME`: ties the site to its domain. Don't delete it.

The phone number and email appear in several places in `index.html`, and once in `main.js`. Search for them and change every one.

The quote form writes an email in the visitor's own email app. Nothing is stored or sent by the site itself.

To preview: run `python3 -m http.server` in this folder and open http://localhost:8000.

CC0 photo sources (Wikimedia Commons): `kitchen` "Kitchen (Unsplash).jpg", `carpet` "120 E 8th St, Los Angeles, United States (Unsplash).jpg", `restroom` "Baños del Mazatlán International Center, 3 de febrero de 2023.jpg".
