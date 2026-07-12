from pathlib import Path

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from sqlalchemy import func
from sqlalchemy.future import select

from app.core.config import settings
from app.db.session import engine, AsyncSessionLocal
from app.db.base_class import Base
from app.models.models import User, EmployeeProfile, UserRole, AssetCategory, Location
from app.auth.security import get_password_hash

# Import API routers
from app.api.auth import router as auth_router
from app.api.organization import router as org_router
from app.api.assets import router as assets_router
from app.api.allocations import router as allocations_router
from app.api.bookings import router as bookings_router
from app.api.maintenance import router as maint_router
from app.api.audits import router as audits_router
from app.api.notifications import router as notifications_router
from app.api.reports import router as reports_router
from app.api.dashboard import router as dashboard_router

BASE_DIR = Path(__file__).resolve().parent.parent.parent
PUBLIC_DIR = BASE_DIR / "public"

app = FastAPI(
    title=settings.PROJECT_NAME,
    openapi_url=f"{settings.API_V1_STR}/openapi.json"
)

# CORS configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # For production, replace with specific frontend domains
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include Routers
app.include_router(auth_router, prefix=settings.API_V1_STR)
app.include_router(org_router, prefix=settings.API_V1_STR)
app.include_router(assets_router, prefix=settings.API_V1_STR)
app.include_router(allocations_router, prefix=settings.API_V1_STR)
app.include_router(bookings_router, prefix=settings.API_V1_STR)
app.include_router(maint_router, prefix=settings.API_V1_STR)
app.include_router(audits_router, prefix=settings.API_V1_STR)
app.include_router(notifications_router, prefix=settings.API_V1_STR)
app.include_router(reports_router, prefix=settings.API_V1_STR)
app.include_router(dashboard_router, prefix=settings.API_V1_STR)

app.mount("/static", StaticFiles(directory=str(PUBLIC_DIR)), name="static")

@app.get("/{page_name}.html")
def serve_html(page_name: str):
    file_path = PUBLIC_DIR / f"{page_name}.html"
    if file_path.exists() and file_path.is_file():
        return FileResponse(file_path)
    raise HTTPException(status_code=404, detail="Page not found")

@app.get("/")
def read_root():
    landing_page = PUBLIC_DIR / "landing_page.html"
    if landing_page.exists():
        return FileResponse(landing_page)
    return {"status": "AssetFlow ERP Backend running successfully"}

@app.api_route("/{path:path}", methods=["GET", "HEAD"])
def serve_nested_html(path: str):
    file_path = PUBLIC_DIR / path
    if file_path.exists() and file_path.is_file():
        return FileResponse(file_path)
    raise HTTPException(status_code=404, detail="Page not found")

@app.on_event("startup")
async def on_startup():
    # Automatically create tables for SQLite/Supabase if not present
    async with engine.begin() as conn:
        # Create all tables defined in models
        await conn.run_sync(Base.metadata.create_all)

    # Seed initial data (Admin user, Default Categories, Default Locations)
    async with AsyncSessionLocal() as db:
        demo_users = [
            ("admin@assetflow.com", "adminpassword123", UserRole.ADMIN, "System Administrator"),
            ("assetmanager@assetflow.com", "assetmanager123", UserRole.ASSET_MANAGER, "Asset Manager Demo"),
            ("depthead@assetflow.com", "depthead123", UserRole.DEPARTMENT_HEAD, "Department Head Demo"),
            ("employee@assetflow.com", "employee123", UserRole.EMPLOYEE, "Employee Demo"),
        ]

        for email, password, role, name in demo_users:
            result = await db.execute(select(User).where(User.email == email))
            user = result.scalars().first()
            if not user:
                user = User(
                    email=email,
                    hashed_password=get_password_hash(password),
                    role=role,
                    is_active=True,
                )
                db.add(user)
                await db.flush()

                profile = EmployeeProfile(
                    user_id=user.id,
                    name=name,
                    phone="123-456-7890",
                    status="Active",
                )
                db.add(profile)

        if not await db.scalar(select(func.count()).select_from(AssetCategory)):
            categories = [
                AssetCategory(name="Laptops", description="Office laptops and portable workstations", warranty_period=36, depreciation_years=3),
                AssetCategory(name="Monitors", description="External desktop monitors", warranty_period=24, depreciation_years=5),
                AssetCategory(name="Conference Rooms", description="Bookable meeting rooms", warranty_period=0, depreciation_years=10),
                AssetCategory(name="Company Vehicles", description="Fleet vehicles for corporate use", warranty_period=60, depreciation_years=7)
            ]
            db.add_all(categories)

        if not await db.scalar(select(func.count()).select_from(Location)):
            locations = [
                Location(name="HQ Server Room", building="Building A", floor="Ground", room="SR-101"),
                Location(name="Main Boardroom", building="Building A", floor="2nd", room="BR-202"),
                Location(name="Engineering Wing", building="Building B", floor="1st", room="ENG-11")
            ]
            db.add_all(locations)

        await db.commit()

