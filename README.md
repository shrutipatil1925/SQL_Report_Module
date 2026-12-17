# SQL Reporting Module for Pipeline Progress

## 1. Project Overview

The **SQL Reporting Module for Pipeline Progress** is a database-driven reporting system developed as part of the GeoInfra Systems internship assignment.

GeoInfra Systems manages water supply projects containing multiple pipelines. Site engineers record the length of pipeline laid on different dates.

This project helps management monitor project progress by calculating planned length, completed length, pending length, and overall progress percentage.

The system uses PostgreSQL for database management, SQL for reporting, FastAPI for backend APIs, and ReactJS for the frontend dashboard.

## 2. Project Objectives

- Design a relational database using PostgreSQL.
- Create Projects, Pipeline, and Pipeline_Progress tables.
- Insert sample project, pipeline, and progress data.
- Write SQL queries to calculate completed and pending pipeline lengths.
- Identify projects with less than 50% progress.
- Generate a project-wise progress report.
- Develop REST API endpoints using FastAPI.
- Display project reports through a ReactJS dashboard.

## 3. Technology Stack

| Technology | Purpose |
|---|---|
| PostgreSQL | Database management |
| SQL | Data retrieval and reporting |
| Python | Backend programming |
| FastAPI | REST API development |
| ReactJS | Frontend development |
| JavaScript | Frontend functionality |
| CSS | Dashboard styling |
| pgAdmin | PostgreSQL database management |
| Git and GitHub | Version control and project hosting |

## 4. System Architecture

The application follows a simple three-layer architecture.

1. **Database Layer:** PostgreSQL stores project details, pipeline information, and daily progress records.
2. **Backend Layer:** FastAPI connects to PostgreSQL, executes SQL reporting queries, and returns results through REST APIs.
3. **Frontend Layer:** ReactJS fetches API data and displays project progress in a dashboard.

### Application Flow

```text
       ReactJS Frontend
              |
              | API Request
              v
        FastAPI Backend
              |
              | SQL Queries
              v
        PostgreSQL Database
              |
              | Query Results
              v
        FastAPI Backend
              |
              | JSON Response
              v
       ReactJS Dashboard
```

## 5. Database Design

The project uses three relational tables.

### 5.1 Projects

Stores the basic information about each water supply project.

| Column | Description |
|---|---|
| project_id | Unique project ID (Primary Key) |
| project_name | Name of the project |
| location | Project location |
| start_date | Project starting date |

### 5.2 Pipeline

Stores pipeline details associated with each project.

| Column | Description |
|---|---|
| pipeline_id | Unique pipeline ID (Primary Key) |
| project_id | References Projects table (Foreign Key) |
| pipeline_name | Name of the pipeline |
| diameter_mm | Pipeline diameter in mm |
| material | Pipeline material |
| planned_length_m | Total planned pipeline length in metres |

### 5.3 Pipeline_Progress

Stores daily pipeline installation progress.

| Column | Description |
|---|---|
| progress_id | Unique progress record ID (Primary Key) |
| pipeline_id | References Pipeline table (Foreign Key) |
| progress_date | Date of progress |
| length_laid_m | Length laid in metres |
| recorded_by | Engineer who recorded the progress |

### Table Relationships

- One project can have multiple pipelines (One-to-Many).
- One pipeline can have multiple progress records (One-to-Many).

**Database Constraints:**
- Primary keys uniquely identify records.
- Foreign keys maintain relationships between tables.
- Planned pipeline length must be greater than zero.
- Length laid must be greater than zero.

Refer to `ER_Diagram.md` for the complete Entity Relationship Diagram.

## 6. Sample Dataset

The database contains:

| Table | Number of Records |
|---|---:|
| Projects | 5 |
| Pipeline | 10 |
| Pipeline_Progress | 15 |

The sample data represents water supply projects in Pune, Nashik, and Satara.

Two pipelines, PL06 and PL08, have no progress records. They are included in the reports with zero completed length.

## 7. SQL Reporting Queries

The project contains five SQL queries in `queries.sql`.

### Q1. Project-wise Completed Length

Calculates the total pipeline length completed for each project using `SUM()` and `GROUP BY`.

### Q2. Pipeline-wise Pending Length

Displays planned, completed, and pending lengths for every pipeline.

Uses `LEFT JOIN` and `COALESCE()` to include pipelines that do not have progress records.

**Formula:**

```text
Pending Length = Planned Length - Completed Length
```

### Q3. Project-wise Pending Length

Calculates the total planned, completed, and pending pipeline length for each project.

Uses a Common Table Expression (CTE) to calculate completed length at the pipeline level before aggregating project totals.

### Q4. Projects Below 50% Progress

Identifies projects whose progress percentage is less than 50%.

**Formula:**

```text
Progress Percentage = (Completed Length / Planned Length) * 100
```

The result is rounded to one decimal place.

### Q5. Project-wise Progress Report

Generates the final project-wise report containing:

- Project name
- Location
- Number of pipelines
- Planned length
- Completed length
- Pending length
- Progress percentage

The report is sorted by progress percentage in ascending order, showing projects with the lowest progress first.

**Important SQL Concept:**

A pipeline may have multiple progress records. Therefore, planned length should not be summed directly after joining the progress table, as this can duplicate planned values.

To avoid incorrect calculations, completed length is first aggregated for each pipeline using a CTE, and then project-wise totals are calculated.

## 8. Expected Project Progress Report

The following results are expected from the sample dataset.

