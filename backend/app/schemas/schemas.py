from pydantic import BaseModel, EmailStr, Field
from typing import Optional, List
import datetime
from app.models.models import UserRole, AssetCondition, AssetStatus, AllocationStatus, TransferStatus, BookingStatus, MaintenanceStatus, AuditCycleStatus, AuditVerificationStatus

# Token Schemas
class Token(BaseModel):
    access_token: str
    refresh_token: Optional[str] = None
    token_type: str
    role: str
    user_id: int
    name: str

class TokenData(BaseModel):
    email: Optional[str] = None
    role: Optional[str] = None
    user_id: Optional[int] = None

# User Schemas
class UserBase(BaseModel):
    email: EmailStr

class UserCreate(UserBase):
    password: str
    name: str
    phone: Optional[str] = None

class UserLogin(UserBase):
    password: str

class PasswordResetRequest(BaseModel):
    email: EmailStr

class PasswordResetConfirm(BaseModel):
    token: str
    new_password: str

class UserResponse(UserBase):
    id: int
    role: UserRole
    is_active: bool
    created_at: datetime.datetime

    class Config:
        from_attributes = True

# Location Schemas
class LocationBase(BaseModel):
    name: str
    building: Optional[str] = None
    floor: Optional[str] = None
    room: Optional[str] = None

class LocationCreate(LocationBase):
    pass

class LocationResponse(LocationBase):
    id: int

    class Config:
        from_attributes = True

# Employee schemas
class EmployeeBase(BaseModel):
    name: str
    phone: Optional[str] = None
    department_id: Optional[int] = None
    status: str = "Active"

class EmployeeCreate(EmployeeBase):
    email: EmailStr
    password: str

class EmployeeUpdate(BaseModel):
    name: Optional[str] = None
    phone: Optional[str] = None
    department_id: Optional[int] = None
    role: Optional[UserRole] = None
    status: Optional[str] = None

class EmployeeResponse(BaseModel):
    id: int
    user_id: int
    name: str
    phone: Optional[str] = None
    department_id: Optional[int] = None
    status: str
    user: UserResponse

    class Config:
        from_attributes = True

# Department Schemas
class DepartmentBase(BaseModel):
    name: str
    code: str
    parent_id: Optional[int] = None
    manager_id: Optional[int] = None
    status: str = "Active"

class DepartmentCreate(DepartmentBase):
    pass

class DepartmentUpdate(BaseModel):
    name: Optional[str] = None
    code: Optional[str] = None
    parent_id: Optional[int] = None
    manager_id: Optional[int] = None
    status: Optional[str] = None

class DepartmentResponse(DepartmentBase):
    id: int
    manager: Optional[EmployeeBase] = None

    class Config:
        from_attributes = True

# Category Schemas
class CategoryBase(BaseModel):
    name: str
    description: Optional[str] = None
    warranty_period: int = 12
    depreciation_years: int = 5
    status: str = "Active"

class CategoryCreate(CategoryBase):
    pass

class CategoryUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    warranty_period: Optional[int] = None
    depreciation_years: Optional[int] = None
    status: Optional[str] = None

class CategoryResponse(CategoryBase):
    id: int

    class Config:
        from_attributes = True

# Asset Schemas
class AssetBase(BaseModel):
    asset_tag: str
    serial_number: Optional[str] = None
    category_id: int
    name: str
    purchase_date: datetime.datetime
    acquisition_cost: float
    condition: AssetCondition = AssetCondition.GOOD
    location_id: Optional[int] = None
    is_shared_resource: bool = False
    current_status: AssetStatus = AssetStatus.AVAILABLE

class AssetCreate(AssetBase):
    pass

class AssetUpdate(BaseModel):
    name: Optional[str] = None
    serial_number: Optional[str] = None
    category_id: Optional[int] = None
    condition: Optional[AssetCondition] = None
    location_id: Optional[int] = None
    is_shared_resource: Optional[bool] = None
    current_status: Optional[AssetStatus] = None

