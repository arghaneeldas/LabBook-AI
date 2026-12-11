<div align="center">

# LabBook AI

### Smart Digital Lab Record & Review System

**Write. Execute. Document. Submit. Review.**

A browser-based academic lab management platform that connects students and teachers through a single digital workflow.

[![Live Demo](https://img.shields.io/badge/Live%20Demo-LabBook%20AI-2563EB?style=for-the-badge)](https://lab-book-ai.vercel.app/)
[![Student Portal](https://img.shields.io/badge/Student-Portal-059669?style=for-the-badge)](https://lab-book-ai.vercel.app/student/login)
[![Teacher Portal](https://img.shields.io/badge/Teacher-Portal-7C3AED?style=for-the-badge)](https://lab-book-ai.vercel.app/teacher/login)

![React](https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=black)
![Node.js](https://img.shields.io/badge/Node.js-22-339933?logo=nodedotjs&logoColor=white)
![MongoDB](https://img.shields.io/badge/MongoDB-Atlas-47A248?logo=mongodb&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white)

</div>

## Overview

LabBook AI replaces repetitive handwritten lab record preparation with a digital workspace for programming experiments, verified outputs, formatted documentation and teacher evaluation. It is designed for academic programming laboratories, including the Department of CSE at Atria Institute of Technology.

## Key features

| Student workspace | Teacher workspace |
| --- | --- |
| Separate login and registration | Invite-code protected registration |
| Join classrooms using a class code | Create and manage classrooms |
| Monaco code editor with custom input | Start timed lab sessions |
| Aim, algorithm, code, output and result | Day-wise submission dashboard |
| Automatic saving and verified execution | Similarity flags and submission filters |
| PDF and Word record exports | Marks, feedback and approval |
| Submit records for review | Bulk approval and CSV marks export |

Student and teacher sessions can run independently in separate browser tabs using session storage.

## How it works

```mermaid
flowchart LR
    A[Student joins classroom] --> B[Write lab record]
    B --> C[Run code remotely]
    C --> D[Review output and export]
    D --> E[Submit record]
    E --> F[Teacher reviews submission]
    F --> G[Marks and feedback]
    F --> H[Request changes]
    H --> B
```

### Code execution

The application supports C, C++, Java, Python and JavaScript through a remote Judge0-compatible execution service. The deployed integration uses OnlineCompiler.io. Student code does not execute directly on the application server. Java programs should use the class name `Main`.

### Academic integrity

- **Verified output:** execution results are associated with code and input hashes. Editing the code, input or output invalidates verification.
- **In-lab submission:** a valid teacher session code identifies work submitted during an active lab session; submissions without it are marked Late.
- **Similarity detection:** normalized code tokens are compared using five-token windows and Jaccard similarity. Scores of 80% or higher are flagged for teacher review. Similarity is an indicator, not proof of plagiarism.

### Record exports

Download individual experiments or a complete record book in PDF or Word format, with book-spread and single-page layouts.

## System architecture

```mermaid
flowchart TD
    S[Student portal] --> UI[React and Monaco Editor]
    T[Teacher portal] --> UI
    UI -->|HTTPS / REST / JWT| API[Node.js and Express API]
    API --> DB[(MongoDB Atlas)]
    API --> RUN[OnlineCompiler / Judge0 API]
    API --> CHECK[Similarity and verification services]
    UI --> DOC[PDF and Word exports]
```

## Technology stack

| Layer | Technologies |
| --- | --- |
| Frontend | React 18, Vite 8, React Router 7 |
| Code editor | Monaco Editor |
| Backend | Node.js, Express |
| Database | MongoDB, Mongoose 9 |
| Authentication | JWT, bcryptjs, role checks |
| Execution | OnlineCompiler.io / Judge0-compatible API |
| Document generation | jsPDF 4, AutoTable 5, docx |
| Deployment | Vercel, Render, MongoDB Atlas |

## Getting started

### Prerequisites

- Node.js 22.12 or newer (Node.js 22 LTS recommended)
- npm and Git
- MongoDB Community or MongoDB Atlas
- Optional code-runner API credentials

### 1. Clone the repository

```bash
git clone https://github.com/arghaneeldas/LabBook-AI.git
cd LabBook-AI
```

### 2. Configure the backend

```bash
cd server
npm ci
cp .env.example .env
```

Edit `server/.env`:

```dotenv
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/labbook
JWT_SECRET=replace_with_a_long_random_secret
CLIENT_URL=http://localhost:5173
TEACHER_INVITE_CODE=replace_with_private_invite_code
JUDGE0_URL=https://api.onlinecompiler.io/api/judge0
JUDGE0_KEY=replace_with_your_api_key
```

Without a configured runner, students can enter manual outputs. Keep all secrets outside version control.

```bash
npm run dev
```

### 3. Configure the frontend

Open a second terminal from the repository root:

```bash
cd client
npm ci
cp .env.example .env
npm run dev
```

Visit http://localhost:5173. Set `VITE_API_URL` when using a separately hosted API and `VITE_COLLEGE_NAME` to customize exported records.

> **Demo data:** `npm run seed` in the server directory deletes existing data. Use only against a disposable local database, never production.

## Project structure

```text
LabBook-AI/
├── client/
│   ├── src/
│   │   ├── components/       Shared UI and record layout
│   │   ├── context/          Authentication state
│   │   ├── pages/            Portals, dashboards and lab workflows
│   │   ├── utils/            PDF and Word export utilities
│   │   ├── api.js            API client
│   │   └── App.jsx           Application routes
│   └── .env.example
├── server/
│   ├── src/
│   │   ├── models/           Database schemas
│   │   ├── middleware/       Authentication and role checks
│   │   ├── routes/           REST API endpoints
│   │   ├── services/         Code runner and similarity detection
│   │   ├── utils/            Shared helpers
│   │   ├── index.js          Server entry point
│   │   └── seed.js           Demo data
│   └── .env.example
└── README.md
```

## API overview

| Method | Endpoint | Purpose |
| --- | --- | --- |
| POST | `/api/auth/register`, `/api/auth/login` | Account registration and login |
| GET / POST | `/api/classrooms` | List or create classrooms |
| POST | `/api/classrooms/join` | Join classroom |
| GET | `/api/classrooms/:id/days` | Lab-day overview |
| GET | `/api/classrooms/:id/days/:date` | Day-wise submissions |
| GET / POST | `/api/classrooms/:id/session` | Lab session |
| GET | `/api/classrooms/:id/marks.csv` | Export marks |
| GET | `/api/records/mine` | Student records |
| POST | `/api/records` | Create record |
| GET / PUT | `/api/records/:id` | Read or update record |
| POST | `/api/records/:id/submit` | Submit for review |
| POST | `/api/records/:id/review` | Teacher evaluation |
| POST | `/api/run` | Remote code execution |

## Deployment

| Service | Configuration |
| --- | --- |
| Vercel | Root: `client`; build: `npm run build`; output: `dist`; Node.js 22.x |
| Render | Root: `server`; build: `npm ci`; start: `npm start`; Node.js 22.x |
| MongoDB Atlas | Configure database access and network permissions |

Set `VITE_API_URL` on Vercel to the backend origin, and `CLIENT_URL` on Render to the frontend origin. Configure database and runner credentials on Render only. Free hosting may introduce a cold-start delay.

## Security and maintenance

- Role-specific authentication and independent browser-tab sessions.
- Remote sandbox execution with execution limits.
- Dependency remediation completed in [PR #4](https://github.com/arghaneeldas/LabBook-AI/pull/4); both npm audits reported zero findings at the time of the update.
- Run `npm audit` in both packages regularly. A clean audit does not establish complete application security.

## Roadmap

- Gemini-powered pre-review and feedback
- AI-generated viva questions
- AI-assisted error explanations
- Performance and bundle-size optimization

AI-assisted features are planned, not currently implemented.

## Contributing

Report bugs or suggest improvements through [GitHub Issues](https://github.com/arghaneeldas/LabBook-AI/issues). For code contributions, create a feature branch and submit a pull request with a clear description and testing notes.

---

<div align="center">

**LabBook AI — Bringing academic lab workflows into the digital era.**

[Live application](https://lab-book-ai.vercel.app/) · [Repository](https://github.com/arghaneeldas/LabBook-AI)

</div>
