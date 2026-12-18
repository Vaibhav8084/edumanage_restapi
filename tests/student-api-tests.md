# Student Management REST API — Test Plan & Checklist

Use this guide alongside [Student_Management_API.postman_collection.json](../Student_Management_API.postman_collection.json) to verify all endpoints and error-handling paths.

Base URL: `http://localhost:5000`

---

## 1. Verify Database Connectivity (Health Check)
- **Method & URL:** `GET /api/health`
- **Expected Status:** `200 OK`
- **Expected Response:**
  ```json
  {
    "success": true,
    "message": "Server and database are healthy",
    "data": {
      "server": "UP",
      "database": {
        "status": "CONNECTED"
      }
    }
  }
  ```

## 2. Create a Student
- **Method & URL:** `POST /api/students`
- **Body:**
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
- **Expected Status:** `201 Created`
- **Assertions:** `success: true`, `data.id` is present, `data.student_id === "STU1001"`.

## 3. Retrieve All Students
- **Method & URL:** `GET /api/students`
- **Expected Status:** `200 OK`
- **Assertions:** `success: true`, `data` is an array, `pagination` contains `total`, `page`, `limit`, `totalPages`, `hasNextPage`, `hasPrevPage`.

## 4. Test Pagination
- **Method & URL:** `GET /api/students?page=1&limit=5`
- **Expected Status:** `200 OK`
- **Assertions:** `pagination.page === 1`, `pagination.limit === 5`, `data.length <= 5`.

## 5. Search Students
- **Method & URL:** `GET /api/students?search=Rahul`
- **Expected Status:** `200 OK`
- **Assertions:** Matches records by `full_name`, `student_id`, `email`, or `department`.

## 6. Filter Students
- **Method & URL:** `GET /api/students?department=Computer%20Science&status=Active`
- **Expected Status:** `200 OK`
- **Assertions:** All returned rows have `department === "Computer Science"` and `status === "Active"`.

## 7. Retrieve Student By ID
- **Method & URL:** `GET /api/students/1`
- **Expected Status:** `200 OK`
- **Assertions:** `success: true`, `data.id === 1`.

## 8. Update Student Information
- **Method & URL:** `PUT /api/students/1`
- **Body:**
  ```json
  {
    "phone": "9876501234",
    "semester": 4,
    "status": "Active"
  }
  ```
- **Expected Status:** `200 OK`
- **Assertions:** `data.semester === 4`, `data.phone === "9876501234"`.

## 9. Retrieve Student Statistics
- **Method & URL:** `GET /api/students/stats`
- **Expected Status:** `200 OK`
- **Assertions:** Returns `totalStudents`, `activeStudents`, `inactiveStudents`, `graduatedStudents`, and `departmentCounts`.

## 10. Duplicate Student ID (Negative Test)
- **Method & URL:** `POST /api/students`
- **Body:** Reuse `"student_id": "STU1001"` with a different email.
- **Expected Status:** `409 Conflict`
- **Assertions:** `success: false`, `message: "Student ID already exists"`.

## 11. Invalid Email Format (Negative Test)
- **Method & URL:** `POST /api/students`
- **Body:** Include `"email": "invalid-email"`.
- **Expected Status:** `400 Bad Request`
- **Assertions:** `success: false`, `message: "Validation failed"`, `errors` includes field `"email"`.

## 12. Missing Required Fields (Negative Test)
- **Method & URL:** `POST /api/students`
- **Body:** `{ "full_name": "Incomplete" }`
- **Expected Status:** `400 Bad Request`
- **Assertions:** `success: false`, `errors` lists missing required fields (`student_id`, `email`, `department`, `course`).

## 13. Non-Existing Student ID (Negative Test)
- **Method & URL:** `GET /api/students/999999` (also test `PUT` and `DELETE` on `999999`)
- **Expected Status:** `404 Not Found`
- **Assertions:** `success: false`, `message: "Student not found"`.

## 14. Delete Student
- **Method & URL:** `DELETE /api/students/1`
- **Expected Status:** `200 OK`
- **Assertions:** `success: true`, `message: "Student deleted successfully"`.