class AssetResponse(AssetBase):
    id: int
    qr_code_url: Optional[str] = None
    category: CategoryResponse
    location_rel: Optional[LocationResponse] = None

    class Config:
        from_attributes = True

# Allocation Schemas
class AllocationCreate(BaseModel):
    asset_id: int
    employee_id: int
    return_due_date: Optional[datetime.datetime] = None

class AllocationResponse(BaseModel):
    id: int
    asset_id: int
    employee_id: int
    allocated_by_id: int
    allocated_at: datetime.datetime
    returned_at: Optional[datetime.datetime] = None
    return_due_date: Optional[datetime.datetime] = None
    status: AllocationStatus
    asset: AssetResponse
    employee: EmployeeBase

    class Config:
        from_attributes = True

# Transfer Schemas
class TransferCreate(BaseModel):
    asset_id: int
    to_employee_id: int

class TransferResponse(BaseModel):
    id: int
    asset_id: int
    from_employee_id: int
    to_employee_id: int
    requested_by_id: int
    approved_by_id: Optional[int] = None
    status: TransferStatus
    request_date: datetime.datetime
    action_date: Optional[datetime.datetime] = None
    asset: AssetResponse
    from_employee: EmployeeBase
    to_employee: EmployeeBase

    class Config:
        from_attributes = True

# Booking Schemas
class BookingCreate(BaseModel):
    asset_id: int
    start_time: datetime.datetime
    end_time: datetime.datetime
    title: str

class BookingResponse(BaseModel):
    id: int
    asset_id: int
    booked_by_id: int
    start_time: datetime.datetime
    end_time: datetime.datetime
    status: BookingStatus
    title: str
    asset: AssetResponse
    booked_by: EmployeeBase

    class Config:
        from_attributes = True

# Maintenance Schemas
class MaintenanceCreate(BaseModel):
    asset_id: int
    description: str

class MaintenanceAssign(BaseModel):
    technician_name: str

class MaintenanceResponse(BaseModel):
    id: int
    asset_id: int
    requested_by_id: int
    technician_name: Optional[str] = None
    description: str
    status: MaintenanceStatus
    requested_at: datetime.datetime
    resolved_at: Optional[datetime.datetime] = None
    asset: AssetResponse

    class Config:
        from_attributes = True

# Audit Schemas
class AuditCycleCreate(BaseModel):
    name: str
    start_date: datetime.datetime
    end_date: datetime.datetime
    assigned_auditor_id: Optional[int] = None

class AuditCycleResponse(BaseModel):
    id: int
    name: str
    start_date: datetime.datetime
    end_date: datetime.datetime
    created_by_id: int
    status: AuditCycleStatus

    class Config:
        from_attributes = True

class AuditResultCreate(BaseModel):
    asset_id: int
    status: AuditVerificationStatus
    notes: Optional[str] = None

class AuditResultResponse(BaseModel):
    id: int
    audit_cycle_id: int
    asset_id: int
    auditor_id: int
    status: AuditVerificationStatus
    notes: Optional[str] = None
    verified_at: datetime.datetime
    asset: AssetResponse

    class Config:
        from_attributes = True

# Notification Schemas
class AssetImageResponse(BaseModel):
    id: int
    asset_id: int
    file_name: str
    file_url: str
    file_type: Optional[str] = None
    uploaded_at: datetime.datetime

    class Config:
        from_attributes = True

class AssetDocumentResponse(BaseModel):
    id: int
    asset_id: int
    title: str
    file_name: str
    file_url: str
    doc_type: Optional[str] = None
    uploaded_at: datetime.datetime

    class Config:
        from_attributes = True

class NotificationResponse(BaseModel):
    id: int
    user_id: int
    message: str
    read: bool
    type: str
    created_at: datetime.datetime

    class Config:
        from_attributes = True

# Activity Log Schemas
class ActivityLogResponse(BaseModel):
    id: int
    user_id: int
    action: str
    target_table: str
    target_id: int
    details: Optional[str] = None
    timestamp: datetime.datetime

    class Config:
        from_attributes = True
