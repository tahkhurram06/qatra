# Qatra

Har qatra counts. Our entry for the Paani Alert track.

Report water leaks and flooded streets in Karachi, track the fix, and queue for a water tanker.
Built at CodeStorm, Hack Day Karachi.

## Run it

    npm install
    npm run dev

Keys go in `.env.local` (see `.env.example`). With `DATABASE_URL` set, data is stored in PostgreSQL and the tables are created automatically.
Without it, data is saved to a local file.

Live: https://qatra-virid.vercel.app
