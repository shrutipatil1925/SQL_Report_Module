
from app.database import fetch_all


def get_project_progress():
    """
    Q5: Project-wise pipeline progress report.

    Returns:
    - Project details
    - Number of pipelines
    - Planned length
    - Completed length
    - Pending length
    - Progress percentage
    """

    query = """
        WITH pipeline_totals AS (

            SELECT
                pl.pipeline_id,
                pl.project_id,
                pl.planned_length_m,

                COALESCE(
                    SUM(pp.length_laid_m), 0
                ) AS completed_length_m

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

            SUM(pt.planned_length_m)
                AS planned_length_m,

            SUM(pt.completed_length_m)
                AS completed_length_m,

            SUM(
                pt.planned_length_m -
                pt.completed_length_m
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

        ORDER BY progress_percentage ASC;
    """

    return fetch_all(query)


def get_below_50():
    """
    Q4: Return projects with progress below 50%.
    """

    query = """
        WITH pipeline_totals AS (

            SELECT
                pl.pipeline_id,
                pl.project_id,
                pl.planned_length_m,

                COALESCE(
                    SUM(pp.length_laid_m), 0
                ) AS completed_length_m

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

        ORDER BY progress_percentage ASC;
    """

    return fetch_all(query)
