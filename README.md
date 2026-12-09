# FarmConnect

FarmConnect is a React + Vite app with a Python FastAPI backend. The API stores accounts and each account's listings, buyer requests, orders, profile, and payout history in SQLite.

## Start on Windows

From the FarmConnect project folder in the VS Code PowerShell terminal:

```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r backend\requirements.txt
Copy-Item .env.example .env
```

Set `SECRET_KEY` in `.env` to a long random value. Keep `.env` private; it is ignored by Git. Then open two terminals in this folder:

```powershell
# Terminal 1: API at http://127.0.0.1:8000
npm run api
```

```powershell
# Terminal 2: React app at http://localhost:3000
npm install
npm run dev
```

The API's interactive documentation is at `http://127.0.0.1:8000/docs`. Use the login screen's **Send OTP** button. In development, the API displays the configured demo code (`4829` by default); account records and state are saved in `backend/farmconnect.db`.

## Configuration

Copy `.env.example` to `.env` and configure:

- `SECRET_KEY`: signs login tokens; replace the sample value before running.
- `OTP_DEV_MODE`: when `true`, the API returns the demo OTP. Set to `false` after connecting an SMS provider; OTP delivery currently returns a clear setup error rather than sending a real SMS.
- `DEV_OTP`: demo OTP, defaults to `4829`.
- `TOKEN_TTL_SECONDS`: login session duration.
- `DATABASE_PATH`: SQLite database path, relative to the project folder unless absolute.
- `FRONTEND_ORIGIN`: allowed browser origin for direct API calls.

The Vite dev server forwards `/api` requests to `http://127.0.0.1:8000`. Override with `API_PROXY_TARGET` if the API runs elsewhere. For a deployed frontend, set `VITE_API_URL` to the public API base URL and configure `FRONTEND_ORIGIN` on the API.

## API overview

- `POST /api/auth/request-otp`, `POST /api/auth/verify-otp`, `GET /api/auth/me`
- `GET /api/health`
- `GET /api/state`, `PUT /api/state` (bearer token required)

The React app loads account state after sign-in and saves changes back to the authenticated account. A new account starts with the FarmConnect sample data so the existing screens remain populated.
