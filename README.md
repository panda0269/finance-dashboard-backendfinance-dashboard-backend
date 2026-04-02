# Finance Data Processing and Access Control Backend

A RESTful backend API for a finance dashboard system with Role-Based Access Control (RBAC), financial record management, and real-time analytics using MongoDB aggregation pipelines.

---

## Tech Stack

| Layer         | Technology                        |
|---------------|-----------------------------------|
| Runtime       | Node.js                           |
| Framework     | Express.js                        |
| Database      | MongoDB with Mongoose ODM         |
| Auth          | JWT (jsonwebtoken) + bcryptjs     |
| Validation    | Joi                               |
| Logging       | Morgan                            |
| Security      | Helmet, CORS                      |
| Dev Tool      | Nodemon                           |

---

## Project Structure
```
finance-backend/
├── config/
│   └── db.js                    # MongoDB connection setup
├── controllers/
│   ├── authController.js        # Auth request handlers
│   ├── financialController.js   # Financial CRUD handlers
│   └── analyticsController.js  # Dashboard/analytics handlers
├── middleware/
│   ├── auth.js                  # JWT verification middleware
│   └── checkRole.js             # RBAC role-checking middleware
├── models/
│   ├── User.js                  # User schema + password hashing
│   └── FinancialRecord.js       # Financial record schema + soft delete
├── routes/
│   ├── authRoutes.js            # /api/auth routes
│   ├── financialRoutes.js       # /api/financial routes
│   └── analyticsRoutes.js       # /api/analytics routes
├── services/
│   ├── authService.js           # Auth business logic
│   ├── financialService.js      # Financial CRUD business logic
│   └── analyticsService.js      # Aggregation pipeline logic
├── utils/
│   ├── AppError.js              # Custom error class
│   └── responseHandler.js       # Standardized API responses
├── .env                         # Environment variables (not committed)
├── .gitignore
├── server.js                    # Entry point
└── README.md
```

---

## Setup Instructions

### Prerequisites
- Node.js v16+
- MongoDB (local install) OR a free MongoDB Atlas account

### Installation
```bash
# 1. Clone or download the project
cd finance-backend

# 2. Install dependencies
npm install

# 3. Create and configure .env file
cp .env.example .env
# Then edit .env with your values

# 4. Start the development server
npm run dev
```

### Environment Variables

| Variable        | Description                          | Example                          |
|-----------------|--------------------------------------|----------------------------------|
| `PORT`          | Server port                          | `5000`                           |
| `MONGO_URI`     | MongoDB connection string            | `mongodb://localhost:27017/finance_db` |
| `JWT_SECRET`    | Secret key for JWT signing           | `some_long_random_string`        |
| `JWT_EXPIRES_IN`| Token expiry duration                | `7d`                             |
| `NODE_ENV`      | Environment                          | `development`                    |

---

## Role Permissions Matrix

| Action                    | Admin | Analyst | Viewer |
|---------------------------|-------|---------|--------|
| Register / Login          | ✅    | ✅      | ✅     |
| View own profile          | ✅    | ✅      | ✅     |
| List all users            | ✅    | ❌      | ❌     |
| Update user role/status   | ✅    | ❌      | ❌     |
| Create financial record   | ✅    | ✅      | ❌     |
| Read financial records    | ✅    | ✅      | ✅     |
| Update financial record   | ✅    | ❌      | ❌     |
| Delete financial record   | ✅    | ❌      | ❌     |
| View overview & recent    | ✅    | ✅      | ✅     |
| Full dashboard analytics  | ✅    | ✅      | ❌     |
| Category/monthly/weekly   | ✅    | ✅      | ❌     |

---

## API Endpoints

### Auth Routes — `/api/auth`

| Method | Endpoint                    | Access   | Description                     |
|--------|-----------------------------|----------|---------------------------------|
| POST   | `/api/auth/register`        | Public   | Register a new user             |
| POST   | `/api/auth/login`           | Public   | Login and receive JWT token     |
| GET    | `/api/auth/me`              | All      | Get current user profile        |
| GET    | `/api/auth/users`           | Admin    | List all users                  |
| PATCH  | `/api/auth/users/:id/status`| Admin    | Activate or deactivate a user   |
| PATCH  | `/api/auth/users/:id/role`  | Admin    | Change a user's role            |

### Financial Routes — `/api/financial`

| Method | Endpoint              | Access          | Description                      |
|--------|-----------------------|-----------------|----------------------------------|
| POST   | `/api/financial`      | Admin, Analyst  | Create a financial record        |
| GET    | `/api/financial`      | All             | Get records (with filters)       |
| GET    | `/api/financial/:id`  | All             | Get a single record              |
| PUT    | `/api/financial/:id`  | Admin           | Update a record                  |
| DELETE | `/api/financial/:id`  | Admin           | Soft-delete a record             |

