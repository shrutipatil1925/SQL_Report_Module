
# GeoInfra – SQL Reporting Module for Pipeline Progress

A pipeline progress reporting system developed for GeoInfra Systems as part of an internship scenario-based task.

## Project Overview

The application helps management monitor water supply pipeline projects by displaying:

- Total planned pipeline length.
- Completed pipeline length.
- Pending pipeline length.
- Project-wise progress percentage.
- Projects with less than 50% progress.
- A consolidated project progress report.

## Technologies Used

- **Database:** PostgreSQL
- **Backend:** Python, FastAPI
- **Frontend:** ReactJS, Vite
- **SQL:** Joins, Aggregations, CTEs, GROUP BY, LEFT JOIN
- **Version Control:** Git and GitHub

## Database Structure

The database contains three tables:

1. **Projects** – Stores project information.
2. **Pipeline** – Stores pipeline details and planned lengths.
3. **Pipeline_Progress** – Stores daily pipeline work records.

### Relationships

- One project can have multiple pipelines.
- One pipeline can have multiple progress records.

See `docs/ER_Diagram.md` for the Entity Relationship Diagram.

## SQL Reports

The project includes five SQL queries:

| Query | Description |
|---|---|
| Q1 | Project-wise completed length |
| Q2 | Pipeline-wise planned, completed and pending length |
| Q3 | Project-wise pending length |
| Q4 | Projects below 50% progress |
| Q5 | Project-wise progress report |

The queries handle pipelines with no progress records and avoid duplicate planned-length calculations when joining progress records.

## Backend API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| GET | `/` | API status |
| GET | `/api/reports/project-progress` | Complete project progress report |
| GET | `/api/reports/below-50` | Projects below 50% progress |

## Project Setup

### 1. Create the PostgreSQL Database

Create a database named:

`geoinfrasys_db`

### 2. Create Tables and Insert Sample Data

Run the SQL script:

```sql
\i 'database/schema.sql'
```

### 3. Configure Backend Environment

Create a `.env` file inside the `backend` folder:

```env
DB_HOST=localhost
DB_NAME=geoinfrasys_db
DB_USER=postgres
DB_PASSWORD=your_postgresql_password
DB_PORT=5432
```

Replace the password with your PostgreSQL password.

### 4. Start the Backend

Open a terminal:

```powershell
cd backend
python -m venv venv
.\venv\Scripts\activate
pip install -r requirements.txt
uvicorn app.main:app --reload
```

Backend URL:

`http://127.0.0.1:8000`

API documentation:

`http://127.0.0.1:8000/docs`

### 5. Start the Frontend

Open another terminal:

```powershell
cd frontend
npm install
npm run dev
```

Frontend URL:

`http://localhost:5173`

## Expected Results

The sample data should produce the following overall figures:

- Total Projects: 5
- Total Pipelines: 10
- Total Planned Length: 5,050 m
- Total Completed Length: 2,690 m
- Total Pending Length: 2,360 m
- Overall Progress: 53.3%

Projects below 50% progress:

- P04 – Rural Water Supply Scheme – Phase 1
- P03 – South Zone Trunk Main

## Deliverables

- `database/schema.sql`
- `database/queries.sql`
- `docs/ER_Diagram.md`
- SQL query output screenshots in `docs/`
- FastAPI backend source code
- ReactJS frontend source code
- Project README

---

**GeoInfra – Pipeline Progress Reporting System**
