# Orthopaedics Lab Management System

This repository contains the GitHub Pages entry page and the source files for the Google Apps Script web application.

## Current implementation

- `apps-script/Code.gs` — server-side application, Google Sheets data store, role checks, key approvals, key issue/return audit.
- `apps-script/Index.html` — mobile-friendly web interface served by Apps Script.
- `index.html` — GitHub Pages landing page (will point to the deployed Apps Script application after its URL is configured).
- `.github/workflows/deploy-pages.yml` — GitHub Pages deployment.

The Apps Script application is designed for:
- Admin / Lab In-charge: add doctors, issue personal doctor links, view all records, confirm physical key issue and return.
- HoD: approve or reject key requests.
- Doctor: register lab entry, request a key, and maintain a daily equipment/training logbook through an individual link.
- Three initial equipment placeholders, which can be renamed in the Google Sheet.

## One-time setup

1. Open [Google Apps Script](https://script.google.com/) while signed in to the Google account that will own the records.
2. Create a **New project** and name it `Orthopaedics Lab Management System`.
3. Open the repository folder `apps-script`:
   - Copy `Code.gs` into the Apps Script file named `Code.gs`.
   - In Apps Script, click **+ → HTML**, name the file exactly `Index`, and copy `Index.html` into it.
4. In the Apps Script editor, select the function `setupSystem` and click **Run**. Approve the requested Google Sheets permissions.
5. Open **Execution log**. Save the spreadsheet URL, Admin access code, and HoD access code somewhere safe. These codes are generated once and are not stored in the public GitHub repository.
6. Click **Deploy → New deployment → Web app**:
   - Execute as: **Me**
   - Who has access: **Anyone** (if this option is available for your Google account)
   - Click **Deploy** and authorize if asked.
7. Copy the deployed web app URL. Open it in a browser. Use the Admin access code to log in.
8. In Admin → Doctors, add each doctor's name and department. Copy and send that doctor their individual link.
9. Rename the three placeholder equipment rows in the generated Google Sheet's **Equipment** tab. Do not change the header row or column order.

## Important operating notes

- Keep the Google Sheet private to the Lab In-charge / authorized record keepers. Doctors use the web app; they do not need direct Sheet access.
- A doctor link is a bearer link: anyone who receives or is forwarded that link can use that doctor's workspace. If a link is shared too widely, deactivate that doctor in the Doctors tab of the Sheet.
- Admin and HoD access codes are generated in Apps Script Script Properties and are not embedded in the website source.
- Do not enter patient names, patient identifiers, diagnoses, or other patient information. The logbook is for equipment use and training activity only.
- The HoD can decide only Pending requests. Admin can record physical key issue only after HoD approval, and can confirm return after issue.
- The current build records decisions and key handover in the shared Google Sheet. Email/SMS/WhatsApp notifications are not yet configured.
- The Google Apps Script app is the working application interface because it can call server-side functions directly. GitHub remains the source repository and Pages entry point.

## Troubleshooting

- If `setupSystem` has already run, running it again will reuse the existing spreadsheet and access codes.
- If the web app says the system is not initialized, run `setupSystem` once from the Apps Script editor.
- If a doctor link is inactive or invalid, Admin should check the matching doctor row in the **Doctors** tab.
