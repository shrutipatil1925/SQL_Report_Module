
-- =====================================================
-- GeoInfra Systems
-- SQL Reporting Queries
-- Database: PostgreSQL
-- =====================================================


-- =====================================================
-- Q1: PROJECT-WISE COMPLETED LENGTH
-- Purpose:
-- Calculate the total length of pipeline laid for each
-- project by joining Projects, Pipeline and
-- Pipeline_Progress tables.
-- COALESCE ensures projects with no progress records
-- are included with 0 metres completed.
-- =====================================================

SELECT
    p.project_id,
    p.project_name,

    COALESCE(SUM(pp.length_laid_m), 0)
        AS completed_length_m

FROM Projects p

LEFT JOIN Pipeline pl
    ON p.project_id = pl.project_id

LEFT JOIN Pipeline_Progress pp
    ON pl.pipeline_id = pp.pipeline_id

GROUP BY
    p.project_id,
    p.project_name

ORDER BY
    p.project_id;


-- =====================================================
-- Q2: PIPELINE-WISE PENDING LENGTH
-- Purpose:
-- Calculate planned, completed and pending pipeline
-- length for every pipeline.
-- LEFT JOIN includes pipelines without progress records,
-- and COALESCE treats their completed length as 0.
-- =====================================================

SELECT
    pl.pipeline_id,
    pl.pipeline_name,
    pl.planned_length_m,

    COALESCE(SUM(pp.length_laid_m), 0)
        AS completed_length_m,

    pl.planned_length_m -
    COALESCE(SUM(pp.length_laid_m), 0)
        AS pending_length_m

FROM Pipeline pl

LEFT JOIN Pipeline_Progress pp
    ON pl.pipeline_id = pp.pipeline_id

GROUP BY
    pl.pipeline_id,
    pl.pipeline_name,
    pl.planned_length_m

ORDER BY
    pl.pipeline_id;


-- =====================================================
-- Q3: PROJECT-WISE PENDING LENGTH
-- Purpose:
-- Calculate planned, completed and pending pipeline
-- length for each project.
-- A CTE first calculates completed length for each
-- pipeline, then aggregates the results project-wise.
-- This avoids double-counting planned pipeline length
-- when a pipeline has multiple progress records.
-- =====================================================

WITH pipeline_totals AS (

    SELECT
        pl.pipeline_id,
        pl.project_id,
        pl.planned_length_m,

        COALESCE(SUM(pp.length_laid_m), 0)
            AS completed_length_m

    FROM Pipeline pl

    LEFT JOIN Pipeline_Progress pp
        ON pl.pipeline_id = pp.pipeline_id

    GROUP BY
        pl.pipeline_id,
        pl.project_id,
        pl.planned_length_m
)

SELECT
    p.project_id,
    p.project_name,

    SUM(pt.planned_length_m)
        AS planned_length_m,

    SUM(pt.completed_length_m)
        AS completed_length_m,

    SUM(
        pt.planned_length_m - pt.completed_length_m
    ) AS pending_length_m

FROM Projects p

JOIN pipeline_totals pt
    ON p.project_id = pt.project_id

GROUP BY
    p.project_id,
    p.project_name

ORDER BY
    p.project_id;


-- =====================================================
-- Q4: PROJECTS BELOW 50% PROGRESS
-- Purpose:
-- Identify projects having less than 50% progress.
-- CTEs calculate pipeline-wise completed length and
-- aggregate planned and completed length project-wise.
-- The WHERE condition filters projects below 50%,
-- and progress is rounded to one decimal place.
-- =====================================================

WITH pipeline_totals AS (

    SELECT
        pl.pipeline_id,
        pl.project_id,
        pl.planned_length_m,

        COALESCE(SUM(pp.length_laid_m), 0)
            AS completed_length_m

    FROM Pipeline pl

    LEFT JOIN Pipeline_Progress pp
        ON pl.pipeline_id = pp.pipeline_id

    GROUP BY
        pl.pipeline_id,
        pl.project_id,
        pl.planned_length_m
),

project_totals AS (

    SELECT
        p.project_id,
        p.project_name,

        SUM(pt.planned_length_m)
            AS planned_length_m,

        SUM(pt.completed_length_m)
            AS completed_length_m

    FROM Projects p

    JOIN pipeline_totals pt
        ON p.project_id = pt.project_id

    GROUP BY
        p.project_id,
        p.project_name
)

SELECT
    project_id,
    project_name,

    ROUND(
        completed_length_m * 100.0 /
        NULLIF(planned_length_m, 0),
        1
    ) AS progress_percentage

FROM project_totals

WHERE
    completed_length_m * 100.0 /
    NULLIF(planned_length_m, 0) < 50

ORDER BY
    progress_percentage ASC;


-- =====================================================
-- Q5: PROJECT-WISE PROGRESS REPORT
-- Purpose:
-- Generate a complete project-wise progress report
-- containing project name, location, number of pipelines,
-- planned length, completed length, pending length
-- and progress percentage.
-- A CTE calculates completed length for each pipeline
-- before aggregating the results project-wise to avoid
-- double-counting planned length.
-- Results are sorted by progress percentage in
-- ascending order (lowest progress first).
-- =====================================================

WITH pipeline_totals AS (

    SELECT
        pl.pipeline_id,
        pl.project_id,
        pl.planned_length_m,

        COALESCE(SUM(pp.length_laid_m), 0)
            AS completed_length_m

    FROM Pipeline pl

    LEFT JOIN Pipeline_Progress pp
        ON pl.pipeline_id = pp.pipeline_id

    GROUP BY
        pl.pipeline_id,
        pl.project_id,
        pl.planned_length_m
)

SELECT
    p.project_id,
    p.project_name,
    p.location,

    COUNT(pt.pipeline_id)
        AS total_pipelines,

    SUM(pt.planned_length_m)
        AS planned_length_m,

    SUM(pt.completed_length_m)
        AS completed_length_m,

    SUM(
        pt.planned_length_m - pt.completed_length_m
    ) AS pending_length_m,

    ROUND(
        SUM(pt.completed_length_m) * 100.0 /
        NULLIF(SUM(pt.planned_length_m), 0),
        1
    ) AS progress_percentage

FROM Projects p

JOIN pipeline_totals pt
    ON p.project_id = pt.project_id

GROUP BY
    p.project_id,
    p.project_name,
    p.location

ORDER BY
    progress_percentage ASC;
