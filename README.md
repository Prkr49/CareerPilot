# CareerPilot — Job Application Tracker & AI Career Assistant (MERN Stack)

## 📌 Overview
**CareerPilot** is a full-stack job application tracking system and AI-powered career assistant built using the **MERN stack** (MongoDB, Express, React, Node.js).  
It helps job seekers, students, and professionals organize job applications, track daily task deadlines, prepare for interviews, and get real-time AI-assisted career guidance.

---

## ⭐ Features

### 🔐 Authentication & Security
- User Signup & Login with JWT-based authentication
- Password hashing using `bcryptjs`
- Email verification workflow via Brevo API with HTML email templates
- Resend verification link functionality for unverified accounts
- Secure Password Reset flow (Forgot Password / Reset Password via token)
- Rate limiting middleware to prevent brute-force attacks on auth endpoints

### 📄 Job Application Management
- Add new job applications with complete details (Company, Role, Job Link, Status, Notes)
- Real-time status updates (*Applied* → *Screening* → *Interview* → *Offer* → *Rejected*)
- Delete job applications
- Overview analytics (Total applications, active interviews, offers received)

### ✔️ Daily Task Tracker
- Add daily job search tasks and career goals
- Mark tasks as completed or pending
- Delete finished or unnecessary tasks

### 🤖 CareerPilot AI Assistant
- Integrated with **Google Gemini AI** (`gemini-2.5-flash` / `@google/generative-ai`)
- Modular AI Chat components (`ChatSidebar`, `ChatWindow`, `ChatMessage`, `ChatInput`, `ChatHeader`, `TypingIndicator`)
- Dedicated chat interface for placement advice, resume reviews, interview preparation, and coding guidance
- Multi-session chat support with real-time response rendering via `react-markdown`

### 📄 AI Resume & Job Description Analyzer (RAG)
- Upload a resume **PDF** (max 5MB) with an optional job description
- **Text extraction** via `pdf-parse`, then recursive **chunking with overlap** via LangChain
- **Embeddings** generated with `gemini-embedding-2` (`@langchain/google-genai`) and stored in **MongoDB Atlas Vector Search**, scoped to the owning user and analysis
- **Semantic search** retrieves the most relevant resume sections for the given job description
- **RAG generation step**: retrieved chunks + job description are sent to Gemini (`gemini-2.5-flash`) to produce structured JSON — `matchScore`, `matchingSkills`, `missingSkills`, `resumeImprovements`, and `interviewTopics`
- Auth-protected page (`/resume-analyzer`) with file selection, loading/error states, and scored results
- *Requires a configured `GEMINI_API_KEY` and a MongoDB Atlas Vector Search index (setup steps below)*

### 💬 RAG Skill Gap Chat
- Dedicated `/resume-chat` page: upload a resume PDF **and** a job description (PDF/TXT/MD file or pasted text)
- Shows the saved gap analysis: match score, matching skills, **missing technical skills**, resume improvements, and interview topics
- Follow-up chat is grounded in the candidate's own resume via semantic retrieval on each question, with the saved analysis and conversation history as context
- Chats are linked to their analysis, persisted per user, listed in a sidebar, and can be resumed or deleted
- Works without a live Atlas index by falling back to the resume sections captured during the initial analysis

### 🎨 Modern SaaS UI / UX & Production Readiness
- Responsive, premium dark/light SaaS layout
- Glassmorphic card styling, hover micro-animations, and clean typography
- Styled with Tailwind CSS & custom CSS modules
- Production-ready multi-level `.gitignore` configuration covering environment secrets, build outputs, coverage, logs, and IDE caches

---

## 🏗️ Tech Stack

- **Frontend:** React 19, React Router v7, React Icons, Axios, React Markdown, Tailwind CSS, PostCSS
- **Backend:** Node.js, Express 5, Mongoose (MongoDB Atlas)
- **AI Integration:** `@google/generative-ai` (Google Gemini API), LangChain (`@langchain/google-genai`, `@langchain/mongodb`, `@langchain/textsplitters`, `@langchain/core`)
- **Embeddings & Semantic Search:** `gemini-embedding-2` + MongoDB Atlas Vector Search
- **RAG & PDF Handling:** LangChain text splitters/vector store, `pdf-parse` (text extraction), `multer` (PDF/TXT/MD uploads)
- **Email Service:** Brevo API (`@getbrevo/brevo`)
- **Authentication:** JSON Web Tokens (JWT) + bcryptjs
- **Rate Limiting:** Custom Express Rate Limiter Middleware

---

## 📁 Folder Structure

