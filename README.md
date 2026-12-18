# Student Management REST API

A modular, secure, and production-ready RESTful backend built with **Node.js**, **Express.js**, and **MySQL** (`mysql2`). Designed for registering, retrieving, searching, filtering, updating, and deleting student records with real database persistence.

---

## Table of Contents

- [Features](#features)
- [Technology Stack](#technology-stack)
- [Project Structure](#project-structure)
- [Prerequisites](#prerequisites)
- [MySQL Installation & Database Setup](#mysql-installation--database-setup)
- [Environment Variables](#environment-variables)
- [Installation & Running the Server](#installation--running-the-server)
- [API Endpoints](#api-endpoints)
- [Postman Testing](#postman-testing)
- [Uploading to GitHub](#uploading-to-github)

---

## Features

- Full **CRUD** operations for student records backed by a real MySQL database.
- **Connection pooling** via `mysql2/promise` with startup connectivity verification.
- **Pagination, search, and filtering** (`page`, `limit`, `search`, `department`, `status`).
- **Student statistics endpoint** (total, active, inactive, graduated, and department-wise counts).
- **Health check endpoint** verifying both server uptime and live database connectivity.
- **Input validation** using `express-validator` (required fields, email format, enum values, date format, integer IDs).
- **SQL injection protection** using parameterized queries throughout.
- **Duplicate prevention** returning `409 Conflict` for duplicate `student_id` or `email`.
- **Centralized error handling** with consistent JSON responses and zero exposure of sensitive credentials.

---

## Technology Stack

- **Runtime:** Node.js (CommonJS)
- **Framework:** Express.js
- **Database:** MySQL
- **MySQL Driver:** `mysql2`
- **Validation:** `express-validator`
- **Environment Config:** `dotenv`
- **CORS:** `cors`
- **Development Auto-Reload:** `nodemon`
- **API Testing:** Postman

---

## Project Structure

```text
student-management-api/
│
├── config/
│   └── db.js                                   # MySQL connection pool & health checks
│
├── controllers/
│   └── studentController.js                    # Request handlers & response formatting
│
├── routes/
│   └── studentRoutes.js                        # Express routes & validation middleware
│
├── middleware/
│   ├── errorMiddleware.js                      # 404 & global error handler
│   └── validationMiddleware.js                 # express-validator rules
│
├── models/
│   └── studentModel.js                         # Parameterized MySQL queries
│
├── database/
│   └── schema.sql                              # Database & students table DDL
│
├── tests/
│   └── student-api-tests.md                    # Manual & automated test checklist
│
├── .env                                        # Local environment variables (gitignored)
├── .env.example                                # Sample environment variables template
├── .gitignore                                  # Files excluded from Git
├── package.json                                # Dependencies & npm scripts
├── server.js                                   # Express app setup & startup
├── Student_Management_API.postman_collection.json
└── README.md
```

---

## Prerequisites

Make sure you have the following installed on your machine:

1. **Node.js** (v18 or higher recommended) and **npm** — [Download Node.js](https://nodejs.org/)
2. **MySQL Server** (v8.0 or higher) — [Download MySQL](https://dev.mysql.com/downloads/)
3. **Postman** (for API testing) — [Download Postman](https://www.postman.com/downloads/)
4. **Git** (for version control) — [Download Git](https://git-scm.com/)

---

## MySQL Installation & Database Setup

1. Start your local MySQL server service (on Windows, ensure the MySQL service is running in **Services**, or start it via MySQL Workbench / CLI).
2. Open MySQL CLI or MySQL Workbench and log in with your MySQL user (e.g., `root`).
3. Run the SQL script located at `database/schema.sql`:

   **Using MySQL CLI:**
   ```bash
   mysql -u root -p < database/schema.sql
   ```

   **Or inside the MySQL prompt:**
   ```sql
   SOURCE database/schema.sql;
   ```

   This creates the database `student_management_db` and the `students` table.

4. Verify the table was created:
   ```sql
   USE student_management_db;
   SHOW TABLES;
   DESCRIBE students;
   ```

---

## Environment Variables

Copy `.env.example` to `.env` (or update the existing `.env` file) with your local MySQL credentials:

```env
PORT=5000
NODE_ENV=development

DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=your_mysql_password
DB_NAME=student_management_db
DB_CONNECTION_LIMIT=10

CORS_ORIGIN=*
```

> **Security Note:** Never commit your `.env` file to GitHub. It is already listed in `.gitignore`.

---

## Installation & Running the Server

1. Navigate into the project folder:
   ```bash
   cd student-management-api
   ```

2. Install all dependencies:
   ```bash
   npm install
   ```

3. Start the server in development mode (with Nodemon):
   ```bash
   npm run dev
   ```

   Or start in production mode:
   ```bash
   npm start
   ```

4. Once connected to MySQL, you should see:
   ```text
   MySQL database connection verified successfully.
   Server running on http://localhost:5000
   ```

---

## API Endpoints

All responses follow a consistent JSON structure:
- **Success:** `{ "success": true, "message": "...", "data": ... }`
- **Error:** `{ "success": false, "message": "..." }`

### 1. Health Check
- **GET** `/api/health`
- **Response (`200 OK`):**
  ```json
  {
    "success": true,
    "message": "Server and database are healthy",
    "data": {
      "server": "UP",
      "environment": "development",
      "uptimeSeconds": 12,
      "timestamp": "2026-12-12T08:30:00.000Z",
      "database": {
        "status": "CONNECTED",
        "latencyMs": 3
      }
    }
  }
  ```

### 2. Create Student
- **POST** `/api/students`
- **Request Body:**
  ```json
  {
    "student_id": "STU1001",
    "full_name": "Rahul Sharma",
    "email": "rahul@example.com",
    "phone": "9876543210",
    "gender": "Male",
    "department": "Computer Science",
    "course": "B.Tech",
    "semester": 3,
    "academic_year": "2026-2027",
    "enrollment_date": "2026-08-01",
    "status": "Active"
  }
  ```
- **Response (`201 Created`):**
  ```json
  {
    "success": true,
    "message": "Student created successfully",
    "data": {
      "id": 1,
      "student_id": "STU1001",
      "full_name": "Rahul Sharma",
      "email": "rahul@example.com",
      "phone": "9876543210",
      "gender": "Male",
      "department": "Computer Science",
      "course": "B.Tech",
      "semester": 3,
      "academic_year": "2026-2027",
      "enrollment_date": "2026-08-01",
      "status": "Active",
      "created_at": "2026-12-12T08:31:00.000Z",
      "updated_at": "2026-12-12T08:31:00.000Z"
    }
  }
  ```

### 3. Get All Students (Pagination, Search & Filtering)
- **GET** `/api/students`
- **Optional Query Parameters:**
  - `page` (default: `1`)
  - `limit` (default: `10`, max: `100`)
  - `search` (matches `full_name`, `student_id`, `email`, or `department`)
  - `department` (exact match, e.g., `Computer Science`)
  - `status` (`Active`, `Inactive`, or `Graduated`)
- **Example:** `GET /api/students?page=1&limit=10&search=Rahul&status=Active`
- **Response (`200 OK`):**
  ```json
  {
    "success": true,
    "message": "Students retrieved successfully",
    "data": [
      {
        "id": 1,
        "student_id": "STU1001",
        "full_name": "Rahul Sharma",
        "email": "rahul@example.com",
        "department": "Computer Science",
        "course": "B.Tech",
        "status": "Active"
      }
    ],
    "pagination": {
      "total": 1,
      "page": 1,
      "limit": 10,
      "totalPages": 1,
      "hasNextPage": false,
      "hasPrevPage": false
    }
  }
  ```

### 4. Get Student By ID
- **GET** `/api/students/:id`
- **Response (`200 OK`):** Returns the matching student object.
- **Error (`404 Not Found`):**
  ```json
  {
    "success": false,
    "message": "Student not found"
  }
  ```

### 5. Update Student
- **PUT** `/api/students/:id`
- **Request Body:** (Send full student object or the fields you want to update)
  ```json
  {
    "phone": "9876501234",
    "semester": 4,
    "status": "Active"
  }
  ```
- **Response (`200 OK`):** Returns the updated student object.

### 6. Delete Student
- **DELETE** `/api/students/:id`
- **Response (`200 OK`):**
  ```json
  {
    "success": true,
    "message": "Student deleted successfully"
  }
  ```

### 7. Student Statistics
- **GET** `/api/students/stats`
- **Response (`200 OK`):**
  ```json
  {
    "success": true,
    "message": "Student statistics retrieved successfully",
    "data": {
      "totalStudents": 12,
      "activeStudents": 9,
      "inactiveStudents": 1,
      "graduatedStudents": 2,
      "departmentCounts": [
        { "department": "Computer Science", "count": 7 },
        { "department": "Electronics", "count": 5 }
      ]
    }
  }
  ```

### HTTP Status Codes Used
| Code | Meaning |
|------|---------|
| `200` | OK (Request succeeded) |
| `201` | Created (Student registered) |
| `400` | Bad Request (Validation or JSON syntax error) |
| `404` | Not Found (Student or route does not exist) |
| `409` | Conflict (Duplicate `student_id` or `email`) |
| `500` | Internal Server Error |
| `503` | Service Unavailable (Health check when DB is down) |

---

## Postman Testing

1. Open **Postman**.
2. Click **Import** and select `Student_Management_API.postman_collection.json` from the project root.
3. Ensure the Node.js server is running (`npm run dev`).
4. Run the requests individually or click **Run collection** in Postman to execute all automated status and schema assertions in order.
5. See `tests/student-api-tests.md` for a detailed test checklist.

---

## Uploading to GitHub

1. Initialize Git inside `student-management-api` (if not already initialized):
   ```bash
   git init
   ```
2. Verify `.env` is ignored (`git status` should **not** list `.env`):
   ```bash
   git status
   ```
3. Stage and commit your files:
   ```bash
   git add .
   git commit -m "Initial commit: Student Management REST API with Node.js, Express, and MySQL"
   ```
4. Create a new repository on GitHub, then link and push:
   ```bash
   git branch -M main
   git remote add origin https://github.com/<your-username>/student-management-api.git
   git push -u origin main
   ```
