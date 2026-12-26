# Family Reimbursement Tracker

My dad reimburses my sister and me for purchases we've agreed on, and we kept losing track of them over text. This app gives us one list: we log a purchase, he marks it paid or declined, and everyone can see what's still open. You can also scan a receipt and an LLM fills in the form.

![Three screens: my requests, a scanned receipt filling in the form, and Dad's approval list](docs/screens.png)

*Screens use made-up data.*

**Status:** works end to end on my laptop with real logins. Not deployed yet.

## How it works

```
React frontend  ->  FastAPI backend  ->  Postgres (Supabase)
                          |
                          +->  Supabase Auth   (who is calling?)
                          +->  Gemini API      (read a receipt photo)
```

| Endpoint | What it does | Who |
|---|---|---|
| `POST /requests` | Submit a purchase | Logged in |
| `GET /requests` | Requesters see their own, the approver sees everyone's | Logged in |
| `PATCH /requests/{id}` | Mark paid or declined | Approver only |
| `POST /receipts/extract` | Turn a receipt photo into store, date and total | Logged in |
| `GET /me` | The logged-in user and their role | Logged in |

## Design decisions

- **The backend enforces the rules.** The frontend hides the approve buttons from requesters, but the API is what returns a 403.
- **Identity comes from the login token,** never from a field the client sends.
- **A request moves one way:** `pending` to `paid` or `declined`. The SQL only updates rows that are still pending, so nothing gets paid twice.
- **The app doesn't move money.** My dad already pays through his bank, so this is a shared record. That kept payment integrations out of scope.
- **The LLM's answer is treated like user input.** Gemini has to reply in a fixed schema, Pydantic validates it, and a person checks the form before anything is saved.
- **If Gemini fails, the app still works.** You see a message and fill the form in by hand.

## What I learned testing receipts

I checked 23 of my own paper receipts by hand in the Gemini app. **17 of 23 (74%) had every field right.** I counted a receipt as wrong if any field was wrong, because that's when a person has to step in. This tested Gemini itself, not this app's exact prompt, so I treat it as a guide and not a benchmark.

| What went wrong | Example | What I'd do about it |
|---|---|---|
| Wrong store name | Took a line like "Enjoy your pizza" as the store | Define "store name" precisely in the prompt |
| Misread digits in dates and totals | 8 read as 9, 1 read as 7 | Flag future dates and totals that don't match the items |

- **Fields need clear definitions.** "The store's name" sounded obvious until the model found a friendlier line at the bottom.
- **The human check is part of the product.** At 74%, auto-submitting would send wrong amounts to my dad.
- **Paper may be the wrong focus.** I struggled to find 23 paper receipts because most of mine now come by email or text, so screenshots are the next thing to test.

**Not tested:** handwritten tips, crumpled receipts, and screenshots.

## What's next

1. Deploy it so my family can use it on their phones, with push notifications
2. A labeled test set and a script, so I can measure every prompt change and catch regressions
3. Support for emailed receipts and screenshots

## Run it locally

You need Python 3.13, Node 22, a [Supabase](https://supabase.com) project and a [Gemini API key](https://aistudio.google.com/apikey).

**1. Create the tables** in Supabase's SQL editor:

```sql
CREATE TABLE users (
  id INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  role TEXT NOT NULL CHECK (role IN ('requester', 'approver'))
);

CREATE TABLE requests (
  id INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  item TEXT NOT NULL,
  amount DECIMAL(10, 2) NOT NULL CHECK (amount > 0),
  purchase_date DATE NOT NULL,
  description TEXT,
  submitted_by INT NOT NULL REFERENCES users(id),
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'declined', 'paid')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  resolved_at TIMESTAMPTZ
);
```

Then add each person to `users`, and create a login with the same email under Authentication.

**2. Start the backend.** Create a `.env` file in this folder with `DATABASE_URL`, `SUPABASE_URL`, `SUPABASE_KEY` (the publishable key) and `GEMINI_API_KEY`, then:

```bash
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt
uvicorn main:app --reload
```

**3. Start the frontend.** Copy `frontend/.env.example` to `frontend/.env.local`, fill it in, then:

```bash
cd frontend
npm install
npm run dev
```

Open http://localhost:5173.

## How I built it

I built this to learn how the layers of an app fit together. I designed the data model and API and wrote the Python and SQL with Claude as a tutor. Claude built the React frontend.
