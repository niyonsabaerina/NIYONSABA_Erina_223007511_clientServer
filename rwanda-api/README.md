# Explore Rwanda API (Django + Supabase)

Django owns the rules (roles, double-booking, validation, pagination, analytics).
Supabase provides Postgres, login (Supabase Auth) and photo storage.
The browser logs in with Supabase, then sends its access token to Django as `Authorization: Bearer <token>`.

## Run it (Windows)

```bat
python -m venv venv
venv\Scripts\activate
pip install -r requirements.txt
copy .env.example .env        &:: then fill in .env
python manage.py check
python manage.py migrate
python manage.py runserver
```

1. Run `sql/setup.sql` once in the Supabase SQL Editor.
2. In Supabase: Authentication > Providers > Email: turn off "Confirm email" while testing.
3. `.env` needs the **Session pooler** connection string (Connect button), your project URL and the anon key.
4. Tests (no database needed): `python manage.py test`

## Endpoints  (base: `http://127.0.0.1:8000/api`)

| Method | Path | Who | Notes |
|---|---|---|---|
| GET | `/guides/?language=English&q=ali&max_price=60&page=2` | anyone | paginated, 6 per page (`page_size` up to 50) |
| POST | `/guides/` | guide | 400 on bad input |
| GET | `/guides/<id>/` | anyone | 404 if missing |
| PATCH / DELETE | `/guides/<id>/` | the guide who owns it | 403 otherwise |
| GET | `/guides/<id>/booked-dates/` | anyone | dates for the calendar |
| GET | `/bookings/` | logged in | tourist: mine; guide: bookings with me |
| POST | `/bookings/` | tourist | `{"guide_id":1,"tour_date":"2026-12-24"}` |
| DELETE | `/bookings/<id>/` | tourist (owner) | 204 |
| GET | `/analytics/bookings-per-guide/` | logged in | `[{"id","name","total"}]` |

Status codes: **201** created, **204** deleted, **400** bad input, **401** missing/invalid token,
**403** wrong role or not your record, **404** not found, **409** guide already booked that day.

## Try it with curl (pair-swap script)

```bash
API=http://127.0.0.1:8000/api
TOKEN=$(python scripts/get_token.py tourist@example.com YourPassword)   # a user you signed up

curl "$API/guides/?language=English&page=1"
curl "$API/guides/1/booked-dates/"
curl -X POST "$API/bookings/" -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
     -d '{"guide_id":1,"tour_date":"2026-12-24"}'      # 201
curl -X POST "$API/bookings/" -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
     -d '{"guide_id":1,"tour_date":"2026-12-24"}'      # 409 {"detail":"This guide is already booked on that date. Please pick another day."}
curl -X POST "$API/bookings/" -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
     -d '{"guide_id":1}'                               # 400
curl -X POST "$API/bookings/" -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
     -d '{"guide_id":9999,"tour_date":"2026-12-24"}'   # 404
curl "$API/analytics/bookings-per-guide/" -H "Authorization: Bearer $TOKEN"
```
(On Windows use Git Bash for these, or replace `$TOKEN` with the pasted token.)

## Flow: tourist books a guide

1. **Client** - tourist picks a date; Next.js sends `POST /api/bookings/` with the Bearer token.
2. **Django** - `SupabaseAuth` asks Supabase who owns the token, reads the role from `profiles`; checks role (403), input (400), guide exists (404), then inserts.
3. **Supabase** - Postgres `unique(guide_id, tour_date)` accepts the row or rejects the duplicate.
4. **Response** - 201 + booking JSON (calendar greys out the day) or 409 + a clear message shown to the user.

## Break-it-on-purpose exercise

In `api/views.py`, `BookingList.post`, temporarily remove the `try/except IntegrityError`.
Book the same guide and date twice: the second call returns **500** (Postgres error `one_booking_per_day`). Restore the code: it returns **409** with a readable message.

## Deploy (Render)

Build: `pip install -r requirements.txt && python manage.py collectstatic --noinput` - Start: `gunicorn config.wsgi`.
Set `DATABASE_URL`, `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SECRET_KEY`, `DEBUG=0`, `CORS_ORIGINS=<your Vercel URL>`.
