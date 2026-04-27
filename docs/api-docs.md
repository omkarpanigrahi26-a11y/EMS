# API Documentation

## Authentication Endpoints (`/api/auth`)

| Method | Route | Description | Auth Required |
|---|---|---|---|
| `POST` | `/login` | Authenticate and return JWT token | No |
| `POST` | `/register` | Admin-only route to create a new faculty/coordinator | Yes (Admin) |
| `GET`  | `/me` | Fetch detailed profile of current logged-in user | Yes |
| `GET`  | `/users` | Get a list of all users | Yes (Admin) |

## Schedule Endpoints (`/api/schedules`)

| Method | Route | Description | Auth Required |
|---|---|---|---|
| `GET` | `/` | Retrieve all scheduled exams | Yes |
| `POST` | `/upload-csv` | Bulk import exams from CSV payload | Yes (Admin) |
| `DELETE` | `/:id` | Drop a specific exam record and its cascaded duties | Yes (Admin) |

## Student Endpoints (`/api/students`)

| Method | Route | Description | Auth Required |
|---|---|---|---|
| `GET` | `/stats` | Subject-wise registration counts and invigilator ratios | Yes |
| `POST` | `/upload-csv` | Bulk import students from CSV payload | Yes (Admin) |
| `GET` | `/search` | Public-ish search parameter `?query=roll_number` | No |

## Allocation Endpoints (`/api/allocation`)

| Method | Route | Description | Auth Required |
|---|---|---|---|
| `GET` | `/` | Full history of all assigned duties across all faculty | Yes (Admin) |
| `GET` | `/faculty/me` | Fetch duties specifically for the caller account | Yes |
| `POST` | `/run` | Trigger smart greedy algorithm | Yes (Admin) |
| `DELETE` | `/:id` | Remove a manual/system duty and fallback to fallback | Yes (Admin) |

## Seating Endpoints (`/api/seating`)

| Method | Route | Description | Auth Required |
|---|---|---|---|
| `GET` | `/:examId` | View room-wise generated configuration | Yes |
| `POST` | `/generate/:examId` | Generates configuration based on room capacity | Yes (Admin) |
| `GET` | `/:examId/export/pdf` | Stream download to JS-PDF report | Yes (Admin) |
| `GET` | `/:examId/export/excel` | Stream download to XLSX report | Yes (Admin) |

## Notification Endpoints (`/api/notifications`)

| Method | Route | Description | Auth Required |
|---|---|---|---|
| `POST` | `/send-reminders` | Sends blast template to all faculties assigned for next 24h | Yes (Admin) |
| `POST` | `/custom` | Sends freeform email string arrays `recipients[]` | Yes (Admin) |
| `GET` | `/preferences` | List faculty wishlists | Yes (Admin) |
| `POST` | `/preferences` | Submit a wishlist preference if exam > 48h | Yes |
