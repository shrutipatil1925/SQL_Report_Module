
-- =====================================================
-- GeoInfra Systems
-- SQL Reporting Module for Pipeline Progress
-- Database: PostgreSQL
-- =====================================================

BEGIN;

-- Remove existing tables when resetting the database.
DROP TABLE IF EXISTS Pipeline_Progress CASCADE;
DROP TABLE IF EXISTS Pipeline CASCADE;
DROP TABLE IF EXISTS Projects CASCADE;

-- =====================================================
-- 1. PROJECTS TABLE
-- =====================================================

CREATE TABLE Projects (
    project_id VARCHAR(10) PRIMARY KEY,
    project_name VARCHAR(150) NOT NULL,
    location VARCHAR(100) NOT NULL,
    start_date DATE NOT NULL
);

-- =====================================================
-- 2. PIPELINE TABLE
-- =====================================================

CREATE TABLE Pipeline (
    pipeline_id VARCHAR(10) PRIMARY KEY,

    project_id VARCHAR(10) NOT NULL,

    pipeline_name VARCHAR(150) NOT NULL,

    diameter_mm INTEGER NOT NULL
        CHECK (diameter_mm > 0),

    material VARCHAR(10) NOT NULL
        CHECK (material IN ('DI', 'HDPE')),

    planned_length_m NUMERIC(10,2) NOT NULL
        CHECK (planned_length_m > 0),

    CONSTRAINT fk_pipeline_project
        FOREIGN KEY (project_id)
        REFERENCES Projects(project_id)
        ON DELETE CASCADE
);

-- =====================================================
-- 3. PIPELINE_PROGRESS TABLE
-- =====================================================

CREATE TABLE Pipeline_Progress (
    progress_id VARCHAR(20) PRIMARY KEY,

    pipeline_id VARCHAR(10) NOT NULL,

    progress_date DATE NOT NULL,

    length_laid_m NUMERIC(10,2) NOT NULL
        CHECK (length_laid_m > 0),

    recorded_by VARCHAR(20) NOT NULL,

    CONSTRAINT fk_progress_pipeline
        FOREIGN KEY (pipeline_id)
        REFERENCES Pipeline(pipeline_id)
        ON DELETE CASCADE
);

-- =====================================================
-- 4. PROJECT SAMPLE DATA
-- =====================================================

INSERT INTO Projects
(project_id, project_name, location, start_date)
VALUES
('P01', 'North Zone Water Supply Scheme',
 'Pune', '2026-08-01'),

('P02', 'East Zone Distribution Network',
 'Pune', '2026-08-15'),

('P03', 'South Zone Trunk Main',
 'Pune', '2026-09-01'),

('P04', 'Rural Water Supply Scheme – Phase 1',
 'Nashik', '2026-09-15'),

('P05', 'West Zone Feeder Main',
 'Satara', '2026-10-01');

-- =====================================================
-- 5. PIPELINE SAMPLE DATA
-- =====================================================

INSERT INTO Pipeline
(pipeline_id, project_id, pipeline_name,
 diameter_mm, material, planned_length_m)
VALUES

('PL01', 'P01', 'Main Line A', 300, 'DI', 600),
('PL02', 'P01', 'Branch Line A1', 160, 'HDPE', 400),

('PL03', 'P02', 'Main Line B', 250, 'DI', 500),
('PL04', 'P02', 'Branch Line B1', 110, 'HDPE', 350),

('PL05', 'P03', 'Trunk Main C', 400, 'DI', 1200),
('PL06', 'P03', 'Branch Line C1', 160, 'HDPE', 300),

('PL07', 'P04', 'Rising Main D', 200, 'DI', 450),
('PL08', 'P04', 'Village Line D1', 110, 'HDPE', 250),

('PL09', 'P05', 'Feeder Main E', 315, 'HDPE', 800),
('PL10', 'P05', 'Branch Line E1', 110, 'HDPE', 200);

-- =====================================================
-- 6. PIPELINE PROGRESS SAMPLE DATA
-- =====================================================

INSERT INTO Pipeline_Progress
(progress_id, pipeline_id, progress_date,
 length_laid_m, recorded_by)
VALUES

('PR01', 'PL01', '2026-09-05', 250, 'E01'),
('PR02', 'PL01', '2026-09-20', 200, 'E01'),
('PR03', 'PL01', '2026-10-04', 150, 'E02'),

('PR04', 'PL02', '2026-10-12', 180, 'E02'),
('PR05', 'PL02', '2026-11-02', 100, 'E01'),

('PR06', 'PL03', '2026-09-18', 200, 'E03'),
('PR07', 'PL03', '2026-10-09', 150, 'E03'),

('PR08', 'PL04', '2026-10-28', 120, 'E04'),

('PR09', 'PL05', '2026-10-06', 300, 'E02'),
('PR10', 'PL05', '2026-11-10', 150, 'E05'),

('PR11', 'PL07', '2026-11-03', 90, 'E04'),

('PR12', 'PL09', '2026-10-15', 300, 'E05'),
('PR13', 'PL09', '2026-10-30', 250, 'E05'),
('PR14', 'PL09', '2026-11-12', 150, 'E03'),

('PR15', 'PL10', '2026-11-14', 100, 'E05');

-- PL06 and PL08 intentionally have no progress records.
-- They must appear with 0 completed metres in reports.

COMMIT;
