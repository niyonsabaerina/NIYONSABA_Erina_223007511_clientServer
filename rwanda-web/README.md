# Explore Rwanda web (Next.js)

```bat
npm install
copy .env.local.example .env.local   &:: then fill in the 3 values
npm run dev                          &:: http://localhost:3000
```
The Django API (rwanda-api) must be running on http://127.0.0.1:8000.
Pages: / (guides, filters, pagination) - /guides/[id] (calendar + booking) - /guides/new (guide role) - /login - /bookings - /analytics