```
careerpilot/
│── client/                    # React frontend application
│   ├── public/                # Static assets and index.html
│   └── src/
│       ├── components/        # UI & AI Chat components
│       │   └── ai/            # Modular AI chat (ChatSidebar, ChatWindow, etc.)
│       ├── pages/             # Dashboard, Login, Signup, AddJob, CareerAssistant, ResumeAnalyzer, ResumeChat
│       ├── services/          # API clients (chatService.js, gemini.js, analyzeService.js + getAnalysis)
│       ├── styles/            # CSS styles (ResumeAnalyzer.css, ResumeChat.css, Dashboard.css, etc.)
│       └── utils/             # Axios API instance (api.js)
│   ├── .gitignore             # Client production ignore rules
│   └── package.json           # Frontend dependencies & scripts
│── server/                    # Express backend server
│   ├── config/                # Database connection (db.js)
│   ├── controllers/           # Controllers (auth, chat, gemini, job, task, analyze)
│   ├── middleware/            # Auth & rate limiter middleware
│   ├── models/                # Mongoose schemas (User, Job, Task, ResumeAnalysis, Chat)
│   ├── routes/                # Express API routes (auth, jobs, tasks, chat, gemini, analyze)
│   ├── services/              # brevo, pdf (extractUploadText), embedding, vector search, RAG analysis + chat
│   ├── .env                   # Server environment variables (ignored by git)
│   ├── .gitignore             # Server production ignore rules
│   └── package.json           # Backend dependencies & scripts
│── screenshots/               # Application UI screenshots
│── .gitignore                 # Root production ignore rules
└── README.md                  # Comprehensive project documentation
```

---

## 📦 Local Installation & Setup

### 1. Clone the repository
```bash
git clone https://github.com/Prkr49/CareerPilot.git
cd CareerPilot
```

### 2. Configure Environment Variables

Create a `.env` file in the **server** directory:
```env
PORT=5000
JWT_SECRET=your_jwt_secret_key
MONGO_URI=your_mongodb_connection_string

# Email Configuration (Brevo)
BREVO_API_KEY=your_brevo_api_key
FROM_EMAIL=auth.careerpilot@gmail.com

# Frontend Client URL (For CORS & verification links)
CLIENT_URL=http://localhost:3000

# Google Gemini AI API Key (backend only)
GEMINI_API_KEY=your_google_gemini_api_key

# RAG / Resume Analyzer Configuration
GEMINI_EMBEDDING_MODEL=gemini-embedding-2
ATLAS_VECTOR_INDEX=resume_vector_index
ATLAS_VECTOR_COLLECTION=resume_embeddings
```

> **Note:** All AI calls (chat and resume analysis) run on the backend using `GEMINI_API_KEY`. The frontend never stores or sends a Gemini API key.

**RAG prerequisite — MongoDB Atlas Vector Search index:** Before using the Resume Analyzer’s semantic matching, create a vector search index on the `resume_embeddings` collection (name it to match `ATLAS_VECTOR_INDEX`, e.g. `resume_vector_index`):
- **Type:** vector
- **Field:** `embedding` (dimension must match the `gemini-embedding-2` output)
- **Similarity:** cosine
- **Filterable fields:** `user`, `analysisId`

### 3. Install & Start Backend
```bash
cd server
npm install
npm run dev
```
*Backend server will run on `http://localhost:5000`*

### 4. Install & Start Frontend
```bash
cd ../client
npm install
npm start
```
*Frontend application will run on `http://localhost:3000`*

---

## 💬 Using the RAG Skill Gap Chat

Open `http://localhost:3000/resume-chat` after logging in (or click **Skill Gap Chat** on the dashboard). The flow is:

1. Choose a resume PDF (max 5MB).
2. Add a job description by uploading a PDF/TXT/MD file and/or pasting the text.
3. Click **Analyze & start chat**. CareerPilot extracts and chunks the resume, embeds the chunks, stores them in Atlas Vector Search, retrieves the sections most relevant to the JD, and saves a structured gap analysis.
4. Review `matchScore`, `matchingSkills`, **missing technical skills**, `resumeImprovements`, and `interviewTopics`.
5. Ask follow-ups such as "Which technical skills am I missing?" or "Give me a 30-day learning plan." Each question is re-embedded and used to retrieve fresh resume sections; Gemini answers from those sections plus the saved findings and chat history.
6. Old chats appear in the sidebar and can be reopened or deleted.

All requests require the `x-auth-token` header returned by `/api/auth/login`. Example requests:

