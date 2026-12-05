# Hireverse

Hireverse is a two-sided early-career hiring platform for computer engineering candidates and recruiters. Candidates practice coding, document projects, verify understanding of code in a repository, and apply to jobs using their Hireverse profile. Recruiters publish roles, search candidate profiles, review applications, and record hiring stages.

```mermaid
flowchart LR
  Candidate[Candidate] --> Web[React + Vite]
  Recruiter[Recruiter] --> Web
  Web --> API[Express API]
  API --> Mongo[(MongoDB)]
  API --> Judge[Judge0]
  API --> GitHub[GitHub repository API]
  API --> LLM[Configured LLM provider]
```

## Major workflows

- **Coding practice:** problem catalog, constraints and examples, starter code, visible/hidden test cases, submissions, verdict history, and solved counts. Curated question data can be inserted locally without spending Judge0 calls.
- **Repository verification:** candidates connect a repository, answer questions based on selected code, and receive confidence scores with per-answer evaluation evidence. The evaluation is supporting evidence for human review, not an automated hiring decision.
- **Candidate profile:** skills, desired role, experience, education, projects, and links are editable independently of login and signup.
- **Recruiter workspace:** create/edit/close/delete job posts, view full job details, browse/filter available candidates, and open their detailed profiles.
- **Applications:** candidates apply using their Hireverse profile. Recruiters can move each application through `applied → reviewing → shortlisted → interview → offered` or `rejected`, and maintain recruiter-only notes. Candidates see status and stage history, not private notes.
- **Explainable matching:** job and candidate views show a percentage plus component evidence for skills, role preference, experience, projects, and completed repository verification. It is a heuristic for sorting and discussion, not a prediction of performance.
- **Streaks:** candidate practice activity tracks consecutive days.

## Architecture

- `frontend/` — React, Vite, React Router, Monaco editor.
- `backend/` — Express API, Mongoose models, authentication and role middleware.
- MongoDB stores accounts, profiles, problems, submissions, repository verifications, jobs, applications, and status history.
- Judge0 runs candidate code submissions. The question seeder validates bundled reference solutions locally and writes questions directly to MongoDB.
- Repository analysis and AI scoring need the configured GitHub and LLM provider credentials. Provider outages or rate limits can temporarily prevent verification scoring.

## Local setup

### Backend

```bash
cd backend
npm install
cp .env.example .env
npm run dev
```

Configure the MongoDB connection and any integrations you need in `backend/.env`. Use the environment variable names in `.env.example`; never commit real credentials. Admin creation uses `npm run seed:admin` with the configured admin environment fields.

### Using Groq for AI verification

Groq is an optional alternative to Gemini/Anthropic. Create a key in the [Groq Console](https://console.groq.com/keys), then set these values in `backend/.env`:

```env
LLM_PROVIDER=groq
GROQ_API_KEY=your_groq_key
LLM_MODEL=openai/gpt-oss-20b
```

Restart the backend after changing the provider. Groq offers free usage with model-specific limits; hitting a limit returns an API error, so check the current [rate limits](https://console.groq.com/docs/rate-limits). The backend uses Groq's OpenAI-compatible chat endpoint and structured JSON output for interview questions and scoring.

### Frontend

```bash
cd frontend
npm install
cp .env.example .env
npm run dev
```

Set `VITE_API_URL` to the backend API origin. Vite serves the UI at `http://localhost:5173` by default.

## Populate a project demonstration

Seed curated questions without calls to Judge0:

```bash
cd backend
npm run seed:questions
```

This inserts the included 21 question pack after locally checking the bundled JavaScript reference solutions against the visible and hidden examples. It does not change the execution path for real candidate submissions.

Create recruiter demo roles first, then synthetic candidate profiles and sample applications:

```bash
npm run seed:demo-jobs
npm run seed:demo-candidates
```

The demo roles require exactly one recruiter account in the database. Candidate profiles use fictional personal names, remain marked **DEMO** in the recruiter UI, use reserved `.invalid` emails, and receive random inaccessible passwords. Sample applications populate pipeline stages for presentation. They do not create fake repository-verification results or coding submissions. The seeders are idempotent for their intended records. New accounts choose a unique username at signup.

## Evaluation and limitations

See [docs/major-project-evaluation.md](docs/major-project-evaluation.md) for the feature map, matching heuristic, demonstration plan, and honest evaluation limitations. Keep demo records clearly identified during a presentation, and replace them with consenting real participants before reporting user-study results.

## Security and deployment notes

- Keep `.env` out of Git and rotate any credential that has ever been committed.
- Configure production CORS, secure cookies, TLS, database access controls, and rate limits before public deployment.
- Demo candidate data is fictional and must not be presented as actual applicants or evidence of real hiring outcomes.
- Repository verification and AI scoring depend on external providers; retain useful error handling and do not describe a failed or unavailable evaluation as a pass.
