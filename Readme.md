# AIRMAN Backend Developer Technical Assessment

## 🚀 Overview

This project implements a mini AIRMAN backend system consisting of two services:

* **Skynet (Node.js + TypeScript)**
  Core backend managing users, courses, enrollments, and evaluations.

* **Maverick (FastAPI - Python)**
  AI/analytics microservice that generates structured learning insights based on evaluation data.

---

## 🏗️ Architecture

```
Client (Thunder/Postman)
        ↓
Skynet API (Node.js)
        ↓
PostgreSQL Database
        ↓
Maverick API (FastAPI)
```

### Flow:

1. Skynet handles core business logic and data storage.
2. When insight is requested:

   * Skynet calls Maverick API
   * Maverick returns structured insights
   * Skynet stores them in `evaluation_insights`

---

## 🧰 Tech Stack

### Skynet Service

* Node.js
* TypeScript
* Express
* PostgreSQL
* pg (node-postgres)
* Axios (for service-to-service communication)

### Maverick Service

* Python 3.10
* FastAPI
* Pydantic

---

## 📦 Project Structure

```
airman_assessment/
│
├── skynet/
│   ├── src/
│   │   ├── config/
│   │   ├── controllers/
│   │   ├── routes/
│   │   ├── middleware/
│   │   └── index.ts
│   ├── package.json
│   └── tsconfig.json
│
├── maverick/
│   ├── main.py
│   └── requirements.txt
│
└── README.md
```

---

## ⚙️ Setup Instructions

### 1️⃣ Clone Repository

```
git clone <your-repo-url>
cd airman_assessment
```

---

### 2️⃣ Setup PostgreSQL

Create database:

```sql
CREATE DATABASE airman_db;
```

Run schema (tables):

* users
* courses
* enrollments
* evaluations
* evaluation_insights

---

### 3️⃣ Setup Skynet (Node.js)

```
cd skynet
npm install
npm run dev
```

Server runs on:

```
http://localhost:5000
```

---

### 4️⃣ Setup Maverick (FastAPI)

```
cd maverick
python -m venv venv
venv\Scripts\activate
pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```

Service runs on:

```
http://localhost:8000
```

---

## 🔑 API Endpoints

### 👥 People

#### GET /api/people

* List users
* Supports filtering by role
* Includes course + evaluation stats

---

### 📊 Evaluations

#### GET /api/evaluations?personId=ID

* Get evaluations for a student

#### GET /api/evaluations/:id

* Get full evaluation details
* Includes insights if generated

---

#### POST /api/evaluations

Create evaluation

**Body:**

```json
{
  "personId": 5,
  "evaluatorId": 2,
  "courseId": 1,
  "periodStart": "2024-03-01",
  "periodEnd": "2024-03-31",
  "overallRating": 4,
  "technicalRating": 4,
  "nonTechnicalRating": 5,
  "remarks": "Good performance",
  "status": "submitted"
}
```

---

#### POST /api/evaluations/:id/generate-insight

* Calls Maverick service
* Stores AI-generated insight

---

## 🤖 Maverick API

### POST /insights/generate

**Input:**

```json
{
  "student_name": "Arjun Mehta",
  "course_name": "CPL Integrated",
  "overall_rating": 3,
  "technical_rating": 2,
  "non_technical_rating": 4,
  "remarks": "Needs improvement"
}
```

**Output:**

```json
{
  "summary": "...",
  "focus_areas": [],
  "study_recommendations": []
}
```

---

## 🔐 Auth Model (Simplified)

Uses headers:

```
x-user-id: 2
x-user-role: instructor
```

### Rules:

* Students → can view only their data
* Instructors → create/update their evaluations
* Admin → full access

---

## ✅ Validation Rules

* Ratings must be between 1–5
* `periodEnd >= periodStart`
* No duplicate evaluation per student/course/period
* Only students can be evaluated
* Evaluator must be instructor/admin

---

## 📊 Features Implemented

✔ People directory
✔ Evaluation CRUD (partial)
✔ Aggregations (avg rating, count)
✔ Duplicate prevention
✔ Validation rules
✔ FastAPI integration
✔ Insight storage
✔ Basic auth (header-based)

---

## ⚠️ Known Limitations

* No full JWT auth (simplified headers used)
* No Docker setup (can be added)
* AI logic is rule-based (not real LLM)

---

## 🧠 Design Decisions

* Used **raw SQL (pg)** for better control and clarity
* Separate **Node + Python services** to mimic real microservices
* Insight generation kept **deterministic and structured**
* Validation handled at API layer + DB constraints

---

## 🚀 Future Improvements

* Add Docker Compose
* Implement JWT authentication
* Add pagination & filtering
* Improve AI logic with LLM
* Add update evaluation endpoint (PATCH)

---

## 👨‍💻 Author

Amisha Thakur

---

## 🎯 Conclusion

This project demonstrates:

* Backend architecture design
* Multi-service communication
* Data modeling & validation
* Clean API development
* Real-world system thinking

---
