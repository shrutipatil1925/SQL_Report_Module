
from app.database import fetch_all

# Q5: Project-wise progress report
def get_project_progress():
    query = """
        WITH pipeline_totals AS (
            SELECT
                pl.pipeline_id,
                pl.project_id,
                pl.planned_length_m,
                COALESCE(SUM(pp.length_laid_m), 0) AS completed_length_m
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
            COUNT(pt.pipeline_id) AS total_pipelines,
            SUM(pt.planned_length_m) AS planned_length_m,
            SUM(pt.completed_length_m) AS completed_length_m,
            SUM(pt.planned_length_m - pt.completed_length_m)
                AS pending_length_m,
            ROUND(
                SUM(pt.completed_length_m) * 100.0
                / SUM(pt.planned_length_m),
                1
            ) AS progress_percentage
        FROM Projects p
        JOIN pipeline_totals pt
            ON p.project_id = pt.project_id
        GROUP BY p.project_id, p.project_name, p.location
        ORDER BY progress_percentage ASC;
    """
    return fetch_all(query)

# Q4: Projects with less than 50% progress
def get_below_50():
    query = """
        WITH project_totals AS (
            SELECT
                p.project_id,
                p.project_name,
                SUM(pl.planned_length_m) AS planned_length_m,
                SUM(COALESCE(progress.completed_length_m, 0))
                    AS completed_length_m
            FROM Projects p
            JOIN Pipeline pl
                ON p.project_id = pl.project_id
            LEFT JOIN (
                SELECT
                    pipeline_id,
                    SUM(length_laid_m) AS completed_length_m
                FROM Pipeline_Progress
                GROUP BY pipeline_id
            ) progress
                ON pl.pipeline_id = progress.pipeline_id
            GROUP BY p.project_id, p.project_name
        )
        SELECT
            project_id,
            project_name,
            ROUND(
                completed_length_m * 100.0 / planned_length_m,
                1
            ) AS progress_percentage
        FROM project_totals
        WHERE completed_length_m * 100.0 / planned_length_m < 50
        ORDER BY progress_percentage ASC;
    """
    return fetch_all(query)
