# Cinema Oasis prototype
Run npm install then npm run dev. The project uses Astro 5 and plain CSS.
Demo screenings are fictional. Replace data before publishing as an official website.
CMS: copy src/data/cinema.json into a Google Doc as plain JSON; disable smart quotes. Share the doc with anyone with the link as viewer (only public content). Set repository Settings > Secrets and variables > Actions > Variables > GOOGLE_DOC_ID to the ID from its edit URL. The build fetches the text export, validates it and fails on bad data; without a configured ID, it uses demo data. Poster and trailer are HTTPS URLs; empty strings are allowed. Dates are YYYY-MM-DD, times HH:mm in Bangkok time.
Deployment: Settings > Pages > Source > GitHub Actions. Private repos require eligible plan. Run Actions > Deploy cinema website > Run workflow. Hourly scheduled refresh is best effort, not immediate. Website will be public in typical Pages configuration.
