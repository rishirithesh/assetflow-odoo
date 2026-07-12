from datetime import datetime, timedelta

import pytest
from sqlalchemy.ext.asyncio import AsyncSession, create_async_engine
from sqlalchemy.orm import sessionmaker

from app.db.base_class import Base
from app.models.models import (
    Asset,
    AssetCategory,
    AssetCondition,
    AssetStatus,
    Booking,
    BookingStatus,
    Department,
    EmployeeProfile,
    MaintenanceRequest,
    MaintenanceStatus,
    User,
    UserRole,
    AuditCycle,
    AuditCycleStatus,
    AuditResult,
    AuditVerificationStatus,
)
from app.schemas.schemas import UserCreate, AssetCreate, BookingCreate, MaintenanceCreate, AuditCycleCreate, AuditResultCreate
from app.services.auth_service import register_user, authenticate_user, set_user_role
from app.services.asset_service import create_asset, update_asset_status
from app.services.booking_service import create_booking
from app.services.maintenance_service import create_maintenance_request, approve_maintenance_request, resolve_maintenance_request
from app.services.audit_service import create_audit_cycle, verify_asset_in_cycle, close_audit_cycle


async def create_test_session() -> AsyncSession:
    engine = create_async_engine("sqlite+aiosqlite:///:memory:")
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)

    async_session = sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)
    return async_session()


@pytest.mark.asyncio
async def test_signup_creates_employee_profile_and_authenticates():
    db_session = await create_test_session()
    try:
        user = await register_user(
            db_session,
            UserCreate(email="person@example.com", password="secret123", name="Test User", phone="123"),
        )
        assert user.role == UserRole.EMPLOYEE
        assert user.employee_profile is not None

        token = await authenticate_user(db_session, "person@example.com", "secret123")
        assert token is not None
    finally:
        await db_session.close()


@pytest.mark.asyncio
async def test_admin_can_promote_user_role():
    db_session = await create_test_session()
    try:
        admin = await register_user(
            db_session,
            UserCreate(email="admin@example.com", password="secret123", name="Admin", phone="123"),
        )
        admin.role = UserRole.ADMIN
        await db_session.commit()

        employee = await register_user(
            db_session,
            UserCreate(email="employee@example.com", password="secret123", name="Employee", phone="123"),
        )
        updated = await set_user_role(db_session, employee.id, UserRole.ASSET_MANAGER)
        assert updated.role == UserRole.ASSET_MANAGER
    finally:
        await db_session.close()


@pytest.mark.asyncio
async def test_booking_conflict_is_rejected():
    db_session = await create_test_session()
    try:
        category = AssetCategory(name="Room", description="Test", warranty_period=12, depreciation_years=5, status="Active")
        db_session.add(category)
        await db_session.commit()
        await db_session.refresh(category)

        asset = Asset(
            asset_tag="ROOM-1",
            serial_number="SER-1",
            category_id=category.id,
            name="Boardroom",
            purchase_date=datetime.utcnow().date(),
            acquisition_cost=100.0,
            condition=AssetCondition.GOOD,
            is_shared_resource=True,
            current_status=AssetStatus.AVAILABLE,
        )
        db_session.add(asset)
        await db_session.commit()
        await db_session.refresh(asset)

        employee_profile = EmployeeProfile(user_id=1, name="Booker", status="Active")
        db_session.add(employee_profile)
        await db_session.commit()
        await db_session.refresh(employee_profile)

        first_booking = Booking(
            asset_id=asset.id,
            booked_by_id=employee_profile.id,
            start_time=datetime.utcnow(),
            end_time=datetime.utcnow() + timedelta(hours=1),
            status=BookingStatus.UPCOMING,
            title="First",
        )
        db_session.add(first_booking)
        await db_session.commit()

        with pytest.raises(ValueError):
            await create_booking(
                db_session,
                BookingCreate(
                    asset_id=asset.id,
                    start_time=datetime.utcnow() + timedelta(minutes=30),
                    end_time=datetime.utcnow() + timedelta(hours=2),
                    title="Second",
                ),
                employee_profile.id,
            )
    finally:
        await db_session.close()


@pytest.mark.asyncio
async def test_maintenance_flow_and_audit_lost_status():
    db_session = await create_test_session()
    try:
        category = AssetCategory(name="Laptop", description="Test", warranty_period=12, depreciation_years=5, status="Active")
        db_session.add(category)
        await db_session.commit()
        await db_session.refresh(category)

        asset = Asset(
            asset_tag="LAP-1",
            serial_number="SER-LAP-1",
            category_id=category.id,
            name="Laptop",
            purchase_date=datetime.utcnow().date(),
            acquisition_cost=1000.0,
            condition=AssetCondition.GOOD,
            current_status=AssetStatus.AVAILABLE,
        )
        db_session.add(asset)
        await db_session.commit()
        await db_session.refresh(asset)

        user = User(email="owner@example.com", hashed_password="x", role=UserRole.EMPLOYEE, is_active=True)
        db_session.add(user)
        await db_session.commit()
        await db_session.refresh(user)

        req = await create_maintenance_request(db_session, MaintenanceCreate(asset_id=asset.id, description="Screen issue"), user.id)
        assert req.status == MaintenanceStatus.PENDING

        approved = await approve_maintenance_request(db_session, req.id, user.id)
        assert approved.status == MaintenanceStatus.APPROVED

        resolved = await resolve_maintenance_request(db_session, req.id, user.id)
        assert resolved.status == MaintenanceStatus.RESOLVED
        assert resolved.asset.current_status == AssetStatus.AVAILABLE

        cycle = await create_audit_cycle(db_session, AuditCycleCreate(name="Q1", start_date=datetime.utcnow(), end_date=datetime.utcnow() + timedelta(days=7)), user.id)
        cycle.status = AuditCycleStatus.IN_PROGRESS
        db_session.add(cycle)
        await db_session.commit()
        await db_session.refresh(cycle)
        audit_result = await verify_asset_in_cycle(db_session, cycle.id, AuditResultCreate(asset_id=asset.id, status=AuditVerificationStatus.MISSING, notes="Not found"), user.id)
        assert audit_result.status == AuditVerificationStatus.MISSING

        closed_cycle = await close_audit_cycle(db_session, cycle.id, user.id)
        assert closed_cycle.status == AuditCycleStatus.COMPLETED
        assert asset.current_status == AssetStatus.LOST
    finally:
        await db_session.close()