**Supported Query Parameters for GET `/api/financial`:**

| Param       | Type   | Example                  | Description                    |
|-------------|--------|--------------------------|--------------------------------|
| `type`      | string | `?type=income`           | Filter by income or expense    |
| `category`  | string | `?category=Food`         | Filter by category             |
| `startDate` | date   | `?startDate=2024-01-01`  | Filter from this date          |
| `endDate`   | date   | `?endDate=2024-12-31`    | Filter up to this date         |
| `page`      | number | `?page=2`                | Page number (default: 1)       |
| `limit`     | number | `?limit=20`              | Results per page (default: 10) |
| `sortBy`    | string | `?sortBy=amount`         | Sort field                     |
| `order`     | string | `?order=asc`             | Sort direction                 |

### Analytics Routes — `/api/analytics`

| Method | Endpoint                  | Access         | Description                      |
|--------|---------------------------|----------------|----------------------------------|
| GET    | `/api/analytics/dashboard`| Admin, Analyst | Full dashboard payload           |
| GET    | `/api/analytics/overview` | All            | Income, expenses, net balance    |
| GET    | `/api/analytics/categories`| Admin, Analyst| Category-wise breakdown          |
| GET    | `/api/analytics/monthly`  | Admin, Analyst | Monthly trend (default 12 months)|
| GET    | `/api/analytics/weekly`   | Admin, Analyst | Weekly trend (default 8 weeks)   |
| GET    | `/api/analytics/recent`   | All            | Recent transactions feed         |

---

## Testing the API

### Step 1 — Register Users with Different Roles
```bash
# Register an Admin
POST /api/auth/register
{
  "name": "Alice Admin",
  "email": "alice@example.com",
  "password": "password123",
  "role": "Admin"
}

# Register an Analyst
POST /api/auth/register
{
  "name": "Bob Analyst",
  "email": "bob@example.com",
  "password": "password123",
  "role": "Analyst"
}

# Register a Viewer
POST /api/auth/register
{
  "name": "Carol Viewer",
  "email": "carol@example.com",
  "password": "password123",
  "role": "Viewer"
}
```

### Step 2 — Login and Copy the Token
```bash
POST /api/auth/login
{
  "email": "alice@example.com",
  "password": "password123"
}
# Copy the "token" from the response
```

### Step 3 — Use the Token in All Subsequent Requests

Add this header to every protected request:
```
Authorization: Bearer <paste_your_token_here>
```

### Step 4 — Test RBAC (Expected Failures)
```bash
# Login as Viewer (carol), then try to create a record — should get 403
POST /api/financial
Authorization: Bearer <viewer_token>
{ "amount": 100, "type": "income", "category": "Salary" }
# Expected: 403 Access denied

# Login as Analyst (bob), then try to delete a record — should get 403
DELETE /api/financial/<some_id>
Authorization: Bearer <analyst_token>
# Expected: 403 Access denied
```

---

## Design Assumptions and Tradeoffs

1. **Soft Delete over Hard Delete** — Financial records are never permanently removed. The `isDeleted` flag preserves audit history, which is important in finance systems. Deleted records are automatically excluded from all queries via a Mongoose pre-find middleware hook.

2. **Least Privilege Default** — New users default to the `Viewer` role. A role must be explicitly assigned by an Admin to gain higher access.

3. **Password Security** — Passwords are hashed with bcrypt at salt round 12. The password field has `select: false` in the schema so it is never accidentally returned in API responses.

4. **Aggregation over Application-Level Math** — All analytics (totals, trends, breakdowns) use MongoDB aggregation pipelines rather than fetching all records and computing in JavaScript. This is significantly more efficient at scale.

5. **Parallel Query Execution** — The full dashboard endpoint uses `Promise.all()` to run all sub-queries concurrently, minimizing total response time.

6. **Predefined Categories** — Categories are enforced via an enum in both the Mongoose schema and Joi validation. This ensures data consistency and makes aggregation reliable (no typos causing split categories).

7. **Pagination Defaults** — All list endpoints default to 10 records per page. Maximum is 100 per page to prevent accidental heavy queries.

8. **No Refresh Tokens** — For simplicity, only access tokens are used with a 7-day expiry. A production system would implement refresh token rotation.

9. **MongoDB Indexes** — Indexes are defined on frequently queried fields (`type`, `category`, `date`, `createdBy`, `isDeleted`) to ensure query performance as data grows.