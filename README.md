# Qatra

Har qatra counts. Our entry for the Paani Alert track, built at CodeStorm, Hack Day Karachi.

Report water leaks and flooded streets in Karachi, track the fix, and queue for a water tanker.

Live: https://qatra-virid.vercel.app

## What it does

**Residents (no login)**

- Report a flood or leak with a photo and location
- Use the app in Urdu or English
- Say the problem out loud instead of typing it
- Follow reports on a live map: new, in progress, fixed
- Add "Affects me too" to a report, or share it on WhatsApp
- Request a water tanker, see your place in the queue and get an alert when it is on the way
- See the next 24 hours of rain and a warning when flood reports cluster
- Report without internet: it is saved on the phone and sent later

**Staff (one password, at `/staff`)**

- Mark reports in progress or fixed
- Send, deliver or cancel tankers
- Ask Gemini which open reports to attend first

Light and dark mode.

## Where Gemini is used

1. **Urgency rating:** rates each photo from 1 to 5 with a one-line reason. The report is saved even if this fails.
2. **Voice reports:** writes down what a resident says, in Urdu or English, and picks leak or flood. The resident checks it before sending. Qatra does not keep the recording.
3. **Staff plan:** picks up to three reports to attend first and says why. No names, phone numbers or photos are sent.

Gemini only advises. Staff decide.

## Built with

Next.js, React, TypeScript, Tailwind CSS, Leaflet with OpenStreetMap, PostgreSQL (Supabase), Google Gemini, Open-Meteo and Vercel.

## Run it

    npm install
    npm run dev

Keys go in `.env.local` (see `.env.example`). With `DATABASE_URL` set, data is stored in PostgreSQL and the tables are created automatically.
Without it, data is saved to a local file.

`node scripts/seed-demo.mjs` adds sample data to the database, marked as demo data. Add `--remove` to delete it.
Real entries are never touched.

## Known limits

- No spam protection on reports
- One shared staff password
- Tanker alerts work only while the app is open
- The staff page is in English only
- Voice needs internet and has been tested with computer-generated speech, not yet with real Karachi speakers

## After the submission

Added after the hackathon deadline: the redesign and animations, rain forecast, "Affects me too", WhatsApp sharing,
the Gemini staff plan, offline reporting, tanker alerts, dark mode, Urdu and voice reports.
