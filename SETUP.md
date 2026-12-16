# Cinema Oasis CMS
Google Cloud project: cinema-oasis-v9fqb. Enable Drive API and share the Cinema Oasis root folder with the service account as Viewer. Set repository secret GOOGLE_CREDENTIALS (service account JSON) and variable CINEMA_ROOT_FOLDER_ID (root folder ID). Keep credentials private. Never store confidential materials inside the shared CMS.
Run Actions > Test Google Drive Connection > Run workflow before deploying.
## Drive structure
01 - Film Library / any film folder / Film Information (Google Docs), poster.jpg, cover.jpg, optional Gallery folder. Images may be JPG, PNG, WebP, up to 15 MB each.
Film Information must use these plain-text labels, each on a separate line:
```
Film ID: perfect-days-2023
Title (EN): Perfect Days
Title (TH): หยุดโลกเหงาไว้ตรงนี้
Director: Wim Wenders
Duration: 124
Release Year: 2023
Country: Japan
Genre: Drama
Language: Japanese
Subtitles: Thai / English
Trailer URL:
Synopsis (TH): เรื่องย่อตัวอย่าง
Synopsis (EN): Example synopsis.
Publish: No
```
Change Publish to Yes only when all text and images are approved for public publication. Film ID must be unique lowercase letters, digits and hyphens. All supported images in Gallery will be published for approved films.
02 - Screening Programs / Screening Schedule (Google Sheets). First tab headers: film_id,date,time,status. Use plain text YYYY-MM-DD and HH:mm (Bangkok), status scheduled or cancelled. Only scheduled rows imported. No sheet means no screenings. 03 - Website Content is reserved for future integration. 04 - Branding / logo.png is downloaded at build time and displayed in the shared header. Use an approved PNG up to 15 MB; the header falls back to text if absent. The logo becomes public after deployment.
## Build and deploy
npm install; npm run dev uses local sample data. npm run build syncs when credentials are present. Production GitHub Actions requires both settings and fails rather than deploying demo data when authentication or schema fails.
Settings > Pages > Source > GitHub Actions. Run Deploy cinema website workflow; scheduled refresh is hourly on a best-effort basis. Website assets and approved content become public; no private credentials are included in the build.

## Website navigation
Now Showing: /en/ or /th/. Film Library: /en/library/ or /th/library/. Screening Schedule: /en/schedule/ or /th/schedule/ (grouped by date, selectable day, Bangkok time). Director may be blank. Publish must explicitly be Yes. Sync logs identify skipped folders and imported film IDs.
