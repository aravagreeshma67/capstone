# TextTone AI

A lavender-themed AI writing assistant that rewrites text in different tones using the Google Gemini API.

## Features included

- Rewrite text in multiple tones
- Tone intensity, audience and length controls
- Generate three alternative versions
- Emotion and communication-style analysis
- Writing improvement suggestions
- Explain the transformation
- Before/after comparison
- Copy result and download as a text file
- Word and character counter
- Supabase email/password sign up, login and logout
- Cloud-synced transformation history and favourites, private to each account
- Dark mode toggle
- Responsive layout for desktop and mobile

## Technology

- Frontend: HTML, CSS, JavaScript
- Backend: Python + Flask
- AI: Google Gemini API (`google-genai` Python SDK)
- Supabase Auth + Postgres with Row Level Security (RLS)
- localStorage is used only for the dark-mode preference

## Setup on Windows

### 1. Install Python
Install Python 3.10 or newer. During installation, select **Add Python to PATH**.

### 2. Extract the ZIP
Extract the `TextTone_AI.zip` folder.

### 3. Open the project in VS Code
Open the extracted `TextTone_AI` folder in VS Code.

### 4. Create a virtual environment
Open the VS Code terminal and run:

```bash
python -m venv .venv
```

Activate it in PowerShell:

```powershell
.venv\Scripts\Activate.ps1
```

If PowerShell blocks activation, use Command Prompt:

```cmd
.venv\Scripts\activate.bat
```

### 5. Install packages

```bash
pip install -r requirements.txt
```

### 6. Get your free Gemini API key
1. Visit https://aistudio.google.com/apikey
2. Sign in with your Google account.
3. Create an API key.
4. Copy `.env.example` and rename the copy to `.env`.
5. Open `.env` and replace the placeholder with your key.

**Never paste your API key into `app.js`, HTML, screenshots, GitHub, or a public repository.** The key belongs only in the backend `.env` file.

### 7. Run the app

```bash
python app.py
```

Open this address in your browser:

http://127.0.0.1:5000

Keep the terminal running while you use the app. Press `Ctrl + C` to stop it.

## Important notes about the free API

Gemini has a free tier for selected models, but rate limits and model availability can change. Check the current pricing and limits:
https://ai.google.dev/gemini-api/docs/pricing

The starter configuration uses `gemini-2.5-flash`. If that model is not available in your AI Studio project, update `GEMINI_MODEL` in `.env` to a model currently listed as free for your account.

Google's free-tier terms state that submitted content may be used to improve its products. Avoid entering passwords, private messages, financial details, or other sensitive information.

## Project structure

```text
TextTone_AI/
│
├── app.py
├── requirements.txt
├── .env.example
├── .gitignore
├── README.md
│
├── templates/
│   └── index.html
│
└── static/
    ├── css/
    │   └── style.css
    └── js/
        └── app.js
```

## Notes for your capstone

This is a working starter version. History and favourites are stored locally in the browser, not in a cloud database. You can add Supabase authentication and cloud-synced history as a later enhancement.


## Supabase setup

This version is connected to the existing TextTone-AI Supabase project.

1. Open `static/js/config.js`. It contains the project URL and the Supabase publishable key.
2. The publishable key is intended for browser use. **Never put a Supabase service-role/secret key in this file.**
3. The `transformations` and `favorites` tables must exist with RLS enabled and the policies in `supabase_schema.sql`. The existing TextTone-AI project may already have these tables and policies; if so, do not recreate them.
4. In Supabase Dashboard → Authentication → URL Configuration, set the Site URL to `http://127.0.0.1:5000`. Add `http://localhost:5000` as an additional redirect URL if you use localhost.
5. For local testing, you can leave email confirmation enabled. After sign-up, check your inbox and confirm your email before signing in. If you turn confirmation off for a class demo, do so knowingly in Authentication settings.
6. Keep your Gemini API key in `.env` only. This updated ZIP intentionally does not contain your private Gemini key.

## Run

```powershell
py -m pip install -r requirements.txt
py app.py
```

Open `http://127.0.0.1:5000`.

### Important security and deployment notes

- RLS ensures each signed-in user can only read, add, or delete their own history and favourites.
- The browser uses the Supabase publishable key; never use a service-role or secret key in frontend code.
- The existing Flask Gemini endpoint is preserved from the uploaded project. Before deploying publicly, add server-side Supabase JWT verification and request rate limiting to protect the AI endpoint from unauthenticated or excessive use.
- Supabase free-tier quotas, email delivery limits and Gemini API limits still apply; the application does not impose a hard-coded user-count limit.
