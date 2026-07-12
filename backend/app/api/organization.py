from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy.orm import selectinload
from typing import List

from app.db.session import get_db
from app.models.models import Department, AssetCategory, EmployeeProfile, User, UserRole
from app.schemas.schemas import DepartmentCreate, DepartmentUpdate, DepartmentResponse, CategoryCreate, CategoryUpdate, CategoryResponse, EmployeeResponse, EmployeeUpdate
from app.auth.deps import get_current_active_user, require_roles
from app.utils.logging import log_activity

router = APIRouter(tags=["Organization Setup"])

# ==================== DEPARTMENTS ====================

@router.get("/departments", response_model=List[DepartmentResponse])
async def get_departments(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    # Everyone logged in can view departments
    result = await db.execute(
        select(Department).options(selectinload(Department.manager))
    )
    return result.scalars().all()

@router.post("/departments", response_model=DepartmentResponse, dependencies=[require_roles([UserRole.ADMIN])])
async def create_department(
    dept_in: DepartmentCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    # Check if duplicate name or code
    dup_res = await db.execute(
        select(Department).where((Department.name == dept_in.name) | (Department.code == dept_in.code))
    )
    if dup_res.scalars().first():
        raise HTTPException(status_code=400, detail="Department with this name or code already exists.")
    
    db_dept = Department(**dept_in.dict())
    db.add(db_dept)
    await db.commit()
    await db.refresh(db_dept)
    await log_activity(db, current_user.id, "Create Department", "departments", db_dept.id, f"Created dept: {db_dept.name}")
    return db_dept

@router.put("/departments/{id}", response_model=DepartmentResponse, dependencies=[require_roles([UserRole.ADMIN])])
async def update_department(
    id: int,
    dept_in: DepartmentUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    result = await db.execute(select(Department).where(Department.id == id))
    dept = result.scalars().first()
    if not dept:
        raise HTTPException(status_code=404, detail="Department not found")
    
    update_data = dept_in.dict(exclude_unset=True)
    
    # If promoting to Department Head, let's also update that employee's user role to DEPARTMENT_HEAD if they are just an EMPLOYEE
    if "manager_id" in update_data and update_data["manager_id"] is not None:
        emp_res = await db.execute(
            select(EmployeeProfile)
            .where(EmployeeProfile.id == update_data["manager_id"])
            .options(selectinload(EmployeeProfile.user))
        )
        emp = emp_res.scalars().first()
        if emp and emp.user.role == UserRole.EMPLOYEE:
            emp.user.role = UserRole.DEPARTMENT_HEAD
            db.add(emp.user)

    for field, val in update_data.items():
        setattr(dept, field, val)
        
    db.add(dept)
    await db.commit()
    await db.refresh(dept)
    await log_activity(db, current_user.id, "Update Department", "departments", dept.id, f"Updated dept: {dept.name}")
    return dept

# ==================== ASSET CATEGORIES ====================

@router.get("/categories", response_model=List[CategoryResponse])
async def get_categories(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    result = await db.execute(select(AssetCategory))
    return result.scalars().all()

@router.post("/categories", response_model=CategoryResponse, dependencies=[require_roles([UserRole.ADMIN])])
async def create_category(
    cat_in: CategoryCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    dup_res = await db.execute(select(AssetCategory).where(AssetCategory.name == cat_in.name))
    if dup_res.scalars().first():
        raise HTTPException(status_code=400, detail="Category name already exists.")
    
    db_cat = AssetCategory(**cat_in.dict())
    db.add(db_cat)
    await db.commit()
    await db.refresh(db_cat)
    await log_activity(db, current_user.id, "Create Category", "asset_categories", db_cat.id, f"Created category: {db_cat.name}")
    return db_cat

@router.put("/categories/{id}", response_model=CategoryResponse, dependencies=[require_roles([UserRole.ADMIN])])
async def update_category(
    id: int,
    cat_in: CategoryUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    result = await db.execute(select(AssetCategory).where(AssetCategory.id == id))
    cat = result.scalars().first()
    if not cat:
        raise HTTPException(status_code=404, detail="Category not found")
    
    update_data = cat_in.dict(exclude_unset=True)
    for field, val in update_data.items():
        setattr(cat, field, val)
        
    db.add(cat)
    await db.commit()
    await db.refresh(cat)
    await log_activity(db, current_user.id, "Update Category", "asset_categories", cat.id, f"Updated category: {cat.name}")
    return cat

# ==================== EMPLOYEES ====================

@router.get("/employees", response_model=List[EmployeeResponse], dependencies=[require_roles([UserRole.ADMIN])])
async def get_employees(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    result = await db.execute(
        select(EmployeeProfile)
        .options(selectinload(EmployeeProfile.user))
    )
    return result.scalars().all()

@router.put("/employees/{id}", response_model=EmployeeResponse, dependencies=[require_roles([UserRole.ADMIN])])
async def update_employee(
    id: int,
    emp_in: EmployeeUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    result = await db.execute(
        select(EmployeeProfile)
        .where(EmployeeProfile.id == id)
        .options(selectinload(EmployeeProfile.user))
    )
    emp = result.scalars().first()
    if not emp:
        raise HTTPException(status_code=404, detail="Employee profile not found")
    
    update_data = emp_in.dict(exclude_unset=True)
    if "role" in update_data:
        emp.user.role = update_data.pop("role")
        db.add(emp.user)

    for field, val in update_data.items():
        setattr(emp, field, val)
        
    db.add(emp)
    await db.commit()
    await db.refresh(emp)
    await log_activity(db, current_user.id, "Update Employee Role/Status", "employee_profiles", emp.id, f"Updated role/status for: {emp.name}")
    return emp
