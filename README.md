# TaskFlow — Personal Task & Project Manager (MERN Stack)

TaskFlow is a full-stack personal task and project management web application built with **MongoDB, Express.js, React, and Node.js (MERN)**.

---

## Features

### Public Pages (No Login Required)
- **Landing Page (`/`):** Short introduction to TaskFlow with **Login** and **Sign Up** buttons.
- **Sign Up (`/signup`):** Register with Name, Email, Password, and Confirm Password—includes field validation, password visibility toggle (eye icon), and redirects you to the Login page after creating your account.
- **Login (`/login`):** Sign in with Email and Password, includes password visibility toggle (eye icon) and clear error messages when details are wrong.

### Protected Pages (Login Required)
- **Dashboard (`/dashboard`):** Live summary cards (**Total Tasks**, **Completed**, **Overdue**, **Due Today**) plus a **Recent Tasks** list.
- **Projects & Tasks (`/tasks`):**
  - Create, view, edit, and delete **Projects** via the **All Projects** panel and **New Project** button.
  - Create, edit, and delete **Tasks** with title, description, project, status (`To Do`, `In Progress`, `Done`), priority (`Low`, `Medium`, `High`), and due date.
  - Search tasks by keyword and filter by **Status**, **Priority**, or **Project** (or click **All Tasks** to reset filters).
  - Switch between **List View** and an interactive **Drag-and-Drop Kanban View** (`To Do` / `In Progress` / `Done`).
- **Profile (`/profile`):** Update your name and email, change your password (with password visibility toggles), or permanently delete your account.

---

## Project Structure

```text
TaskFlow/
├── client/                 # React frontend (Vite)
│   ├── src/
│   │   ├── api/            # Axios setup with automatic JWT header
│   │   ├── components/     # Navbar, ProtectedRoute, PasswordInput
│   │   ├── context/        # AuthContext (login/register/logout state)
│   │   ├── pages/          # Landing, SignUp, Login, Dashboard, Tasks, Profile
│   │   └── utils/          # Date and status/priority badge helpers
│   ├── index.html
│   ├── package.json
│   └── vite.config.js      # Proxies /api requests to http://localhost:5000
│
└── server/                 # Node.js + Express backend API
    ├── config/db.js        # MongoDB connection helper
    ├── middleware/         # JWT authentication guard (authMiddleware.js)
    ├── models/             # Mongoose schemas (User, Project, Task)
    ├── routes/             # API routes (auth, profile, projects, tasks)
    ├── .env.example        # Template showing required environment variables
    ├── package.json
    └── server.js           # Backend entry point
```

---

## Before You Start (Prerequisites)

Make sure you have:
1. **Node.js (v18 or newer)** and **npm** installed — check in your terminal with:
   ```powershell
   node -v
   npm -v
   ```
2. A **MongoDB database** — either a free [MongoDB Atlas](https://www.mongodb.com/atlas) cloud cluster or MongoDB installed locally.

---

## First-Time Setup (Step by Step)

Open a terminal inside the `TaskFlow` folder and follow these steps in order:

### Step 1: Install Backend Packages
Go into the `server` folder and install its dependencies:
```powershell
cd server
npm install
```

### Step 2: Generate a `JWT_SECRET`

### Step 3: Create Your `server/.env` File
Do **not** edit `.env.example` (leave it as a safe template). Instead, create a new file named **`.env`** inside `server/` (`server/.env`) with these 3 lines:

```env
PORT=5000
MONGO_URI=your_mongodb_connection_string_here
JWT_SECRET=paste_the_generated_secret_here
```

**If using MongoDB Atlas:**
1. In Atlas, go to **Security → Database Access** and verify your database username & password.
2. Replace `<password>` in your Atlas connection string with your real database user password (remove the `<` and `>` brackets).
3. Add a database name (such as `taskflow`) before the `?`, for example:
   ```env
   MONGO_URI=mongodb+srv://myuser:mypassword@cluster0.xxxxx.mongodb.net/taskflow?retryWrites=true&w=majority
   ```
   *(Tip: Use only letters and numbers in your database password so special characters like `@` or `#` don't break the URL.)*
4. Under **Security → Network Access** in Atlas, make sure your IP address (or `0.0.0.0/0` for development) is allowed.

### Step 4: Install Frontend Packages
Go back to the root folder, enter `client`, and install its dependencies:
```powershell
cd ..\client
npm install
```

---

## How to Run the App

You need **two terminal windows** running at the same time (one for the backend, one for the frontend):

### Terminal 1 — Start the Backend Server
```powershell
cd server
npm run dev
```
You should see:
- `Server running on port 5000`
- `MongoDB connected: ...`

### Terminal 2 — Start the Frontend App
```powershell
cd client
npm run dev
```
Vite will display a local URL (usually `http://localhost:5173`). Open that URL in your browser.

---

## Other Useful Commands

- **Build frontend for production** (checks for React build/syntax errors):
  ```powershell
  cd client
  npm run build
  ```
- **Run backend without `nodemon`** (production mode):
  ```powershell
  cd server
  npm start
  ```

---

## Common Issues & Fixes

- **`Error: MONGO_URI is missing in server/.env`**
  - Make sure the file is named `.env` (not `.env.txt` or `.env.example`) and sits directly inside `server/`.
- **Frontend shows network errors when logging in**
  - Check that Terminal 1 (`server`) is running on port `5000` and connected to MongoDB before using the app in Terminal 2 (`client`).
