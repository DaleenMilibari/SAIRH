# Demo phone pictures

`AIE/AIE/Content/images/phone/{en,ar}-{home,program,pass,map,passport,account,assistant}.webp` are pictures of the real app
(390 x 844 viewport, device scale 1.5, WebP) shown inside the 3D phone on the Home page. They are not a live app.

How they were made (redo when the app's look changes):

1. Run the app (`SAIRH-App-latest`, `start-app.ps1`, http://localhost:5080).
2. Open each screen in a 390 x 844 browser at scale 1.5 with Reduced Motion on, once with `localStorage['sairh.arabic']` set (Arabic).
3. Do not sign in with a real account. Answer `/api/me` with a made-up user (Dr. Pixel Scan, stamps R1 R2 R3 R5 R8 S1 S4, route R3 R9 R14).
4. Rewrite the visible text in the page before the screenshot (fun data): Program titles ("The Robots Are Coming", "X-rays Faster Than Coffee Cools"...),
   Account name and email (pixel@example.test), the Assistant chat ("Where is the coffee?"), and blank the three Home countdown digits
   (`Content/js/phone-demo.js` draws the live ones over the picture).
5. Save as WebP (about 25-45 KB each).

Hotspot positions in `phone-demo.js` are in app screen units (390 x 844); if the app's header or bottom bar moves, update `rectsFor`.