```bash
# 1. Upload resume + JD file (or send only pasted text in the jobDescription field)
curl -X POST http://localhost:5000/api/analyze/resume \
  -H "x-auth-token: <JWT>" \
  -F "resume=@resume.pdf" \
  -F "jobDescription=@jd.pdf"

# 2. Create a chat linked to the returned analysisId
curl -X POST http://localhost:5000/api/chat \
  -H "x-auth-token: <JWT>" \
  -H "Content-Type: application/json" \
  -d '{"analysisId":"<analysisId>"}'

# 3. Ask a grounded follow-up
curl -X POST http://localhost:5000/api/chat/<chatId>/message \
  -H "x-auth-token: <JWT>" \
  -H "Content-Type: application/json" \
  -d '{"sender":"user","text":"Which technical skills am I missing?"}'

# 4. Reload a saved analysis when resuming a chat
curl http://localhost:5000/api/analyze/<analysisId> -H "x-auth-token: <JWT>"
```

> If the Atlas vector index is unavailable, the chat falls back to the resume sections captured during the initial analysis, so the saved findings remain usable.

---

## 🗂️ API Endpoints

### 🔑 Authentication (`/api/auth`)
| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `POST` | `/api/auth/register` | Register a new user & send email verification link |
| `POST` | `/api/auth/login` | Authenticate user & issue JWT (verified users only) |
| `GET` / `POST` | `/api/auth/verify-email/:token` | Verify user email address token |
| `POST` | `/api/auth/resend-verification` | Resend email verification link |
| `POST` | `/api/auth/forgot-password` | Send password reset token email |
| `POST` | `/api/auth/reset-password/:token` | Reset password using valid token |

### 💼 Jobs (`/api/jobs`)
| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/jobs` | Get all job applications for logged-in user |
| `POST` | `/api/jobs` | Add a new job application |
| `PUT` | `/api/jobs/:id` | Update job status / details |
| `DELETE` | `/api/jobs/:id` | Delete a job application |

### ✅ Tasks (`/api/tasks`)
| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/tasks` | Get all user tasks |
| `POST` | `/api/tasks` | Create a new task |
| `PUT` | `/api/tasks/:id` | Update task status (mark complete/pending) |
| `DELETE` | `/api/tasks/:id` | Delete a task |

### 🤖 AI Chat & Gemini (`/api/chat` & `/api/gemini`)
| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `POST` | `/api/chat` | Create a new chat session (optional `analysisId` makes it a RAG skill-gap chat) |
| `GET` | `/api/chat` | Get all chat sessions for user |
| `GET` | `/api/chat/:id` | Get details/messages of a specific chat |
| `POST` | `/api/chat/:id/message` | Send a message; RAG chats answer from the linked resume analysis |
| `DELETE` | `/api/chat/:id` | Delete a chat session |
| `POST` | `/api/gemini/ask` | Direct prompt endpoint to Gemini AI |

### 📄 Resume Analyzer (`/api/analyze`) — RAG pipeline
> Requires the `x-auth-token` header (JWT).

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `POST` | `/api/analyze/resume` | Upload a resume PDF (multipart field `resume`, max 5MB) with a `jobDescription` field containing pasted text and/or an uploaded PDF/TXT/MD file. Extracts text → chunks → embeds → stores vectors → semantically retrieves top sections → returns a structured AI match analysis. |
| `GET` | `/api/analyze/:id` | Fetch a saved analysis for the logged-in user (used to resume a skill-gap chat). |

**Successful response (`201`):**

```json
{
  "analysisId": "...",
  "fileName": "resume.pdf",
  "jobDescriptionFileName": "jd.pdf",
  "numPages": 3,
  "chunkCount": 42,
  "retrievedChunks": [{ "text": "...", "score": 0.91 }],
  "matchScore": 78,
  "matchingSkills": ["React", "Node.js"],
  "missingSkills": ["AWS"],
  "resumeImprovements": ["...", "..."],
  "interviewTopics": ["..."]
}
```

*When no job description is provided, `retrievedChunks` and the AI analysis fields are omitted and a `message` confirms the resume was indexed. `GET /api/analyze/:id` returns the same fields without the raw `resumeText` and full `chunks` arrays.*

---

## 🚀 Deployment Guide (Prepared for Cloud Deployment)

- **Backend (Render / Railway)**:
  - Deploy the `server/` directory as a Web Service.
  - Build Command: `npm install`
  - Start Command: `npm start`
  - Set Environment Variables (`PORT`, `JWT_SECRET`, `MONGO_URI`, `BREVO_API_KEY`, `FROM_EMAIL`, `CLIENT_URL`, `GEMINI_API_KEY`, `GEMINI_EMBEDDING_MODEL`, `ATLAS_VECTOR_INDEX`, `ATLAS_VECTOR_COLLECTION`).
  - Ensure the MongoDB Atlas Vector Search index exists in the deployed cluster; it powers both the Resume Analyzer and Skill Gap Chat retrieval.

- **Frontend (Vercel / Netlify)**:
  - Deploy the `client/` directory.
  - Framework Preset: `Create React App`
  - Build Command: `npm run build`
  - Output Directory: `build`




