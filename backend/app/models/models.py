import datetime
from typing import List, Optional
from sqlalchemy import String, Integer, Float, DateTime, Boolean, ForeignKey, Table, Column, Enum, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship
import enum

from app.db.base_class import Base

class UserRole(str, enum.Enum):
    ADMIN = "Admin"
    ASSET_MANAGER = "Asset Manager"
    DEPARTMENT_HEAD = "Department Head"
    EMPLOYEE = "Employee"

class AssetCondition(str, enum.Enum):
    NEW = "New"
    GOOD = "Good"
    FAIR = "Fair"
    POOR = "Poor"
    DAMAGED = "Damaged"

class AssetStatus(str, enum.Enum):
    AVAILABLE = "Available"
    ALLOCATED = "Allocated"
    RESERVED = "Reserved"
    UNDER_MAINTENANCE = "Under Maintenance"
    LOST = "Lost"
    RETIRED = "Retired"
    DISPOSED = "Disposed"

class AllocationStatus(str, enum.Enum):
    ACTIVE = "Active"
    RETURNED = "Returned"
    OVERDUE = "Overdue"

class TransferStatus(str, enum.Enum):
    PENDING = "Pending"
    APPROVED = "Approved"
    REJECTED = "Rejected"

class BookingStatus(str, enum.Enum):
    UPCOMING = "Upcoming"
    ONGOING = "Ongoing"
    COMPLETED = "Completed"
    CANCELLED = "Cancelled"

class MaintenanceStatus(str, enum.Enum):
    PENDING = "Pending"
    APPROVED = "Approved"
    TECHNICIAN_ASSIGNED = "Technician Assigned"
    IN_PROGRESS = "In Progress"
    RESOLVED = "Resolved"
    REJECTED = "Rejected"

class AuditCycleStatus(str, enum.Enum):
    SCHEDULED = "Scheduled"
    IN_PROGRESS = "In Progress"
    COMPLETED = "Completed"

class AuditVerificationStatus(str, enum.Enum):
    VERIFIED = "Verified"
    MISSING = "Missing"
    DAMAGED = "Damaged"

class User(Base):
    __tablename__ = "users"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    email: Mapped[str] = mapped_column(String(255), unique=True, index=True, nullable=False)
    hashed_password: Mapped[str] = mapped_column(String(255), nullable=False)
    role: Mapped[UserRole] = mapped_column(Enum(UserRole), default=UserRole.EMPLOYEE, nullable=False)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    created_at: Mapped[datetime.datetime] = mapped_column(DateTime, default=datetime.datetime.utcnow, nullable=False)

    # Relationships
    employee_profile: Mapped[Optional["EmployeeProfile"]] = relationship("EmployeeProfile", back_populates="user", uselist=False, cascade="all, delete-orphan")
    notifications: Mapped[List["Notification"]] = relationship("Notification", back_populates="user", cascade="all, delete-orphan")
    activity_logs: Mapped[List["ActivityLog"]] = relationship("ActivityLog", back_populates="user", cascade="all, delete-orphan")

class Department(Base):
    __tablename__ = "departments"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    name: Mapped[str] = mapped_column(String(255), unique=True, nullable=False)
    code: Mapped[str] = mapped_column(String(50), unique=True, nullable=False)
    parent_id: Mapped[Optional[int]] = mapped_column(Integer, ForeignKey("departments.id"), nullable=True)
    manager_id: Mapped[Optional[int]] = mapped_column(Integer, ForeignKey("employee_profiles.id"), nullable=True)
    status: Mapped[str] = mapped_column(String(50), default="Active", nullable=False) # Active, Inactive

    # Relationships
    parent: Mapped[Optional["Department"]] = relationship("Department", remote_side=[id], backref="sub_departments")
    manager: Mapped[Optional["EmployeeProfile"]] = relationship("EmployeeProfile", foreign_keys=[manager_id], post_update=True)
    employees: Mapped[List["EmployeeProfile"]] = relationship("EmployeeProfile", foreign_keys="[EmployeeProfile.department_id]", back_populates="department")

