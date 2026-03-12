# LedgrAI - AI-Powered Bookkeeping Platform

## What It Does
- **AI Auto-Categorization** — Upload transactions, AI categorizes them instantly
- **Financial Reports** — AI generates P&L, expense breakdowns, tax insights
- **Smart Invoicing** — Create professional invoices in seconds
- **Email Reports** — Auto-sends reports to you or your accountant
- **AI Chat** — Ask your AI bookkeeper anything about your finances
- **Social Media Posts** — AI generates marketing content for Instagram, TikTok, X, LinkedIn
- **Stripe Payments** — 3 subscription tiers ($9/$29/$49)

## Deploy to Railway

### 1. Push to GitHub
```bash
git init
git add .
git commit -m "LedgrAI launch"
git remote add origin https://github.com/YOUR_USERNAME/ledgrai.git
git push -u origin main
```

### 2. Connect Railway to GitHub
- Go to railway.app → your project
- Click "Add a Service" → "GitHub Repo" → select ledgrai
- Railway will auto-deploy

### 3. Set Environment Variables in Railway
Add these in the Variables tab:
- `ANTHROPIC_API_KEY` = your sk-ant-... key
- `STRIPE_SECRET_KEY` = your sk_test_... key
- `STRIPE_WEBHOOK_SECRET` = your whsec_... key (set up after deploy)
- `GMAIL_USER` = your Gmail address
- `GMAIL_APP_PASSWORD` = your 16-char app password
- `JWT_SECRET` = any random secret string
- `APP_URL` = your Railway URL (e.g. https://ledgrai.up.railway.app)

### 4. Set Up Stripe Webhook
- Go to Stripe Dashboard → Developers → Webhooks
- Add endpoint: `https://YOUR-APP.up.railway.app/webhooks/stripe`
- Select events: `checkout.session.completed`, `customer.subscription.deleted`
- Copy the webhook secret → add to Railway as `STRIPE_WEBHOOK_SECRET`

## Tech Stack
Node.js, Express, SQLite, Anthropic Claude AI, Stripe, Nodemailer, JWT Auth