| Project | Pipelines | Planned (m) | Completed (m) | Pending (m) | Progress |
|---|---:|---:|---:|---:|---:|
| P04 - Rural Water Supply Scheme - Phase 1 | 2 | 700 | 90 | 610 | 12.9% |
| P03 - South Zone Trunk Main | 2 | 1,500 | 450 | 1,050 | 30.0% |
| P02 - East Zone Distribution Network | 2 | 850 | 470 | 380 | 55.3% |
| P05 - West Zone Feeder Main | 2 | 1,000 | 800 | 200 | 80.0% |
| P01 - North Zone Water Supply Scheme | 2 | 1,000 | 880 | 120 | 88.0% |
| **Total** | **10** | **5,050** | **2,690** | **2,360** | **53.3%** |

### Projects Below 50% Progress

The following projects are identified as having less than 50% progress:

| Project | Progress |
|---|---:|
| P04 - Rural Water Supply Scheme - Phase 1 | 12.9% |
| P03 - South Zone Trunk Main | 30.0% |

### Pipelines Without Progress

| Pipeline ID | Planned (m) | Completed (m) | Pending (m) |
|---|---:|---:|---:|
| PL06 | 300 | 0 | 300 |
| PL08 | 250 | 0 | 250 |

## 9. Backend API

The backend is developed using Python and FastAPI.

The following API endpoints are required by the assignment:

### 9.1 Project Progress Report

**Endpoint:**

```http
GET /api/reports/project-progress
```

Executes the Q5 reporting query and returns project-wise progress information in JSON format.

### 9.2 Projects Below 50%

**Endpoint:**

```http
GET /api/reports/below-50
```

Executes the Q4 query and returns projects with less than 50% progress.

## 10. Frontend Dashboard

The frontend is developed using ReactJS.

The dashboard presents project progress information in an organized and easy-to-understand format.

### Dashboard Features

- Project-wise progress report table.
- Planned, completed, and pending pipeline length.
- Progress percentage for each project.
- Highlighting of projects below 50% progress.
- Total project summary.
- Progress visualization using progress bars or charts, if implemented.

## 11. Project Folder Structure

The following is a suggested structure. Keep the actual folder and file names consistent with your project.

```text
SQL_Report_Module/
│
├── backend/
│   ├── main.py
│   ├── database.py
│   └── requirements.txt
│
├── frontend/
│   ├── src/
│   ├── public/
│   ├── package.json
│   └── ...
│
├── database/
│   ├── schema.sql
│   └── queries.sql
│
├── screenshots/
│   ├── Q1_Project_Completed_Length.png
│   ├── Q2_Pipeline_Pending_Length.png
│   ├── Q3_Project_Pending_Length.png
│   ├── Q4_Below_50_Percent.png
│   ├── Q5_Project_Progress_Report.png
│   └── Dashboard.png
│
├── ER_Diagram.md
└── README.md
```

## 12. Installation and Setup

Follow these steps to run the project locally.

### Step 1. Clone the Repository

```bash
git clone https://github.com/shrutipatil1925/SQL_Report_Module.git

```

Navigate to the project folder:

```bash
cd SQL_Report_Module
```

### Step 2. Setup PostgreSQL Database

1. Install PostgreSQL.
2. Open pgAdmin.
3. Create a database for the project.
4. Open the SQL Query Tool.
5. Execute `schema.sql` to create tables and insert sample data.
6. Execute `queries.sql` to run the five reporting queries.

### Step 3. Setup Backend

Navigate to the backend directory:

```bash
cd backend
```

Create a virtual environment:

```bash
python -m venv venv
```

Activate the virtual environment on Windows:

```bash
venv\Scripts\activate
```

Install the required dependencies:

```bash
pip install -r requirements.txt
```

Configure the PostgreSQL database connection using the settings required by the backend code.

Start the FastAPI server:

```bash
uvicorn main:app --reload
```

This command assumes the FastAPI application instance is named `app` inside `main.py`. Adjust it if your actual entry point is different.

Open the API documentation:

```text
http://127.0.0.1:8000/docs
```

### Step 4. Setup Frontend

Open another terminal and navigate to the frontend directory:

```bash
cd frontend
```

Install dependencies:

```bash
npm install
```

Start the React development server:

```bash
npm run dev
```

Open the local frontend URL shown in the terminal.

**Note:** The commands above assume a Vite-based React application. Use the start command defined in your actual `package.json` if it differs.

## 13. Screenshots and Documentation

The `screenshots` folder contains the output screenshots of the SQL queries and the web dashboard.

| Screenshot | Description |
|---|---|
| Q1 | Project-wise completed length |
| Q2 | Pipeline-wise planned, completed, and pending length |
| Q3 | Project-wise pending length |
| Q4 | Projects below 50% progress |
| Q5 | Final project-wise progress report |
| Dashboard | Web application showing project progress |

The ER diagram is available in `ER_Diagram.md`.

## 14. Important Notes

- The database is designed using PostgreSQL.
- All pipeline lengths are measured in metres.
- Pipelines without progress records are included in the reports.
- `LEFT JOIN` and `COALESCE()` are used to handle missing progress records.
- CTEs are used to avoid duplicate planned-length calculations.
- Database credentials should be stored securely and should not be committed to GitHub.
- The sample dataset is provided for testing and demonstration.

## 15. Conclusion

The SQL Reporting Module provides a structured way to monitor water supply pipeline progress.

It combines PostgreSQL database design, SQL reporting queries, FastAPI backend services, and a ReactJS dashboard to present project progress information.

The system helps identify projects that are falling behind and provides clear information about planned, completed, and pending pipeline work.

## 16. Author Details

**Developed by:** Shruti Patil

**GitHub:** [shrutipatil1925](https://github.com/shrutipatil1925)

**Education:** B.E. – Computer Science and Data Science (Pursuing)

**College:** PVPIT College of Engineering, Pune

**Project:** SQL Reporting Module for Pipeline Progress

**Organization:** GeoInfra Systems