class EmployeeProfile(Base):
    __tablename__ = "employee_profiles"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    user_id: Mapped[int] = mapped_column(Integer, ForeignKey("users.id"), nullable=False, unique=True)
    name: Mapped[str] = mapped_column(String(255), nullable=False)
    phone: Mapped[Optional[str]] = mapped_column(String(50), nullable=True)
    department_id: Mapped[Optional[int]] = mapped_column(Integer, ForeignKey("departments.id"), nullable=True)
    status: Mapped[str] = mapped_column(String(50), default="Active", nullable=False) # Active, Suspended, Left

    # Relationships
    user: Mapped["User"] = relationship("User", back_populates="employee_profile")
    department: Mapped[Optional["Department"]] = relationship("Department", foreign_keys=[department_id], back_populates="employees")
    allocations: Mapped[List["Allocation"]] = relationship("Allocation", foreign_keys="[Allocation.employee_id]", back_populates="employee")
    bookings: Mapped[List["Booking"]] = relationship("Booking", back_populates="booked_by")

class AssetCategory(Base):
    __tablename__ = "asset_categories"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    name: Mapped[str] = mapped_column(String(255), unique=True, nullable=False)
    description: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    warranty_period: Mapped[int] = mapped_column(Integer, default=12, nullable=False) # in months
    depreciation_years: Mapped[int] = mapped_column(Integer, default=5, nullable=False)
    status: Mapped[str] = mapped_column(String(50), default="Active", nullable=False) # Active, Inactive

    # Relationships
    assets: Mapped[List["Asset"]] = relationship("Asset", back_populates="category")

class Location(Base):
    __tablename__ = "locations"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    name: Mapped[str] = mapped_column(String(255), unique=True, nullable=False)
    building: Mapped[Optional[str]] = mapped_column(String(255), nullable=True)
    floor: Mapped[Optional[str]] = mapped_column(String(50), nullable=True)
    room: Mapped[Optional[str]] = mapped_column(String(50), nullable=True)

    # Relationships
    assets: Mapped[List["Asset"]] = relationship("Asset", back_populates="location_rel")

class Asset(Base):
    __tablename__ = "assets"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    asset_tag: Mapped[str] = mapped_column(String(100), unique=True, index=True, nullable=False)
    serial_number: Mapped[Optional[str]] = mapped_column(String(255), unique=True, index=True, nullable=True)
    category_id: Mapped[int] = mapped_column(Integer, ForeignKey("asset_categories.id"), nullable=False)
    name: Mapped[str] = mapped_column(String(255), nullable=False)
    purchase_date: Mapped[datetime.date] = mapped_column(DateTime, nullable=False)
    acquisition_cost: Mapped[float] = mapped_column(Float, nullable=False)
    condition: Mapped[AssetCondition] = mapped_column(Enum(AssetCondition), default=AssetCondition.GOOD, nullable=False)
    location_id: Mapped[Optional[int]] = mapped_column(Integer, ForeignKey("locations.id"), nullable=True)
    qr_code_url: Mapped[Optional[str]] = mapped_column(String(512), nullable=True)
    is_shared_resource: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    current_status: Mapped[AssetStatus] = mapped_column(Enum(AssetStatus), default=AssetStatus.AVAILABLE, nullable=False)

    # Relationships
    category: Mapped["AssetCategory"] = relationship("AssetCategory", back_populates="assets")
    location_rel: Mapped[Optional["Location"]] = relationship("Location", back_populates="assets")
    allocations: Mapped[List["Allocation"]] = relationship("Allocation", back_populates="asset")
    bookings: Mapped[List["Booking"]] = relationship("Booking", back_populates="asset")
    maintenance_requests: Mapped[List["MaintenanceRequest"]] = relationship("MaintenanceRequest", back_populates="asset")
    transfers: Mapped[List["Transfer"]] = relationship("Transfer", back_populates="asset")
    images: Mapped[List["AssetImage"]] = relationship("AssetImage", back_populates="asset", cascade="all, delete-orphan")
    documents: Mapped[List["AssetDocument"]] = relationship("AssetDocument", back_populates="asset", cascade="all, delete-orphan")

class AssetImage(Base):
    __tablename__ = "asset_images"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    asset_id: Mapped[int] = mapped_column(Integer, ForeignKey("assets.id"), nullable=False)
    file_name: Mapped[str] = mapped_column(String(255), nullable=False)
    file_url: Mapped[str] = mapped_column(String(1024), nullable=False)
    file_type: Mapped[Optional[str]] = mapped_column(String(100), nullable=True)
    uploaded_at: Mapped[datetime.datetime] = mapped_column(DateTime, default=datetime.datetime.utcnow, nullable=False)

    asset: Mapped["Asset"] = relationship("Asset", back_populates="images")

