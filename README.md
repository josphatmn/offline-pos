# POS Backend

Next.js 15 API backend with M-Pesa STK Push integration for the POS terminal.

## Stack

- **Framework:** Next.js 15 (App Router)
- **Database:** MySQL + Prisma ORM
- **UI:** React + Tailwind CSS + shadcn/ui-style components
- **M-Pesa:** Safaricom Lipa Na M-Pesa Online API (sandbox/mock)

## Prerequisites

- Node.js >= 18
- MySQL database
- (Optional) ngrok for M-Pesa callback URL

## Setup

```bash
npm install
```

Copy `.env.example` to `.env` and fill in:

```env
DATABASE_URL="mysql://root:password@localhost:3306/pos_db"
```

### Database

```bash
npm run db:push
```

This creates the `transactions` table. Use `npm run db:studio` to inspect data.

## Development

```bash
npm run dev
```

Server starts on `http://localhost:3000`

### M-Pesa

The backend auto-selects between mock and sandbox mode:

- **Mock mode** (default) — set `MPESA_CONSUMER_KEY`, `MPESA_CONSUMER_SECRET`, `MPESA_PASSKEY`, and `MPESA_SHORTCODE` to use the real sandbox API.
- **Sandbox mode** — requires a public callback URL (`MPESA_CALLBACK_URL`), e.g. an ngrok tunnel pointing to `/api/mpesa/callback`.

## API Endpoints

| Method | Path | Description |
|--------|------|-------------|
| POST | `/api/create-sale` | Create a transaction and trigger STK Push |
| GET | `/api/transactions` | List recent transactions with aggregate stats |
| GET | `/api/transaction/[invoice]` | Lookup a single transaction by invoice number |
| POST | `/api/mpesa/callback` | M-Pesa payment result callback |

### POST /api/create-sale

```json
{ "amount": 100, "phone": "254726599429" }
```

### GET /api/transactions

Returns the 100 most recent transactions plus:

```json
{
  "transactions": [...],
  "stats": {
    "todayTransactions": 5,
    "todayRevenue": 450.00,
    "pending": 2,
    "successful": 3
  }
}
```

## Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Start dev server |
| `npm run build` | Production build |
| `npm run start` | Start production server |
| `npm run db:push` | Push schema to database |
| `npm run db:studio` | Open Prisma Studio |
| `npm run db:migrate` | Run Prisma migrations |

## Project Structure

```
src/
  app/
    page.tsx              # Dashboard (auto-refreshes every 5s)
    api/
      create-sale/route.ts
      transactions/route.ts
      transaction/[invoice]/route.ts
      mpesa/callback/route.ts
  lib/
    prisma.ts             # Prisma client singleton
    mpesa-service.ts      # Mock + Sandbox M-Pesa services
    utils.ts              # cn(), formatCurrency(), formatDate(), generateInvoice()
  components/
    ui/                   # Button, Card, Badge
  middleware.ts           # CORS headers
prisma/
  schema.prisma
```
