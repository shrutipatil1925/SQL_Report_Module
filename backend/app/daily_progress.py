
import uuid
from datetime import date
from decimal import Decimal

from psycopg2.extras import RealDictCursor

from app.database import get_connection


def get_pipelines_for_entry():
    """
    Return all pipelines with planned, completed
    and pending lengths.

    Pipelines without progress records are included.
    """

    query = """
        SELECT
            p.pipeline_id,
            p.pipeline_name,
            p.project_id,
            p.planned_length_m,

            COALESCE(
                progress.completed_length_m, 0
            ) AS completed_length_m,

            GREATEST(
                p.planned_length_m -
                COALESCE(progress.completed_length_m, 0),
                0
            ) AS pending_length_m

        FROM Pipeline p

        LEFT JOIN (
            SELECT
                pipeline_id,
                SUM(length_laid_m) AS completed_length_m

            FROM Pipeline_Progress

            GROUP BY pipeline_id
        ) progress

            ON p.pipeline_id = progress.pipeline_id

        ORDER BY
            p.project_id,
            p.pipeline_id;
    """

    connection = get_connection()

    try:
        with connection.cursor(
            cursor_factory=RealDictCursor
        ) as cursor:

            cursor.execute(query)
            return cursor.fetchall()

    finally:
        connection.close()


def add_daily_progress(
    pipeline_id,
    progress_date,
    length_laid_m,
    recorded_by
):
    """
    Insert a new daily progress record.

    Validations:
    1. Pipeline must exist.
    2. Date cannot be in the future.
    3. Length must be greater than zero.
    4. Length cannot exceed pending work.
    """

    if progress_date > date.today():
        raise ValueError(
            "Progress date cannot be in the future."
        )

    length_laid_m = Decimal(str(length_laid_m))

    if length_laid_m <= 0:
        raise ValueError(
            "Length laid must be greater than zero."
        )

    connection = get_connection()

    try:
        with connection.cursor(
            cursor_factory=RealDictCursor
        ) as cursor:

            # Lock the pipeline row during validation
            # and insertion to avoid concurrent over-reporting.

            cursor.execute(
                """
                SELECT
                    pipeline_id,
                    planned_length_m

                FROM Pipeline

                WHERE pipeline_id = %s

                FOR UPDATE;
                """,
                (pipeline_id,)
            )

            pipeline = cursor.fetchone()

            if not pipeline:
                raise ValueError("Pipeline not found.")

            cursor.execute(
                """
                SELECT
                    COALESCE(
                        SUM(length_laid_m), 0
                    ) AS completed

                FROM Pipeline_Progress

                WHERE pipeline_id = %s;
                """,
                (pipeline_id,)
            )

            completed = cursor.fetchone()["completed"]

            pending = (
                pipeline["planned_length_m"] - completed
            )

            if pending <= 0:
                raise ValueError(
                    "This pipeline is already completed."
                )

            if length_laid_m > pending:
                raise ValueError(
                    f"Entered length exceeds pending "
                    f"length ({pending} m)."
                )

            progress_id = (
                "PR" + uuid.uuid4().hex[:8].upper()
            )

            cursor.execute(
                """
                INSERT INTO Pipeline_Progress
                (
                    progress_id,
                    pipeline_id,
                    progress_date,
                    length_laid_m,
                    recorded_by
                )

                VALUES (%s, %s, %s, %s, %s)

                RETURNING *;
                """,
                (
                    progress_id,
                    pipeline_id,
                    progress_date,
                    length_laid_m,
                    recorded_by
                )
            )

            new_record = cursor.fetchone()

            connection.commit()

            return new_record

    except Exception:
        connection.rollback()
        raise

    finally:
        connection.close()


def get_recent_progress():
    """
    Return the latest 20 daily progress records.
    """

    query = """
        SELECT
            pp.progress_id,
            pp.pipeline_id,
            p.pipeline_name,
            pp.progress_date,
            pp.length_laid_m,
            pp.recorded_by

        FROM Pipeline_Progress pp

        JOIN Pipeline p
            ON pp.pipeline_id = p.pipeline_id

        ORDER BY
            pp.progress_date DESC,
            pp.progress_id DESC

        LIMIT 20;
    """

    connection = get_connection()

    try:
        with connection.cursor(
            cursor_factory=RealDictCursor
        ) as cursor:

            cursor.execute(query)
            return cursor.fetchall()

    finally:
        connection.close()