class AssetDocument(Base):
    __tablename__ = "asset_documents"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    asset_id: Mapped[int] = mapped_column(Integer, ForeignKey("assets.id"), nullable=False)
    title: Mapped[str] = mapped_column(String(255), nullable=False)
    file_name: Mapped[str] = mapped_column(String(255), nullable=False)
    file_url: Mapped[str] = mapped_column(String(1024), nullable=False)
    doc_type: Mapped[Optional[str]] = mapped_column(String(100), nullable=True)
    uploaded_at: Mapped[datetime.datetime] = mapped_column(DateTime, default=datetime.datetime.utcnow, nullable=False)

    asset: Mapped["Asset"] = relationship("Asset", back_populates="documents")

class Allocation(Base):
    __tablename__ = "allocations"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    asset_id: Mapped[int] = mapped_column(Integer, ForeignKey("assets.id"), nullable=False)
    employee_id: Mapped[int] = mapped_column(Integer, ForeignKey("employee_profiles.id"), nullable=False)
    allocated_by_id: Mapped[int] = mapped_column(Integer, ForeignKey("users.id"), nullable=False)
    allocated_at: Mapped[datetime.datetime] = mapped_column(DateTime, default=datetime.datetime.utcnow, nullable=False)
    returned_at: Mapped[Optional[datetime.datetime]] = mapped_column(DateTime, nullable=True)
    return_due_date: Mapped[Optional[datetime.datetime]] = mapped_column(DateTime, nullable=True)
    status: Mapped[AllocationStatus] = mapped_column(Enum(AllocationStatus), default=AllocationStatus.ACTIVE, nullable=False)

    # Relationships
    asset: Mapped["Asset"] = relationship("Asset", back_populates="allocations")
    employee: Mapped["EmployeeProfile"] = relationship("EmployeeProfile", foreign_keys=[employee_id], back_populates="allocations")
    allocated_by: Mapped["User"] = relationship("User")

class Transfer(Base):
    __tablename__ = "transfers"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    asset_id: Mapped[int] = mapped_column(Integer, ForeignKey("assets.id"), nullable=False)
    from_employee_id: Mapped[int] = mapped_column(Integer, ForeignKey("employee_profiles.id"), nullable=False)
    to_employee_id: Mapped[int] = mapped_column(Integer, ForeignKey("employee_profiles.id"), nullable=False)
    requested_by_id: Mapped[int] = mapped_column(Integer, ForeignKey("users.id"), nullable=False)
    approved_by_id: Mapped[Optional[int]] = mapped_column(Integer, ForeignKey("users.id"), nullable=True)
    status: Mapped[TransferStatus] = mapped_column(Enum(TransferStatus), default=TransferStatus.PENDING, nullable=False)
    request_date: Mapped[datetime.datetime] = mapped_column(DateTime, default=datetime.datetime.utcnow, nullable=False)
    action_date: Mapped[Optional[datetime.datetime]] = mapped_column(DateTime, nullable=True)

    # Relationships
    asset: Mapped["Asset"] = relationship("Asset", back_populates="transfers")
    from_employee: Mapped["EmployeeProfile"] = relationship("EmployeeProfile", foreign_keys=[from_employee_id])
    to_employee: Mapped["EmployeeProfile"] = relationship("EmployeeProfile", foreign_keys=[to_employee_id])
    requested_by: Mapped["User"] = relationship("User", foreign_keys=[requested_by_id])
    approved_by: Mapped[Optional["User"]] = relationship("User", foreign_keys=[approved_by_id])

class Booking(Base):
    __tablename__ = "bookings"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    asset_id: Mapped[int] = mapped_column(Integer, ForeignKey("assets.id"), nullable=False)
    booked_by_id: Mapped[int] = mapped_column(Integer, ForeignKey("employee_profiles.id"), nullable=False)
    start_time: Mapped[datetime.datetime] = mapped_column(DateTime, nullable=False)
    end_time: Mapped[datetime.datetime] = mapped_column(DateTime, nullable=False)
    status: Mapped[BookingStatus] = mapped_column(Enum(BookingStatus), default=BookingStatus.UPCOMING, nullable=False)
    title: Mapped[str] = mapped_column(String(255), nullable=False)

    # Relationships
    asset: Mapped["Asset"] = relationship("Asset", back_populates="bookings")
    booked_by: Mapped["EmployeeProfile"] = relationship("EmployeeProfile", back_populates="bookings")

