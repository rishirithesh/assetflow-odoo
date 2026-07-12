# AssetFlow -- Enterprise Asset & Resource Management System

## Comprehensive Product Requirements Document (PRD)

> This document serves as a complete software requirements specification
> for the AssetFlow hackathon project.

------------------------------------------------------------------------

# 1. Product Vision

AssetFlow is a modern Enterprise Asset & Resource Management System that
enables organizations to register, allocate, track, maintain, audit, and
report on physical assets and shared resources from a centralized ERP
platform.

The application is industry-agnostic and should support organizations
such as:

-   Universities
-   Hospitals
-   Corporate Offices
-   Manufacturing Plants
-   Government Agencies
-   Warehouses
-   Schools
-   Research Labs

The platform replaces spreadsheets and paper-based tracking with secure
workflows, role-based permissions, complete audit trails, and real-time
dashboards.

------------------------------------------------------------------------

# 2. Objectives

The application must allow organizations to:

-   Maintain organizational structure.
-   Maintain employee directory.
-   Register physical assets.
-   Track asset lifecycle.
-   Prevent duplicate allocation.
-   Book shared resources.
-   Route maintenance requests.
-   Conduct scheduled audits.
-   Generate operational reports.
-   Provide notifications.
-   Maintain complete historical logs.

------------------------------------------------------------------------

# 3. Recommended Tech Stack

## Frontend

-   Next.js 15 (App Router)
-   TypeScript
-   Tailwind CSS
-   shadcn/ui
-   React Hook Form
-   Zod
-   TanStack Table
-   React Query
-   FullCalendar
-   Recharts

## Backend

-   FastAPI
-   Python
-   SQLAlchemy 2
-   Alembic
-   JWT Authentication
-   RBAC Middleware

## Database

-   PostgreSQL (Supabase)

## Storage

-   Supabase Storage

------------------------------------------------------------------------

# 4. User Roles

## Admin

Responsibilities

-   Manage Departments
-   Manage Asset Categories
-   Manage Employees
-   Promote Employee to Department Head
-   Promote Employee to Asset Manager
-   View analytics
-   Configure organization

------------------------------------------------------------------------

## Asset Manager

-   Register Assets
-   Allocate Assets
-   Approve Transfers
-   Approve Maintenance
-   Approve Returns
-   Resolve Audit Discrepancies

------------------------------------------------------------------------

## Department Head

-   View Department Assets
-   Approve Transfers
-   Approve Allocations
-   Book Resources

------------------------------------------------------------------------

## Employee

-   View Allocated Assets
-   Raise Maintenance Requests
-   Book Resources
-   Request Transfers
-   Request Returns

------------------------------------------------------------------------

# 5. Core Modules

## Authentication

Features

-   Email Login
-   Signup
-   Forgot Password
-   JWT
-   Session Management

Business Rule

Signup always creates an Employee.

Role assignment is ONLY performed by Admin.

------------------------------------------------------------------------

## Dashboard

KPIs

-   Assets Available
-   Assets Allocated
-   Maintenance Today
-   Active Bookings
-   Pending Transfers
-   Upcoming Returns
-   Overdue Returns

Quick Actions

-   Register Asset
-   Allocate Asset
-   Book Resource
-   Raise Maintenance

Charts

-   Asset Distribution
-   Allocation Summary
-   Maintenance Trend
-   Booking Heatmap

------------------------------------------------------------------------

## Organization Setup

### Departments

Fields

-   Name
-   Code
-   Parent Department
-   Department Head
-   Status

### Asset Categories

Fields

-   Name
-   Description
-   Warranty Period
-   Depreciation Years
-   Status

### Employees

Fields

-   Name
-   Email
-   Department
-   Role
-   Phone
-   Status

------------------------------------------------------------------------

## Asset Directory

Fields

-   Asset Tag
-   Serial Number
-   Category
-   Name
-   Purchase Date
-   Acquisition Cost
-   Condition
-   Location
-   QR Code
-   Shared Resource Flag
-   Current Status

Statuses

-   Available
-   Allocated
-   Reserved
-   Under Maintenance
-   Lost
-   Retired
-   Disposed

History

-   Allocation History
-   Maintenance History
-   Audit History

------------------------------------------------------------------------

## Asset Allocation

Workflow

Available

↓

Allocate

↓

Allocated

↓

Return

↓

Available

Conflict Rule

Already allocated assets cannot be allocated again.

Instead:

Transfer Request

↓

Approval

↓

Transfer

