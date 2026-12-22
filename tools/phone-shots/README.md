# Demo phone pictures

`AIE/AIE/Content/images/phone/{en,ar}-{home,program,pass,map,passport,account,assistant}.webp` are pictures of the real app
(390 x 844 viewport, device scale 1.5, WebP) shown inside the 3D phone on the Home page. They are not a live app.

How they were made (redo when the app's look changes):

1. Run the app (`SAIRH-App-latest`, `start-app.ps1`, http://localhost:5080).
2. Open each screen in a 390 x 844 browser at scale 1.5 with Reduced Motion on, once with `localStorage['sairh.arabic']` set (Arabic).
3. Do not sign in with a real account. Answer `/api/me` with a made-up user ("Summit Guest", guest@example.com) who has a
   confirmed free pass and no stamps.
4. The pictures are public, so they show nothing that is not announced. Before each screenshot, change the page:
   - Home: replace the booth and sponsor counts with "Booth details will be announced" and blank the three countdown digits
     (`Content/js/phone-demo.js` draws the live ones over the picture).
   - Pass: hide the booth progress, the fee and payment card, "Add to Wallet" and the signed-in line.
   - Map: put "Booths will be announced" in place of the floor plan.
   - Passport: hide the stamp counts and say that stamps start when the booths are announced.
   - Account: hide the Sponsors row. Assistant: call the partners topic "Partners and Exhibition".
5. Save as WebP (about 25-45 KB each).

Hotspot positions in `phone-demo.js` are in app screen units (390 x 844); if the app's header or bottom bar moves, update `rectsFor`.
