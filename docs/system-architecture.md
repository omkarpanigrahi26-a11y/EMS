# EMS System Architecture

## Overview
The Exam Management System (EMS) for MIT ADT University follows a standard monolithic client-server architecture, segmented into three main tiers:
1. **Frontend (Client)**: React.js SPA driven by Vite, styled with Tailwind CSS.
2. **Backend (Server)**: Node.js/Express.js RESTful API, adhering to MVC patterns.
3. **Database**: Supabase (PostgreSQL) handling relational storage, authentication extensions, and procedural logic (triggers/views).

## Component Diagram
```mermaid
graph TD
    Client[React Frontend] -->|REST API over HTTP| API[Express API Gateway]
    API -->|JWT| AuthLayer[Middleware Auth/Roles]
    AuthLayer --> Controllers[Controllers]
    Controllers --> Services[Business Logic Services]
    Services --> Supabase[(Supabase PostgreSQL)]
    Services --> Mailtrap[Nodemailer / Mailtrap]
    
    subgraph Services Layer
        Allocation[Smart Allocation]
        Seating[Dynamic Seating]
        CSV[Bulk Import]
    end
```

## Directory Structure
- `/client`: All Vite/React code. Follows context/hooks/components/pages structure.
- `/server`: All Node.js code. Separated into routes, controllers, services, and middlewares.
- `/database`: Raw `.sql` dumps for schema definitions, functions, and seed data.
- `/docs`: Markdown technical documentation and integration formats.

## Key Design Patterns & Algorithms

### 1. Smart Allocation Engine (`allocationService.js`)
A greedy algorithm with constraints modeling real-world academic rules.
**Constraints modeled:**
- **Max Hours**: Limits assigned duties fairly across faculty.
- **Priority Loading**: Assistant Professors get prioritized over senior staff.
- **Conflict Prevention**: 
    1. Prevents faculty from invigilating an exam if they teach that specific subject.
    2. Prevents double-booking overlapping exam timestamps.
    3. Prevents back-to-back duties (e.g. morning then afternoon same day) to reduce fatigue.
- **Preferences**: Faculty can submit requests via their dashboard, which the algorithm boosts in priority via weighted sorting.

### 2. Duty Distribution Rule
Uses a simple ratio rule (`req.student_count` / `35`) rounded up to determine how many invigilators are required.

### 3. CSV Ingestion
Stream-based `multer/csv-parser` limits memory overhead when uploading full college department lists. 

### 4. Role Based Access Control
`req.user.role` is decoded from `JWT`. The `requireRole` middleware factory prevents generic `faculty` accounts from calling `admin` setup endpoints.

## Future Recommendations
- Move email notifications to a background worker queue (e.g., BullMQ) rather than blocking the HTTP request thread during auto-allocation runs.
- Transition Supabase direct driver to Prisma ORM for type safety if the project scales beyond 15 tables.
