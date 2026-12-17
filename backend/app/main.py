
from datetime import date
from decimal import Decimal

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

from app.reports import (
    get_project_progress,
    get_below_50
)

from app.daily_progress import (
    get_pipelines_for_entry,
    add_daily_progress,
    get_recent_progress
)


app = FastAPI(
    title="GeoInfra SQL Reporting API",
    description=(
        "Pipeline Progress Monitoring and "
        "SQL Reporting System"
    ),
    version="1.0.0"
)


# =====================================================
# DAILY PROGRESS REQUEST MODEL
# =====================================================

class DailyProgressRequest(BaseModel):

    pipeline_id: str = Field(
        min_length=1,
        max_length=10
    )

    progress_date: date

    length_laid_m: Decimal = Field(
        gt=0,
        max_digits=10,
        decimal_places=2
    )

    recorded_by: str = Field(
        min_length=1,
        max_length=20
    )


# =====================================================
# CORS CONFIGURATION
# =====================================================

app.add_middleware(
    CORSMiddleware,

    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173"
    ],

    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"]
)


# =====================================================
# HOME / HEALTH CHECK
# =====================================================

@app.get("/")
def home():

    return {
        "message": "GeoInfra SQL Reporting API is running",
        "status": "success"
    }


# =====================================================
# REQUIRED PDF ENDPOINT 1
# PROJECT-WISE PROGRESS REPORT
# =====================================================

@app.get("/api/reports/project-progress")
def project_progress():

    try:
        return get_project_progress()

    except Exception:
        raise HTTPException(
            status_code=500,
            detail="Unable to generate project progress report."
        )


# =====================================================
# REQUIRED PDF ENDPOINT 2
# PROJECTS BELOW 50%
# =====================================================

@app.get("/api/reports/below-50")
def below_50():

    try:
        return get_below_50()

    except Exception:
        raise HTTPException(
            status_code=500,
            detail="Unable to generate below-50 report."
        )


# =====================================================
# DAILY PROGRESS - GET PIPELINES
# =====================================================

@app.get("/api/pipelines")
def get_pipelines():

    try:
        return get_pipelines_for_entry()

    except Exception:
        raise HTTPException(
            status_code=500,
            detail="Unable to fetch pipeline information."
        )


# =====================================================
# DAILY PROGRESS - ADD NEW RECORD
# =====================================================

@app.post("/api/progress")
def create_daily_progress(
    request: DailyProgressRequest
):

    try:

        if not request.recorded_by.strip():
            raise ValueError(
                "Employee ID cannot be empty."
            )

        result = add_daily_progress(
            pipeline_id=request.pipeline_id,
            progress_date=request.progress_date,
            length_laid_m=request.length_laid_m,
            recorded_by=request.recorded_by.strip()
        )

        return {
            "message": "Daily progress added successfully",
            "data": result
        }

    except ValueError as error:

        raise HTTPException(
            status_code=400,
            detail=str(error)
        )

    except Exception:

        raise HTTPException(
            status_code=500,
            detail="Unable to save daily progress."
        )


# =====================================================
# DAILY PROGRESS - RECENT ACTIVITY
# =====================================================

@app.get("/api/progress/recent")
def recent_progress():

    try:
        return get_recent_progress()

    except Exception:
        raise HTTPException(
            status_code=500,
            detail="Unable to fetch recent progress records."
        )
