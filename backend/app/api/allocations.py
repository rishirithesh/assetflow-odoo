from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy import and_, or_
from sqlalchemy.orm import selectinload
from typing import List, Optional
import datetime

from app.db.session import get_db
from app.models.models import Asset, EmployeeProfile, Allocation, Transfer, User, UserRole, AssetStatus, AllocationStatus, TransferStatus
from app.schemas.schemas import AllocationCreate, AllocationResponse, TransferCreate, TransferResponse
from app.auth.deps import get_current_active_user, require_roles
from app.utils.logging import log_activity, create_notification

router = APIRouter(tags=["Asset Allocation & Transfers"])

# ==================== ALLOCATIONS ====================

@router.get("/allocations", response_model=List[AllocationResponse])
async def list_allocations(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    query = select(Allocation).options(
        selectinload(Allocation.asset).selectinload(Asset.category),
        selectinload(Allocation.asset).selectinload(Asset.location_rel),
        selectinload(Allocation.employee)
    )

    # Employees can only see their own allocations. Others can see all.
    if current_user.role == UserRole.EMPLOYEE:
        # Get employee profile id
        prof_res = await db.execute(select(EmployeeProfile).where(EmployeeProfile.user_id == current_user.id))
        profile = prof_res.scalars().first()
        if not profile:
            return []
        query = query.where(Allocation.employee_id == profile.id)

    result = await db.execute(query.order_by(Allocation.allocated_at.desc()))
    return result.scalars().all()

@router.post("/allocations", response_model=AllocationResponse, dependencies=[require_roles([UserRole.ADMIN, UserRole.ASSET_MANAGER])])
async def allocate_asset(
    alloc_in: AllocationCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    # Fetch asset
    asset_res = await db.execute(select(Asset).where(Asset.id == alloc_in.asset_id))
    asset = asset_res.scalars().first()
    if not asset:
        raise HTTPException(status_code=404, detail="Asset not found")

    # Conflict rule: already allocated assets cannot be allocated again
    if asset.current_status != AssetStatus.AVAILABLE:
        raise HTTPException(
            status_code=400, 
            detail=f"Asset cannot be allocated. Current status is {asset.current_status.value}"
        )

    # Fetch employee
    emp_res = await db.execute(
        select(EmployeeProfile)
        .where(EmployeeProfile.id == alloc_in.employee_id)
        .options(selectinload(EmployeeProfile.user))
    )
    employee = emp_res.scalars().first()
    if not employee:
        raise HTTPException(status_code=404, detail="Employee not found")

    # Update asset status
    asset.current_status = AssetStatus.ALLOCATED
    db.add(asset)

    # Create allocation
    allocation = Allocation(
        asset_id=alloc_in.asset_id,
        employee_id=alloc_in.employee_id,
        allocated_by_id=current_user.id,
        allocated_at=datetime.datetime.utcnow(),
        return_due_date=alloc_in.return_due_date,
        status=AllocationStatus.ACTIVE
    )
    db.add(allocation)
    await db.commit()
    await db.refresh(allocation)

    # Log action & notify employee
    await log_activity(db, current_user.id, "Allocate Asset", "allocations", allocation.id, f"Allocated asset {asset.name} to {employee.name}")
    await create_notification(
        db, 
        employee.user_id, 
        f"Asset '{asset.name}' has been assigned to you. Due date: {alloc_in.return_due_date or 'No return date'}",
        "Asset Assigned"
    )

    # Reload with relationships
    res = await db.execute(
        select(Allocation)
        .where(Allocation.id == allocation.id)
        .options(
            selectinload(Allocation.asset).selectinload(Asset.category),
            selectinload(Allocation.asset).selectinload(Asset.location_rel),
            selectinload(Allocation.employee)
        )
    )
    return res.scalars().first()

@router.post("/allocations/{id}/return", response_model=AllocationResponse, dependencies=[require_roles([UserRole.ADMIN, UserRole.ASSET_MANAGER])])
async def return_asset(
    id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    # Find active allocation
    res = await db.execute(
        select(Allocation)
        .where((Allocation.id == id) & (Allocation.status == AllocationStatus.ACTIVE))
        .options(selectinload(Allocation.asset), selectinload(Allocation.employee))
    )
    allocation = res.scalars().first()
    if not allocation:
        raise HTTPException(status_code=404, detail="Active allocation not found")

    # Update allocation
    allocation.returned_at = datetime.datetime.utcnow()
    allocation.status = AllocationStatus.RETURNED
    db.add(allocation)

    # Update asset
    asset = allocation.asset
    asset.current_status = AssetStatus.AVAILABLE
    db.add(asset)

    await db.commit()
    await db.refresh(allocation)

    # Log action & notify
    await log_activity(db, current_user.id, "Return Asset", "allocations", allocation.id, f"Asset {asset.name} returned from {allocation.employee.name}")
    await create_notification(
        db,
        allocation.employee.user_id,
        f"Asset '{asset.name}' has been marked as returned.",
        "Asset Returned"
    )

    # Reload full
    res = await db.execute(
        select(Allocation)
        .where(Allocation.id == allocation.id)
        .options(
            selectinload(Allocation.asset).selectinload(Asset.category),
            selectinload(Allocation.asset).selectinload(Asset.location_rel),
            selectinload(Allocation.employee)
        )
    )
    return res.scalars().first()

# ==================== TRANSFERS ====================

@router.get("/transfers", response_model=List[TransferResponse])
async def list_transfers(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    query = select(Transfer).options(
        selectinload(Transfer.asset).selectinload(Asset.category),
        selectinload(Transfer.asset).selectinload(Asset.location_rel),
        selectinload(Transfer.from_employee),
        selectinload(Transfer.to_employee)
    )

    # Employees see requests they initiated or are targeting them
    if current_user.role == UserRole.EMPLOYEE:
        prof_res = await db.execute(select(EmployeeProfile).where(EmployeeProfile.user_id == current_user.id))
        profile = prof_res.scalars().first()
        if not profile:
            return []
        query = query.where(
            or_(
                Transfer.from_employee_id == profile.id,
                Transfer.to_employee_id == profile.id
            )
        )
    
    result = await db.execute(query.order_by(Transfer.request_date.desc()))
    return result.scalars().all()

@router.post("/transfers", response_model=TransferResponse)
async def request_transfer(
    transfer_in: TransferCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    # Ensure current user has a profile
    curr_prof_res = await db.execute(select(EmployeeProfile).where(EmployeeProfile.user_id == current_user.id))
    from_profile = curr_prof_res.scalars().first()
    if not from_profile:
        raise HTTPException(status_code=400, detail="User profile not initialized")

    # Check asset is allocated to current user
    alloc_res = await db.execute(
        select(Allocation)
        .where(
            (Allocation.asset_id == transfer_in.asset_id) &
            (Allocation.employee_id == from_profile.id) &
            (Allocation.status == AllocationStatus.ACTIVE)
        )
    )
    active_alloc = alloc_res.scalars().first()
    if not active_alloc:
        raise HTTPException(status_code=400, detail="This asset is not actively allocated to you.")

    # Target employee exists
    to_prof_res = await db.execute(select(EmployeeProfile).where(EmployeeProfile.id == transfer_in.to_employee_id))
    to_profile = to_prof_res.scalars().first()
    if not to_profile:
        raise HTTPException(status_code=404, detail="Target employee profile not found")

    transfer = Transfer(
        asset_id=transfer_in.asset_id,
        from_employee_id=from_profile.id,
        to_employee_id=transfer_in.to_employee_id,
        requested_by_id=current_user.id,
        status=TransferStatus.PENDING
    )
    db.add(transfer)
    await db.commit()
    await db.refresh(transfer)

    # Log action
    await log_activity(db, current_user.id, "Request Transfer", "transfers", transfer.id, f"Requested transfer of asset {transfer_in.asset_id} to {to_profile.name}")

    # Reload
    res = await db.execute(
        select(Transfer)
        .where(Transfer.id == transfer.id)
        .options(
            selectinload(Transfer.asset).selectinload(Asset.category),
            selectinload(Transfer.asset).selectinload(Asset.location_rel),
            selectinload(Transfer.from_employee),
            selectinload(Transfer.to_employee)
        )
    )
    return res.scalars().first()

@router.post("/transfers/{id}/reject", response_model=TransferResponse, dependencies=[require_roles([UserRole.ADMIN, UserRole.ASSET_MANAGER, UserRole.DEPARTMENT_HEAD])])
async def reject_transfer(
    id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    res = await db.execute(
        select(Transfer)
        .where((Transfer.id == id) & (Transfer.status == TransferStatus.PENDING))
        .options(selectinload(Transfer.asset), selectinload(Transfer.from_employee), selectinload(Transfer.to_employee))
    )
    transfer = res.scalars().first()
    if not transfer:
        raise HTTPException(status_code=404, detail="Pending transfer request not found")

    transfer.status = TransferStatus.REJECTED
    transfer.approved_by_id = current_user.id
    transfer.action_date = datetime.datetime.utcnow()
    db.add(transfer)
    await db.commit()
    await db.refresh(transfer)

    await log_activity(db, current_user.id, "Reject Transfer", "transfers", transfer.id, f"Rejected transfer of asset {transfer.asset.name}")
    await create_notification(db, transfer.from_employee.user_id, f"Your transfer request for asset '{transfer.asset.name}' was rejected.", "Transfer Approved")

    res = await db.execute(
        select(Transfer)
        .where(Transfer.id == transfer.id)
        .options(
            selectinload(Transfer.asset).selectinload(Asset.category),
            selectinload(Transfer.asset).selectinload(Asset.location_rel),
            selectinload(Transfer.from_employee),
            selectinload(Transfer.to_employee)
        )
    )
    return res.scalars().first()


@router.post("/transfers/{id}/approve", response_model=TransferResponse, dependencies=[require_roles([UserRole.ADMIN, UserRole.ASSET_MANAGER, UserRole.DEPARTMENT_HEAD])])
async def approve_transfer(
    id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    # Find transfer
    res = await db.execute(
        select(Transfer)
        .where((Transfer.id == id) & (Transfer.status == TransferStatus.PENDING))
        .options(selectinload(Transfer.asset), selectinload(Transfer.from_employee), selectinload(Transfer.to_employee))
    )
    transfer = res.scalars().first()
    if not transfer:
        raise HTTPException(status_code=404, detail="Pending transfer request not found")

    # Complete current active allocation
    alloc_res = await db.execute(
        select(Allocation)
        .where(
            (Allocation.asset_id == transfer.asset_id) &
            (Allocation.employee_id == transfer.from_employee_id) &
            (Allocation.status == AllocationStatus.ACTIVE)
        )
    )
    active_alloc = alloc_res.scalars().first()
    if active_alloc:
        active_alloc.returned_at = datetime.datetime.utcnow()
        active_alloc.status = AllocationStatus.RETURNED
        db.add(active_alloc)

    # Create new active allocation for target employee
    new_alloc = Allocation(
        asset_id=transfer.asset_id,
        employee_id=transfer.to_employee_id,
        allocated_by_id=current_user.id,
        allocated_at=datetime.datetime.utcnow(),
        status=AllocationStatus.ACTIVE
    )
    db.add(new_alloc)

    # Update transfer request
    transfer.status = TransferStatus.APPROVED
    transfer.approved_by_id = current_user.id
    transfer.action_date = datetime.datetime.utcnow()
    db.add(transfer)

    await db.commit()
    await db.refresh(transfer)

    # Log action & notify
    await log_activity(db, current_user.id, "Approve Transfer", "transfers", transfer.id, f"Approved transfer of asset {transfer.asset.name} to {transfer.to_employee.name}")
    await create_notification(
        db,
        transfer.from_employee.user_id,
        f"Your transfer request for asset '{transfer.asset.name}' has been approved.",
        "Transfer Approved"
    )
    await create_notification(
        db,
        transfer.to_employee.user_id,
        f"Asset '{transfer.asset.name}' has been transferred to you.",
        "Asset Assigned"
    )

    # Reload
    res = await db.execute(
        select(Transfer)
        .where(Transfer.id == transfer.id)
        .options(
            selectinload(Transfer.asset).selectinload(Asset.category),
            selectinload(Transfer.asset).selectinload(Asset.location_rel),
            selectinload(Transfer.from_employee),
            selectinload(Transfer.to_employee)
        )
    )
    return res.scalars().first()

@router.post("/transfers/{id}/reject", response_model=TransferResponse, dependencies=[require_roles([UserRole.ADMIN, UserRole.ASSET_MANAGER, UserRole.DEPARTMENT_HEAD])])
async def reject_transfer(
    id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    res = await db.execute(
        select(Transfer)
        .where((Transfer.id == id) & (Transfer.status == TransferStatus.PENDING))
        .options(selectinload(Transfer.asset), selectinload(Transfer.from_employee), selectinload(Transfer.to_employee))
    )
    transfer = res.scalars().first()
    if not transfer:
        raise HTTPException(status_code=404, detail="Pending transfer request not found")

    transfer.status = TransferStatus.REJECTED
    transfer.approved_by_id = current_user.id
    transfer.action_date = datetime.datetime.utcnow()
    db.add(transfer)

    await db.commit()
    await db.refresh(transfer)

    # Log & notify
    await log_activity(db, current_user.id, "Reject Transfer", "transfers", transfer.id, f"Rejected transfer of asset {transfer.asset.name}")
    await create_notification(
        db,
        transfer.from_employee.user_id,
        f"Your transfer request for asset '{transfer.asset.name}' was rejected.",
        "Transfer Rejected"
    )

    # Reload
    res = await db.execute(
        select(Transfer)
        .where(Transfer.id == transfer.id)
        .options(
            selectinload(Transfer.asset).selectinload(Asset.category),
            selectinload(Transfer.asset).selectinload(Asset.location_rel),
            selectinload(Transfer.from_employee),
            selectinload(Transfer.to_employee)
        )
    )
    return res.scalars().first()