class MaintenanceRequest(Base):
    __tablename__ = "maintenance_requests"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    asset_id: Mapped[int] = mapped_column(Integer, ForeignKey("assets.id"), nullable=False)
    requested_by_id: Mapped[int] = mapped_column(Integer, ForeignKey("users.id"), nullable=False)
    technician_name: Mapped[Optional[str]] = mapped_column(String(255), nullable=True)
    description: Mapped[str] = mapped_column(Text, nullable=False)
    status: Mapped[MaintenanceStatus] = mapped_column(Enum(MaintenanceStatus), default=MaintenanceStatus.PENDING, nullable=False)
    requested_at: Mapped[datetime.datetime] = mapped_column(DateTime, default=datetime.datetime.utcnow, nullable=False)
    resolved_at: Mapped[Optional[datetime.datetime]] = mapped_column(DateTime, nullable=True)

    # Relationships
    asset: Mapped["Asset"] = relationship("Asset", back_populates="maintenance_requests")
    requested_by: Mapped["User"] = relationship("User")

class AuditCycle(Base):
    __tablename__ = "audit_cycles"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    name: Mapped[str] = mapped_column(String(255), nullable=False)
    start_date: Mapped[datetime.date] = mapped_column(DateTime, nullable=False)
    end_date: Mapped[datetime.date] = mapped_column(DateTime, nullable=False)
    created_by_id: Mapped[int] = mapped_column(Integer, ForeignKey("users.id"), nullable=False)
    assigned_auditor_id: Mapped[Optional[int]] = mapped_column(Integer, ForeignKey("users.id"), nullable=True)
    status: Mapped[AuditCycleStatus] = mapped_column(Enum(AuditCycleStatus), default=AuditCycleStatus.SCHEDULED, nullable=False)

    # Relationships
    created_by: Mapped["User"] = relationship("User", foreign_keys=[created_by_id])
    assigned_auditor: Mapped[Optional["User"]] = relationship("User", foreign_keys=[assigned_auditor_id])
    results: Mapped[List["AuditResult"]] = relationship("AuditResult", back_populates="audit_cycle", cascade="all, delete-orphan")

class AuditResult(Base):
    __tablename__ = "audit_results"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    audit_cycle_id: Mapped[int] = mapped_column(Integer, ForeignKey("audit_cycles.id"), nullable=False)
    asset_id: Mapped[int] = mapped_column(Integer, ForeignKey("assets.id"), nullable=False)
    auditor_id: Mapped[int] = mapped_column(Integer, ForeignKey("users.id"), nullable=False)
    status: Mapped[AuditVerificationStatus] = mapped_column(Enum(AuditVerificationStatus), default=AuditVerificationStatus.VERIFIED, nullable=False)
    notes: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    verified_at: Mapped[datetime.datetime] = mapped_column(DateTime, default=datetime.datetime.utcnow, nullable=False)

    # Relationships
    audit_cycle: Mapped["AuditCycle"] = relationship("AuditCycle", back_populates="results")
    asset: Mapped["Asset"] = relationship("Asset")
    auditor: Mapped["User"] = relationship("User")

class Notification(Base):
    __tablename__ = "notifications"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    user_id: Mapped[int] = mapped_column(Integer, ForeignKey("users.id"), nullable=False)
    message: Mapped[str] = mapped_column(Text, nullable=False)
    read: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    type: Mapped[str] = mapped_column(String(50), nullable=False) # e.g. "Asset Assigned", "Transfer Approved"
    created_at: Mapped[datetime.datetime] = mapped_column(DateTime, default=datetime.datetime.utcnow, nullable=False)

    # Relationships
    user: Mapped["User"] = relationship("User", back_populates="notifications")

class ActivityLog(Base):
    __tablename__ = "activity_logs"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    user_id: Mapped[int] = mapped_column(Integer, ForeignKey("users.id"), nullable=False)
    action: Mapped[str] = mapped_column(String(255), nullable=False)
    target_table: Mapped[str] = mapped_column(String(100), nullable=False)
    target_id: Mapped[int] = mapped_column(Integer, nullable=False)
    details: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    old_value: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    new_value: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    ip_address: Mapped[Optional[str]] = mapped_column(String(100), nullable=True)
    user_agent: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    timestamp: Mapped[datetime.datetime] = mapped_column(DateTime, default=datetime.datetime.utcnow, nullable=False)

    # Relationships
    user: Mapped["User"] = relationship("User", back_populates="activity_logs")
