# AI Companion for Solo Women Travellers

A responsive front-end demonstration built with HTML5, Tailwind CSS (CDN), custom CSS, and Vanilla JavaScript (ES6+).

## Files
- `index.html` — application screens and semantic markup
- `style.css` — navy/white visual system and responsive styling
- `app.js` — login flow, Family Circle, journey setup, GPS, check-ins, SOS, chat, guardian portal, and localStorage sync

## Run locally
1. Extract the project folder.
2. Open the folder in VS Code.
3. Start `index.html` with the Live Server extension, or serve the folder using any local web server.
4. Tailwind is loaded from its CDN, so an internet connection is required for Tailwind utilities and Google Fonts.

## Demo flow
1. Choose **Traveller Login** and enter your own test details.
2. Add at least one family member with a mobile number you control.
3. Continue to the Traveller Companion and create a journey.
4. Use **Simulate Movement (Lab Demo)** if you do not want to grant browser location permission.
5. Start the **Demo 9s** check-in to test the missed-check-in SOS flow.
6. Open a second browser tab and use Guardian Login with the registered family mobile and the generated `TRV-XXXX` code. Use **Auto-Fill Demo** in the same browser profile for convenience.

## Important limitations and safety
- This is a student/demo prototype, not a production safety service.
- Traveller and guardian data is stored in browser `localStorage` in plain text. Do not enter real sensitive information.
- The Family Tracking Code is a demo session identifier, not secure authentication. A production version needs a backend, hashed credentials, verified phone OTP, access control, encrypted transport/storage, and audit protections.
- `navigator.geolocation` requires user permission and generally HTTPS or `localhost`. Location updates are available only while the page is open and the browser grants access.
- Simulated movement is fictional and clearly labelled. It does not represent the user's real location.
- Browser tabs on the same browser profile sync through `localStorage` storage events. Different devices/browsers do not sync without a backend or realtime service.
- The Battery Status API is not supported in every browser.
- SOS creates an in-app alert and audit entry only. It does not send SMS, call guardians automatically, or contact police/ambulance. In a real emergency, contact local emergency services directly.
- The safety score and route progress are illustrative UI indicators, not validated risk assessments or live transit tracking.
- The AI companion uses simple local rule-based responses; it is not a connected AI model.

## Suggested production upgrades
Add a secure backend and database, verified OTP login, real-time location transport (WebSockets/Firebase), push notifications, emergency contact escalation with explicit consent, server-side audit logs, and tested privacy/security controls.
