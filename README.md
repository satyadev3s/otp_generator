# OtpGate

A full-stack MERN authentication and email OTP verification platform featuring password + 6-digit email OTP verification, password reset, session tracking, and a post-login security dashboard.

## Features

- **Email + Password + 6-Digit OTP Auth:** Registration, sign-in, and password reset protected by single-use, bcrypt-hashed 6-digit email OTPs.
- **OTP Security Controls:** 5-minute code expiration, 30-second resend cooldown, and automatic code invalidation after 5 failed verification attempts.
- **Session Management:** Short-lived in-memory JWT access tokens paired with hashed refresh tokens in `HttpOnly` cookies.
- **Post-Login Security Dashboard (`/account`):** Personalized greeting, security posture score, active sessions list, sign-in activity timeline, and security overview.
- **Dark & Light Theme:** Responsive UI built with React 18, Vite, Tailwind CSS, and Framer Motion.

## Tech Stack

- **Frontend (`/client`):** React 18, Vite, Tailwind CSS, React Router, TanStack Query, Zustand, Framer Motion, Axios, Lucide Icons
- **Backend (`/server`):** Node.js 20+, Express, MongoDB & Mongoose, Zod, Nodemailer, bcryptjs, jsonwebtoken

## Project Structure

```text
├── client/                 # React + Vite frontend
│   ├── src/
│   │   ├── components/     # Layout, OtpInput, ThemeToggle, background effects
│   │   ├── lib/            # Axios client with token refresh interceptor
│   │   ├── pages/          # Login, Register, Verify, ForgotPassword, Account, 404
│   │   └── stores/         # Zustand auth & theme stores
│   ├── vercel.json         # SPA rewrite rules for Vercel
│   └── .env.example
├── server/                 # Express + MongoDB API
│   ├── src/
│   │   ├── config/         # Zod env validation & MongoDB connection
│   │   ├── controllers/    # Auth, health, and /me handlers
│   │   ├── middleware/     # Auth, rate limiting, validation, error handler
│   │   ├── models/         # User, Otp, LoginLog schemas
│   │   ├── routes/         # /api/v1 routes
│   │   └── services/       # OTP, Email (Nodemailer), JWT, SMS services
│   └── .env.example
└── package.json            # Root scripts (dev, build, test, lint, format)
```

## Local Development

### 1. Install dependencies

```bash
npm install
npm install --prefix server
npm install --prefix client
```

### 2. Configure environment variables

```bash
cp server/.env.example server/.env
cp client/.env.example client/.env
```

Update `server/.env` with your MongoDB URI, JWT secrets, and SMTP credentials (for Gmail, use an App Password with `SMTP_HOST=smtp.gmail.com` and `SMTP_PORT=587`).

### 3. Run in development

```bash
npm run dev
```

- **Frontend:** `http://localhost:5173`
- **API Health:** `http://localhost:5000/api/v1/health`

### Other Scripts

- `npm run build` — Build the React client for production (`client/dist`)
- `npm run lint` — Run ESLint across server and client
- `npm run format` — Format files with Prettier
- `npm test` — Run server test suite

---

## Deploying to GitHub & Vercel

### 1. Push to GitHub

`.gitignore` is already configured to exclude `node_modules/`, `.env` files, and `dist/`.

```bash
git init
git add .
git commit -m "Initial commit: OtpGate"
git branch -M main
git remote add origin https://github.com/<your-username>/<your-repo>.git
git push -u origin main
```

### 2. Deploy the Backend (`/server`)

Deploy `/server` on a Node.js host such as **Render**, **Railway**, or **Fly.io** (with a MongoDB Atlas database):

- **Root Directory:** `server`
- **Build Command:** `npm install`
- **Start Command:** `node src/server.js`
- **Environment Variables:**
  - `NODE_ENV=production`
  - `PORT=5000`
  - `CLIENT_URL=https://<your-vercel-domain>.vercel.app`
  - `MONGODB_URI=<your-mongodb-atlas-uri>`
  - `JWT_ACCESS_SECRET=<32+-char-random-secret>`
  - `JWT_REFRESH_SECRET=<32+-char-random-secret>`
  - `TOTP_ENCRYPTION_KEY=<64-hex-char-key>`
  - `SMTP_HOST=smtp.gmail.com`
  - `SMTP_PORT=587`
  - `SMTP_USER=<your-email>`
  - `SMTP_PASS=<your-gmail-app-password>`
  - `EMAIL_FROM="OtpGate <your-email>"`

### 3. Deploy the Frontend (`/client`) on Vercel

1. Import your GitHub repository in **Vercel**.
2. Set **Root Directory** to `client`.
3. Set **Framework Preset** to `Vite` (Build Command: `npm run build`, Output Directory: `dist`).
4. Add environment variable:
   - `VITE_API_URL=https://<your-backend-domain>/api/v1`
5. Deploy — `client/vercel.json` handles SPA routing rewrites automatically.
