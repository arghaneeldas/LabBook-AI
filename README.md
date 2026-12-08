# LabBook AI – Smart Digital Lab Record & Review System

Students write and run their lab programs in the browser, export them as a proper lab record
(PDF / Word, output on the left page and program on the right), and submit them day-wise.
Teachers review each lab day, see which outputs are **verified**, which work was done **in the lab**,
and which submissions look **copied**.

**Stack:** React (Vite) · Node.js + Express · MongoDB (Mongoose) · JWT · Judge0 · jsPDF · docx

---

## What's built (Phase 1 + 2)

| Feature | Where |
|---|---|
| Student / teacher accounts (teachers need an invite code) | `server/src/routes/auth.js` |
| Classes with join codes | `server/src/routes/classrooms.js` |
| Record editor: code editor, input, output, aim, algorithm, result, auto-save | `client/src/pages/RecordEditor.jsx` |
| **Run** button – code runs in the Judge0 sandbox, output saved as **Verified** | `server/src/routes/run.js`, `services/judge0.js` |
| Verified mark is removed if code/input/output is changed after the run | `server/src/routes/records.js` (PUT) |
| **Lab session codes** – teacher shows a 4-letter code; submitting with it = **In-lab**, without = **Late** | `server/src/routes/sessions.js` |
| PDF / Word export, *book spread* or *single page*, plus full record book | `client/src/utils/exportPdf.js`, `exportDocx.js` |
| Day-wise teacher view with filters, search and bulk approve | `client/src/pages/DaySubmissions.jsx` |
| **Copy detection** – ignores comments, spacing and renamed variables | `server/src/services/similarity.js` |
| Review: marks, feedback, approve / request changes, next student | `client/src/pages/ReviewRecord.jsx` |
| Marks sheet download (CSV, opens in Excel) | `GET /api/classrooms/:id/marks.csv` |

**Phase 3 (next):** Gemini AI pre-review, viva questions, AI "explain my error".

---

## 1. What you need

- **Node.js 18 or newer** – check with `node -v`
- **MongoDB** – either
  - installed locally ([MongoDB Community](https://www.mongodb.com/try/download/community)), or
  - a free cloud database on [MongoDB Atlas](https://www.mongodb.com/atlas) (copy its connection string)
- *(Optional)* **Judge0** for the Run button – a free RapidAPI key for
  [Judge0 CE](https://rapidapi.com/judge0-official/api/judge0-ce), or a self-hosted Judge0 (Docker).
  Without it, everything works but outputs are typed in and marked **Manual**.

## 2. Set up the backend

```bash
cd server
npm install
cp .env.example .env        # Windows: copy .env.example .env
```

Open `server/.env` and set at least:

```
MONGO_URI=mongodb://127.0.0.1:27017/labbook      # or your Atlas connection string
JWT_SECRET=any-long-random-text
TEACHER_INVITE_CODE=COLLEGE-TEACHER-2026
JUDGE0_KEY=your-rapidapi-key                     # optional
```

Load demo data (optional, **deletes existing data**), then start the server:

```bash
npm run seed
npm run dev          # API on http://localhost:5000
```

## 3. Set up the frontend

In a second terminal:

```bash
cd client
npm install
cp .env.example .env        # sets the college name printed on records
npm run dev                 # open http://localhost:5173
```

## 4. Try it (after `npm run seed`)

| Role | Login | Password |
|---|---|---|
| Teacher | `teacher@labbook.test` | `teacher123` |
| Student | `1AT24CS025` (or any seeded USN) | `student123` |

Class join code: **DSLCSA**

**A full lab-day demo:**
1. Log in as the **teacher** → open *Data Structures Lab* → **Start lab session** (Exp 7). Note the 4-letter code.
2. In another browser / incognito window, log in as a **student** → **Start today's record**.
3. Write the program, press **Run code** (needs Judge0) or type the output, fill in Aim / Algorithm / Result.
4. **Preview & export** → download the PDF or Word file.
5. **Submit for review** → enter the session code → *In-lab*.
6. Back as the teacher → **Open day** → see Verified / In-lab / similarity → **Review** → give marks → Approve.
7. Log in as a couple more students and paste the same code → the teacher sees them **flagged as similar**.

---

## Project structure

```
labbook-ai/
├── server/                         Node + Express API
│   ├── .env.example
│   └── src/
│       ├── index.js                starts the server, connects MongoDB
│       ├── seed.js                 demo data
│       ├── models/                 User, Classroom, Record, LabSession
│       ├── middleware/auth.js      JWT login check, role check
│       ├── routes/                 auth, classrooms, sessions, records, run
│       ├── services/               judge0.js (sandbox runner), similarity.js (copy check)
│       └── utils/                  helpers, error handling
└── client/                         React + Vite
    └── src/
        ├── App.jsx                 page routes
        ├── api.js                  all calls to the backend
        ├── context/AuthContext.jsx who is logged in
        ├── pages/                  Login, Register, dashboards, class pages,
        │                           RecordEditor, ExportPreview, DaySubmissions, ReviewRecord
        ├── components/             Layout (sidebar), badges, RecordDocument (paper layout)
        └── utils/                  exportPdf.js, exportDocx.js, format.js
```

## API overview

| Method | Path | Who | What |
|---|---|---|---|
| POST | `/api/auth/register` · `/login` | all | sign up / log in (USN or email) |
| GET | `/api/classrooms` | all | my classes |
| POST | `/api/classrooms` · `/join` | teacher · student | create class · join with code |
| GET | `/api/classrooms/:id/days` | teacher | lab days + stats |
| GET | `/api/classrooms/:id/days/:date` | teacher | every student's submission that day + similarity |
| GET | `/api/classrooms/:id/marks.csv` | teacher | marks sheet |
| GET/POST | `/api/classrooms/:id/session` (`/end`) | teacher (students see it without the code) | lab session |
| GET | `/api/records/mine` · `/book` | student | my records · record book |
| POST | `/api/records` | student | start a record |
| GET/PUT | `/api/records/:id` | owner / teacher | open · auto-save |
| POST | `/api/records/:id/submit` | student | submit (with session code) |
| POST | `/api/records/:id/review` · `/bulk-approve` | teacher | approve / request changes |
| POST | `/api/run` | student | run code in Judge0 |

## How the key checks work

- **Verified output:** the server runs the code in Judge0 and saves the output together with a hash of the
  code and input. If the student later edits the code, input or output, the hashes no longer match and the
  output becomes **Manual**.
- **In-lab:** the teacher's session code is only valid while the session is open (2–4 hours). Submitting
  without it is allowed but marked **Late**.
- **Copy detection:** code is turned into tokens (variable names → `ID`, numbers → `N`, comments removed) and
  compared in 5-token windows (Jaccard similarity), the same idea as MOSS. 80% or more is flagged.
  Renaming variables or adding comments doesn't hide copying.

## Troubleshooting

- **"Cannot reach the server"** – the backend isn't running, or isn't on port 5000.
- **"Could not connect to MongoDB"** – start MongoDB, or check `MONGO_URI`.
- **Run button greyed out** – `JUDGE0_KEY` / `JUDGE0_URL` not set in `server/.env` (restart the server after editing).
- **Java programs** – the class must be called `Main` (Judge0 rule).
# LabBook-AI
