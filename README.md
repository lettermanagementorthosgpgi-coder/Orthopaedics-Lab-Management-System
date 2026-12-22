# Orthopaedics Lab Management System

An independent GitHub repository for the Orthopaedics Lab Management System interface prototype.

## Current status

This repository currently contains a **front-end demonstration only**. It illustrates the proposed Admin / Lab In-charge, HoD, and Doctor workflows:

- Lab entry registration
- Key request and HoD decision
- Physical key issue / return log concept
- Three-item equipment inventory
- Daily training / equipment-use logbook
- Activity history

## Important security limitation

GitHub Pages serves static files. This prototype has no secure authentication, backend, shared database, or private per-doctor access control. Demo data is held only in the current page's JavaScript memory and is lost on reload.

**Do not use this prototype for real doctor credentials, personal information, patient information, or confidential lab records.** It is not a production system and does not implement real approvals or key control.

A production system for doctors without GitHub accounts requires a secure authentication and server-side data layer. GitHub Pages + browser JavaScript alone cannot safely provide that. Never place a GitHub token or other secret in frontend files.

## Deploy as a GitHub Pages prototype

1. Open repository **Settings → Pages**.
2. Under **Build and deployment**, choose **Deploy from a branch**.
3. Select branch **main** and folder **/(root)**, then save.
4. After GitHub Pages publishes the site, open the URL shown in the Pages settings.

No workflow or external service is required for this static prototype.