------------------------------------------------------------------------

## Shared Resource Booking

Supported

-   Rooms
-   Vehicles
-   Equipment

Calendar View

Validation

No overlapping bookings.

Booking Status

-   Upcoming
-   Ongoing
-   Completed
-   Cancelled

------------------------------------------------------------------------

## Maintenance

Workflow

Pending

↓

Approved

↓

Technician Assigned

↓

In Progress

↓

Resolved

Business Rules

Approval automatically changes asset status.

Resolution restores asset availability.

------------------------------------------------------------------------

## Audit

Workflow

Create Cycle

↓

Assign Auditors

↓

Verify Assets

↓

Discrepancy Report

↓

Close Audit

Verification

-   Verified
-   Missing
-   Damaged

------------------------------------------------------------------------

## Reports

Reports

-   Utilization
-   Department Allocation
-   Maintenance Frequency
-   Idle Assets
-   Retirement Forecast
-   Booking Heatmap

Export

-   PDF
-   Excel
-   CSV

------------------------------------------------------------------------

## Notifications

Examples

-   Asset Assigned
-   Transfer Approved
-   Booking Reminder
-   Maintenance Approved
-   Maintenance Rejected
-   Audit Discrepancy
-   Overdue Return

------------------------------------------------------------------------

# 6. Asset Lifecycle

Available

↓

Allocated

↓

Returned

↓

Available

↓

Maintenance

↓

Available

↓

Retired

↓

Disposed

Lost can occur after Audit.

------------------------------------------------------------------------

# 7. Database Tables

Master Tables

-   users
-   departments
-   employee_profiles
-   asset_categories
-   assets
-   locations

Transactional

-   allocations
-   transfers
-   bookings
-   maintenance_requests
-   audit_cycles
-   audit_results
-   notifications
-   activity_logs

------------------------------------------------------------------------

# 8. RBAC Matrix

  Module        Admin   Asset Manager   Department Head   Employee
  ------------- ------- --------------- ----------------- ----------
  Departments   CRUD    View            View              View
  Categories    CRUD    View            View              View
  Assets        CRUD    CRUD            Read              Read
  Allocation    View    CRUD            Approve           Own
  Booking       All     All             All               Own
  Maintenance   View    Approve         View              Create
  Audit         CRUD    Resolve         View              View
  Reports       All     Department      Department        Own

------------------------------------------------------------------------

# 9. Business Rules

-   Asset Tag must be unique.
-   Serial Number should be unique.
-   Assets cannot be double allocated.
-   Returned assets become Available.
-   Maintenance requires approval.
-   Shared resources cannot overlap.
-   Lost assets originate from Audit.
-   Role assignment only by Admin.
-   Every action creates Activity Log.
-   Every state transition creates Notification.

------------------------------------------------------------------------

# 10. API Modules

Authentication

/users /login /logout

Organization

/departments /categories /employees

Assets

/assets /assets/{id} /assets/search

Allocation

/allocations /transfers

Booking

/bookings

Maintenance

/maintenance

Audit

/audits

Reports

/reports

Notifications

/notifications

------------------------------------------------------------------------

# 11. UI Guidelines

-   Responsive
-   Modern ERP dashboard
-   Professional corporate design
-   Consistent spacing
-   Dark Mode
-   Search everywhere
-   Global filters
-   Pagination
-   Skeleton loading
-   Empty states
-   Toast notifications

------------------------------------------------------------------------

# 12. Hackathon Priority

Priority 1

-   Authentication
-   Dashboard
-   Organization Setup
-   Asset Registration

Priority 2

-   Allocation
-   Booking
-   Maintenance

Priority 3

-   Audit
-   Reports
-   Notifications

------------------------------------------------------------------------

# 13. Future Scope

-   QR Scanning
-   RFID
-   Barcode Integration
-   Mobile App
-   Predictive Maintenance
-   AI Chat Assistant
-   OCR Invoice Import
-   Asset Depreciation Engine
-   Multi-Tenant SaaS
-   SSO Integration
-   SAP Integration
-   Microsoft Entra ID
-   Analytics AI

------------------------------------------------------------------------

# 14. Definition of Done

The application is complete when:

-   RBAC works.
-   Assets move through lifecycle correctly.
-   Duplicate allocation is impossible.
-   Booking conflicts are prevented.
-   Maintenance workflow functions.
-   Audit workflow functions.
-   Reports are generated.
-   Notifications work.
-   Dashboard updates in real time.
-   UI is responsive and production-ready.
