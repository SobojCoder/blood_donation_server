# LifeDrop Backend

REST API for the **LifeDrop** blood donation platform: donation requests, user administration, statistics, contact messages and Stripe funding. Sign-up and sign-in are handled by Better Auth in the [frontend](https://github.com/SobojCoder/blood_donation).

## Links

- **Live API:** https://blood-donation-server-lake-alpha.vercel.app/api/v1
- **Health check:** https://blood-donation-server-lake-alpha.vercel.app/
- **Live site:** https://blood-donation-zeta-ten.vercel.app
- **Frontend repo:** https://github.com/SobojCoder/blood_donation

## Tech Stack

Node.js (ES modules), Express 5, MongoDB with Mongoose 9, Stripe, Better Auth session verification

## Getting Started

### Prerequisites

- Node.js 20.19 or newer
- MongoDB (local or hosted)
- Stripe test keys
- The frontend running locally or deployed (needed for protected routes)

### Installation

```bash
git clone https://github.com/SobojCoder/blood_donation_server.git
cd blood_donation_server
npm install
```

### Environment Variables

Create a `.env` file in the project root. Never commit it.

```env
PORT=5000
DATABASE_URL=<mongodb-connection-string>
MONGODB_DB_NAME=Blood_Donation
CLIENT_URL=http://localhost:3000
BETTER_AUTH_URL=http://localhost:3000
STRIPE_SECRET_KEY=<sk_test_...>
STRIPE_WEBHOOK_SECRET=<whsec_...>
```

- `DATABASE_URL` must point to the same database that Better Auth uses in the frontend.
- `BETTER_AUTH_URL` and `CLIENT_URL` are the frontend’s URL.
- The server will not start without `STRIPE_SECRET_KEY`.

### Run

```bash
npm run dev    # watch mode
npm start      # normal mode
```

The API runs at `http://localhost:5000`.

## API

Base path: `/api/v1`. Protected routes verify the Better Auth session cookie (no bearer token).

| Method | Endpoint | Access |
| --- | --- | --- |
| `POST` | `/contact-messages` | Public |
| `GET` | `/donation-requests`, `/donation-requests/:id` | Public |
| `POST` | `/donation-requests` | Active user |
| `PATCH` | `/donation-requests/:id` | Requester |
| `PATCH` | `/donation-requests/:id/status` | Based on status rules |
| `DELETE` | `/donation-requests/:id` | Requester or admin |
| `GET` | `/users` | Admin |
| `PATCH` | `/users/:id/role`, `/users/:id/status` | Admin |
| `GET` | `/stats` | Admin or volunteer |
| `GET` | `/funding` | Public |
| `POST` | `/funding/create-checkout-session` | Signed-in user |
| `GET` | `/funding/my-fundings`, `/funding/session/:sessionId` | Signed-in user (own records) |
| `POST` | `/funding/webhook` | Stripe signature |

Blocked users cannot create, edit, update or delete donation requests.

**Request list filters:** `searchTerm`, `bloodGroup`, `status`, `requesterEmail`, `responderEmail`, `district`, `upazila`

**Response format:**

```json
{ "success": true, "message": "Optional message", "data": {} }
```

Errors return `success: false` with a `message`. The checkout endpoint returns a `url` instead of `data`.

## Status Rules

| From | To | Allowed for |
| --- | --- | --- |
| `pending` | `inprogress` | Any active user except the requester |
| `pending` | `canceled` | Requester |
| `inprogress` | `done` | Requester or accepted donor |
| `inprogress` | `pending` | Accepted donor |
| `inprogress` | `canceled` | Requester |

`done` and `canceled` are final. Admins can override these rules.

## Stripe Webhook

For local testing:

```bash
stripe listen --forward-to localhost:5000/api/v1/funding/webhook
```

Copy the printed `whsec_...` value into `STRIPE_WEBHOOK_SECRET`. Events used:

- `checkout.session.completed`
- `checkout.session.async_payment_succeeded`
- `checkout.session.async_payment_failed`
- `checkout.session.expired`

## Deployment

1. Add the environment variables to your host, using the deployed frontend URL for `CLIENT_URL` and `BETTER_AUTH_URL`.
2. Add `https://<backend-domain>/api/v1/funding/webhook` as a Stripe webhook with the events above.
3. Point the frontend’s `NEXT_PUBLIC_API_URL` to `https://<backend-domain>/api/v1`.

## Known Limitations

- No automated tests or CI
- No rate limiting on public endpoints
- No API to read or manage contact messages

## Author

**Soboj Paul** · [GitHub](https://github.com/SobojCoder) · [sobojpaul.me@gmail.com](mailto:sobojpaul.me@gmail.com)