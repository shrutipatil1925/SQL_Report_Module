
# ER Diagram – SQL Reporting Module

## 1. Database Overview

The SQL Reporting Module contains three main tables:

1. **Projects** – Stores information about water supply projects.
2. **Pipeline** – Stores pipeline details associated with each project.
3. **Pipeline_Progress** – Stores daily progress records for each pipeline.

## 2. Entity Relationship Diagram

```mermaid
erDiagram
    Projects ||--o{ Pipeline : "has"
    Pipeline ||--o{ Pipeline_Progress : "records"

    Projects {
        VARCHAR project_id PK
        VARCHAR project_name
        VARCHAR location
        DATE start_date
    }

    Pipeline {
        VARCHAR pipeline_id PK
        VARCHAR project_id FK
        VARCHAR pipeline_name
        INTEGER diameter_mm
        VARCHAR material
        DECIMAL planned_length_m
    }

    Pipeline_Progress {
        VARCHAR progress_id PK
        VARCHAR pipeline_id FK
        DATE progress_date
        DECIMAL length_laid_m
        VARCHAR recorded_by
    }
```

## 3. Table Descriptions

### Projects

| Column | Description |
|---|---|
| project_id | Primary key; unique project ID |
| project_name | Name of the project |
| location | Project location |
| start_date | Project start date |

### Pipeline

| Column | Description |
|---|---|
| pipeline_id | Primary key; unique pipeline ID |
| project_id | Foreign key referencing Projects |
| pipeline_name | Name of the pipeline |
| diameter_mm | Pipeline diameter in millimetres |
| material | Pipeline material (DI/HDPE) |
| planned_length_m | Planned pipeline length in metres |

### Pipeline_Progress

| Column | Description |
|---|---|
| progress_id | Primary key; unique progress record ID |
| pipeline_id | Foreign key referencing Pipeline |
| progress_date | Date when work was recorded |
| length_laid_m | Length of pipeline laid in metres |
| recorded_by | Engineer who recorded the progress |

## 4. Relationships

### One-to-Many Relationships

1. **Projects → Pipeline (1:N)**
   - One project can have multiple pipelines.
   - Each pipeline belongs to one project.
   - `project_id` is the foreign key in the Pipeline table.

2. **Pipeline → Pipeline_Progress (1:N)**
   - One pipeline can have multiple daily progress records.
   - Each progress record belongs to one pipeline.
   - `pipeline_id` is the foreign key in the Pipeline_Progress table.

## 5. Database Constraints

- `project_id` is the Primary Key in Projects.
- `pipeline_id` is the Primary Key in Pipeline.
- `progress_id` is the Primary Key in Pipeline_Progress.
- `Pipeline.project_id` references `Projects.project_id`.
- `Pipeline_Progress.pipeline_id` references `Pipeline.pipeline_id`.
- `planned_length_m` must be greater than 0.
- `length_laid_m` must be greater than 0.

## 6. Summary

The database uses a relational structure with three tables connected through Primary Key and Foreign Key relationships.

This structure helps track planned pipeline length, daily completed work, pending length, and overall project progress using SQL queries.
