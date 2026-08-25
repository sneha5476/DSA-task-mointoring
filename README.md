# Task Monitoring System

A full-stack DSA task management and progress monitoring platform built with **React.js, FastAPI, and Supabase**.

## 📌 Overview

The Task Monitoring System helps manage DSA problems, assign tasks, track user progress, and monitor task performance in one place.

The application has two main roles:

* **Admin** — manages DSA problems and monitors users and their task progress.
* **User** — views available problems, assigns tasks to themselves, updates progress, and submits a LinkedIn post URL after completing a task.

## ✨ Features

### Admin

* Create DSA problems
* Update and delete problems
* View registered users
* Monitor user task performance
* View task status and progress
* Track Not Started, Ongoing, and Completed tasks
* View submitted LinkedIn URLs
* Open users' LinkedIn posts for verification

### User

* Register and log in
* Email confirmation
* Continue with Google
* View available DSA problems
* Filter problems by difficulty and topic
* Assign problems to themselves
* Start and update tasks
* Track task progress
* Submit LinkedIn post URL after completion
* Edit submitted LinkedIn URL
* View Not Started, Ongoing, and Completed tasks

## 🛠️ Technology Stack

### Frontend

* React.js
* Vite
* JavaScript
* HTML5
* CSS3
* Bootstrap

### Backend

* Python
* FastAPI
* REST APIs

### Database & Authentication

* Supabase
* PostgreSQL
* Supabase Authentication
* Email/Password Authentication
* Google OAuth

## 🏗️ Architecture

```text
                    Task Monitoring System
                              │
                ┌─────────────┴─────────────┐
                │                           │
          React.js Frontend            FastAPI Backend
                │                           │
                └─────────────┬─────────────┘
                              │
                         REST APIs
                              │
                              ▼
                    Supabase PostgreSQL
                              │
                       Supabase Auth
```

## 🔄 Task Workflow

```text
Admin creates DSA Problem
          ↓
User views available Problems
          ↓
User assigns Problem
          ↓
Task → Not Started
          ↓
User starts working
          ↓
Task → Ongoing
          ↓
User updates Progress
          ↓
User completes Task
          ↓
User submits LinkedIn URL
          ↓
Task → Completed
          ↓
Admin monitors and verifies
```

## 🔐 Authentication

The application uses **Supabase Authentication** for:

* Email and password registration/login
* Email confirmation
* Google authentication
* Session management

Role-based access separates **Admin** and **User** functionality.

## 📊 Task Status

| Status      | Description                                                     |
| ----------- | --------------------------------------------------------------- |
| Not Started | Task is assigned but work has not started                       |
| Ongoing     | User is currently working on the task                           |
| Completed   | User completed the task and submitted the required LinkedIn URL |

## 🚀 Getting Started

### 1. Clone the repository

```bash
git clone <your-repository-url>
cd task-monitoring
```

### 2. Frontend Setup

```bash
cd frontend
npm install
npm run dev
```

The frontend runs using the Vite development server.

### 3. Backend Setup

Open a new terminal:

```bash
cd backend
python -m venv venv
```

Activate the virtual environment on Windows:

```bash
venv\Scripts\activate
```

Install dependencies:

```bash
pip install -r requirements.txt
```

Start FastAPI:

```bash
uvicorn main:app --reload
```

### 4. Environment Variables

Create the required `.env` files and configure your Supabase and application credentials.

**Do not commit `.env` files or secret keys to GitHub.**

## 🔗 API

The backend exposes REST APIs through FastAPI for operations such as:

* Authentication-related operations
* User management
* Problem management
* Task assignment
* Task progress updates
* Task completion
* LinkedIn URL submission

FastAPI also provides interactive API documentation through its Swagger UI when the backend is running.

## 🔒 Security

The application uses:

* Supabase Authentication
* Role-based access control
* Backend authorization
* Input validation
* Environment variables for sensitive configuration
* Protected API operations

## 📁 Project Structure

```text
task-monitoring/
│
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   ├── pages/
│   │   ├── layouts/
│   │   ├── context/
│   │   ├── hooks/
│   │   ├── services/
│   │   ├── routes/
│   │   ├── utils/
│   │   └── assets/
│   ├── package.json
│   └── vite.config.js
│
├── backend/
│   ├── routers/
│   ├── schemas/
│   ├── models/
│   ├── services/
│   ├── utils/
│   ├── main.py
│   └── requirements.txt
│
└── README.md
```

## 🎯 Project Goal

The goal of this project is to make **DSA task assignment, progress tracking, and user performance monitoring easier and more organized in one platform**.

## 🔮 Future Improvements

* Real-time notifications
* Deadline reminders
* Advanced performance analytics
* Activity logs
* More detailed admin reports
* Additional task management features

## 👩‍💻 Author

**Sneha**

Built as a full-stack project using **React.js, FastAPI, and Supabase**.
