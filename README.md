# LeadPulse CRM — Full-Stack Lead Management & Lifecycle Platform

LeadPulse is a full-stack Lead Management platform built with **Node.js/Express**, **PostgreSQL**, and **React (Vite)**. It provides public lead capture, role-based access control (RBAC), sales pipeline Kanban & sortable table views, automatic activity tracking, and Jest/Supertest integration test coverage.

---

## Production Hosting & Deployment Guide

### 1. Database Hosting (Neon / Supabase PostgreSQL)
1. **Create Database Instance**:
   - Register a free PostgreSQL instance at [Neon.tech](https://neon.tech) or [Supabase.com](https://supabase.com).
2. **Execute Schema SQL**:
   - Open the SQL Editor on Neon/Supabase and run the DDL definitions from [`schema.sql`](file:///D:/lead-platform/schema.sql):
     ```sql
     CREATE TYPE user_role AS ENUM ('admin', 'member');
     CREATE TABLE users (...);
     CREATE TYPE lead_status AS ENUM ('new', 'contacted', 'qualified', 'closed');
     CREATE TABLE leads (...);
     CREATE TABLE lead_notes (...);
     CREATE TABLE activity_log (...);
     ```
3. **Copy Connection Details**:
   - Obtain database host, port, user, password, and database name from your Neon/Supabase dashboard.

---

### 2. Backend Hosting (Render / Railway Web Service)
1. **Deploy to Render**:
   - Create a **New Web Service** on [Render.com](https://render.com) pointing to your repository.
   - Set **Root Directory**: `server`
   - Set **Build Command**: `npm install`
   - Set **Start Command**: `npm start` (`node server.js`)
2. **Environment Variables Configured on Render/Railway**:
   | Variable | Example Value | Description |
   | :--- | :--- | :--- |
   | `NODE_ENV` | `production` | Enables production cookie & SSL settings |
   | `PORT` | `10000` | Port assigned by host |
   | `DB_HOST` | `ep-xyz.neon.tech` | PostgreSQL host from Neon/Supabase |
   | `DB_PORT` | `5432` | PostgreSQL port |
   | `DB_USER` | `neondb_owner` | Database user |
   | `DB_PASSWORD` | `<your_db_password>` | Database password |
   | `DB_NAME` | `neondb` | Database name |
   | `ACCESS_TOKEN_SECRET` | `<64_char_random_secret>` | JWT secret for signing access tokens |
   | `REFRESH_TOKEN_SECRET` | `<64_char_random_secret>` | JWT secret for signing refresh tokens |
   | `CLIENT_URL` | `https://your-app.onrender.com` | Allowed CORS origin |

---

## API Reference & Endpoint Contract

### Standard HTTP Status Codes Returned
- **`200 OK`**: Successful GET, PATCH, PUT, and DELETE operations.
- **`201 Created`**: Successful POST creation operations.
- **`400 Bad Request`**: Missing parameters, invalid ID formats, or invalid enum values.
- **`401 Unauthorized`**: Unauthenticated request or expired token.
- **`403 Forbidden`**: Role restriction failure (e.g. member accessing admin endpoints).
- **`404 Not Found`**: Lead or User resource not found.
- **`500 Internal Server Error`**: Database error or unhandled backend failure.

---

### 1. Authentication Endpoints (`/api/auth`)

#### `POST /api/auth/register` — Public User Registration
- **Access**: Public
- **Request Body**:
  ```json
  {
    "name": "Jane Smith",
    "email": "jane@company.com",
    "password": "securepassword123"
  }
  ```
- **Response (`201 Created`)**:
  ```json
  {
    "status": "success",
    "message": "User registered successfully",
    "data": {
      "user": {
        "id": 2,
        "name": "Jane Smith",
        "email": "jane@company.com",
        "role": "member",
        "created_at": "2026-07-26T22:00:00.000Z"
      }
    }
  }
  ```

#### `POST /api/auth/login` — User Login
- **Access**: Public
- **Request Body**:
  ```json
  {
    "email": "jane@company.com",
    "password": "securepassword123"
  }
  ```
- **Response (`200 OK`)**: Sets HTTP-only `accessToken` and `refreshToken` cookies.
  ```json
  {
    "status": "success",
    "message": "Login successful",
    "data": {
      "user": { "id": 2, "name": "Jane Smith", "email": "jane@company.com", "role": "member" }
    }
  }
  ```

#### `GET /api/auth/me` — Current User Profile
- **Access**: Authenticated (`isAuthenticated`)
- **Response (`200 OK`)**:
  ```json
  {
    "status": "success",
    "data": { "user": { "id": 2, "name": "Jane Smith", "email": "jane@company.com", "role": "member" } }
  }
  ```

---

### 2. Admin User Role Management (`/api/users`)

#### `GET /api/users` — List All Users
- **Access**: Admin Only (`isAuthenticated`, `isAdmin`)
- **Response (`200 OK`)**:
  ```json
  {
    "status": "success",
    "data": { "users": [ { "id": 1, "name": "Admin", "email": "admin@company.com", "role": "admin" } ] }
  }
  ```

#### `PATCH /api/users/:id/role` — Assign / Update User Role
- **Access**: Admin Only (`isAuthenticated`, `isAdmin`)
- **Request Body**:
  ```json
  { "role": "admin" }
  ```
- **Response (`200 OK`)**:
  ```json
  {
    "status": "success",
    "message": "User role successfully updated to admin",
    "data": {
      "user": { "id": 2, "name": "Jane Smith", "role": "admin" },
      "updated_by": { "id": 1, "name": "Admin User", "email": "admin@company.com", "role": "admin" }
    }
  }
  ```

---

### 3. Lead Lifecycle Endpoints (`/api/leads`)

#### `POST /api/leads/capture` — Public Lead Capture
- **Access**: Unauthenticated
- **Request Body**:
  ```json
  {
    "name": "Acme Corporation",
    "contact_info": "contact@acme.com | +1 555-0199"
  }
  ```
- **Response (`201 Created`)**:
  ```json
  {
    "status": "success",
    "message": "Lead captured successfully",
    "data": {
      "lead": {
        "id": 1,
        "name": "Acme Corporation",
        "contact_info": "contact@acme.com | +1 555-0199",
        "status": "new",
        "assigned_to": null,
        "created_at": "2026-07-26T22:00:00.000Z"
      }
    }
  }
  ```

#### `GET /api/leads` — List Leads with Pagination & Filtering
- **Access**: Authenticated (`isAuthenticated`)
- **Expected Query Parameters**:
  - `status` (`new` \| `contacted` \| `qualified` \| `closed`) — Filter by status stage
  - `assigned_to` (`<userId>` \| `unassigned`) — Filter by assignee
  - `search` (`<keyword>`) — Case-insensitive search on name/contact_info
  - `limit` (`10` \| `25` \| `50`, max `100`) — Record limit per page
  - `page` (`1`, `2`, ...) — Page number
  - `offset` (`0`, `10`, ...) — Alternative offset value
- **Response (`200 OK`)**:
  ```json
  {
    "status": "success",
    "data": {
      "leads": [
        {
          "id": 1,
          "name": "Acme Corporation",
          "contact_info": "contact@acme.com",
          "status": "new",
          "assigned_to": 2,
          "assigned_to_name": "Jane Smith",
          "created_at": "2026-07-26T22:00:00.000Z"
        }
      ],
      "pagination": {
        "total": 45,
        "count": 1,
        "limit": 10,
        "offset": 0,
        "page": 1,
        "totalPages": 5
      }
    }
  }
  ```

#### `GET /api/leads/:id` — Comprehensive Single Lead View
- **Access**: Authenticated (`isAuthenticated`)
- **Response (`200 OK`)**:
  ```json
  {
    "status": "success",
    "data": {
      "lead": { "id": 1, "name": "Acme Corporation", "status": "qualified" },
      "notes": [
        { "id": 10, "author_name": "Jane Smith", "content": "Client demo scheduled", "created_at": "2026-07-26T22:10:00Z" }
      ],
      "activity": [
        { "id": 15, "action": "Status updated from 'new' to 'qualified'", "performed_by_name": "Jane Smith", "created_at": "2026-07-26T22:08:00Z" }
      ]
    }
  }
  ```

#### `PATCH /api/leads/:id/status` — Update Lead Status
- **Access**: Authenticated (`isAuthenticated`)
- **Request Body**: `{ "status": "qualified" }`
- **Response (`200 OK`)**: Updates stage and automatically records entry in `activity_log`.

#### `PATCH /api/leads/:id/assign` — Reassign Lead
- **Access**: Authenticated (`isAuthenticated`)
- **Request Body**: `{ "assigned_to": 2 }` (or `null` to unassign)
- **Response (`200 OK`)**: Updates assignment and automatically records entry in `activity_log`.

#### `POST /api/leads/:id/notes` — Add Note to Lead
- **Access**: Authenticated (`isAuthenticated`)
- **Request Body**: `{ "content": "Followed up with lead representative." }`
- **Response (`201 Created`)**: Adds note and records activity log.

#### `DELETE /api/leads/:id` — Delete Lead
- **Access**: Admin Only (`isAuthenticated`, `isAdmin`)
- **Response (`200 OK`)**: `{ "status": "success", "message": "Lead deleted successfully" }`

---

## Local Development & Testing

### 1. Start Server
```bash
cd server
npm install
npm run dev
```

### 2. Start React App
```bash
cd client
npm install
npm run dev
```

### 3. Run Backend Integration Tests
```bash
cd server
npm test
```
*Executes 19 integration tests via Jest and Supertest covering 401 Auth rules, 403 Admin RBAC rules, Core Flow 1 (Capture), and Core Flow 2 (Lifecycle).*
