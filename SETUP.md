# TravelMate setup

The app uses React/Vite, Express and MongoDB. Google Maps, paid geocoding, and hosted media storage are not required.

## Run locally

1. Install Node.js and MongoDB (local MongoDB or a MongoDB provider).
2. Copy the root `.env.example` to `.env`. Keep `VITE_API_URL=/api`.
3. Copy `server/.env.example` to `server/.env`. Set `MONGODB_URI` and replace `JWT_SECRET` with a long random value. Never commit either `.env` file.
4. In one terminal run `npm install` and `npm run dev` from the project root.
5. In another terminal run `npm --prefix server install` and `npm --prefix server run dev`.

The frontend is served by Vite, which proxies `/api` requests to the local Express server on port 5000.

## AI assistant (optional)

TravelMate's first AI workflows use an OpenAI-compatible chat-completions endpoint, defaulting to Google's hosted Gemini API so your computer does not need to run a local model. Create an API key in [Google AI Studio](https://aistudio.google.com/apikey), then set these values in `server/.env`:

```env
AI_BASE_URL=https://generativelanguage.googleapis.com/v1beta/openai
AI_MODEL=gemini-3.1-flash-lite
AI_API_KEY=your_google_ai_studio_key
```

Google offers a free Gemini API tier, but model availability and rate quotas vary and can change. Check [current pricing and free-tier terms](https://ai.google.dev/gemini-api/docs/pricing) and [rate limits](https://ai.google.dev/gemini-api/docs/rate-limits); do not assume usage is unlimited. Google's pricing page notes that free-tier content may be used to improve its products. Prompts can include saved trip details, listing facts, and provider booking counts, so avoid sending sensitive information. The API key stays on the backend and must never be added to the frontend `.env`.

The backend can also use local Ollama if you choose to run a model later: set `AI_BASE_URL=http://127.0.0.1:11434/v1`, choose a locally installed `AI_MODEL`, and leave `AI_API_KEY` empty. The first AI workflows are the traveller companion, provider business assistant, and listing-description drafts. A listing description remains editable and is never saved until the provider submits the service form.

For an Atlas `mongodb+srv` connection, the server uses the system DNS by default. If Node reports an SRV/TXT lookup error on Windows, set `MONGODB_DNS_SERVERS` in `server/.env` to the comma-separated addresses returned by `Get-DnsClientServerAddress -AddressFamily IPv4`. The app no longer forces public DNS resolvers.

## Local media uploads

Provider listing photos and community images/videos can be uploaded directly to the TravelMate server. Supported formats are JPEG, PNG, WebP, MP4 and WebM, with a 20 MB maximum per file and a 1 GB local storage cap. Uploads are stored in `server/uploads/`, served from `/uploads/`, and excluded from Git. Back up this folder with the database; it is not cloud storage.

## Password recovery email

Password reset links are generated securely and expire after one hour. Delivery is disabled until SMTP is configured in `server/.env`:

```env
SMTP_HOST=
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=
SMTP_PASS=
EMAIL_FROM=
EMAIL_DAILY_LIMIT=5
APP_URL=http://localhost:5173
```

Use the SMTP credentials issued by your email provider and its recommended port/security settings. `EMAIL_DAILY_LIMIT` is a conservative per-server-process cap; restarting the server resets its counter. SMTP providers have their own quotas, so set this value below the provider's limit. Do not put SMTP credentials in the frontend `.env` or send them in chat.

## External service and quota notes

- Maps use Leaflet and OpenStreetMap's public tile server, with visible attribution and conservative zoom/tile updates. OpenStreetMap tiles are a community service, not an unlimited free-tier API. Usage is subject to its tile policy; self-host tiles or use a provider with an appropriate plan if traffic grows.
- Providers add business and service locations by pasting a Google Maps, OpenStreetMap, Apple Maps, or Bing Maps link; Google short share links are resolved through Google redirects. TravelMate extracts the place or coordinates and verifies them against the public Nominatim geocoder before saving a business profile or publishing a service. Invalid or unavailable locations are rejected without saving. Results are cached in MongoDB, and uncached requests are serialized with at least one second between requests on a single server instance. This public service has strict usage limits and no production availability guarantee; use a suitable provider or self-host geocoding if deployment traffic grows. Provider-entered map links and location text are sent to the corresponding map/geocoding services for this check.
- No Google Maps key, paid geocoder, hosted media API, or external stock-photo/font request is needed. Provider-entered public media URLs and configured SMTP remain external services if used.
- API throttles are in-memory and apply to one running server instance. Sign-in throttling counts failed responses, not successful logins. For a multi-instance deployment, use a shared rate-limit store and durable email quota tracking.
- Public maps and SMTP have third-party terms and limits. The app can cap its own requests but cannot guarantee another provider's free tier or availability.
