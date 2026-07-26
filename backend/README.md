# Backend Notes

## Chargily webhook setup

- `BACKEND_PUBLIC_URL` must be a public backend URL reachable by Chargily.
- For local testing, use ngrok (or another tunnel) and set `BACKEND_PUBLIC_URL` to that public URL.
- Webhook endpoint:
  - `POST /api/payments/chargily/webhook`

Required environment variables:

- `CHARGILY_SECRET`
- `BACKEND_PUBLIC_URL`
