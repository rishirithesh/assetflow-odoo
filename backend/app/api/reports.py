from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.responses import StreamingResponse
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy import func
from sqlalchemy.orm import selectinload
from typing import List, Dict, Any
import io
import csv
import datetime
from openpyxl import Workbook
from reportlab.lib.pagesizes import letter
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle
from reportlab.lib.styles import getSampleStyleSheet
from reportlab.lib import colors

from app.db.session import get_db
from app.models.models import Asset, AssetCategory, Allocation, Department, EmployeeProfile, MaintenanceRequest, Booking, User, UserRole, AssetStatus, AllocationStatus
from app.auth.deps import get_current_active_user, require_roles

router = APIRouter(tags=["Reports & Analytics"])

@router.get("/reports/summary")
async def get_reports_summary(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    # Calculate Utilization
    total_assets_res = await db.execute(select(func.count(Asset.id)))
    total_assets = total_assets_res.scalar() or 0

    allocated_assets_res = await db.execute(
        select(func.count(Asset.id)).where(Asset.current_status == AssetStatus.ALLOCATED)
    )
    allocated_assets = allocated_assets_res.scalar() or 0

    utilization_rate = (allocated_assets / total_assets * 100) if total_assets > 0 else 0

    # Department Allocation
    dept_allocs = []
    depts_res = await db.execute(select(Department))
    for dept in depts_res.scalars().all():
        count_res = await db.execute(
            select(func.count(Allocation.id))
            .join(EmployeeProfile, EmployeeProfile.id == Allocation.employee_id)
            .where((EmployeeProfile.department_id == dept.id) & (Allocation.status == AllocationStatus.ACTIVE))
        )
        dept_allocs.append({
            "name": dept.name,
            "code": dept.code,
            "allocated_count": count_res.scalar() or 0
        })

    # Maintenance Frequency
    maint_freq = []
    maint_res = await db.execute(
        select(Asset.name, func.count(MaintenanceRequest.id).label("freq"))
        .join(MaintenanceRequest, MaintenanceRequest.asset_id == Asset.id)
        .group_by(Asset.name)
        .order_by(func.count(MaintenanceRequest.id).desc())
        .limit(10)
    )
    for row in maint_res:
        maint_freq.append({
            "asset_name": row[0],
            "frequency": row[1]
        })

    # Idle Assets
    idle_res = await db.execute(
        select(Asset)
        .where(Asset.current_status == AssetStatus.AVAILABLE)
        .options(selectinload(Asset.category))
        .limit(10)
    )
    idle_assets = [
        {"id": a.id, "name": a.name, "tag": a.asset_tag, "category": a.category.name}
        for a in idle_res.scalars().all()
    ]

    # Retirement Forecast (age of asset > category.depreciation_years)
    forecast = []
    assets_all = await db.execute(
        select(Asset).options(selectinload(Asset.category))
    )
    now_year = datetime.datetime.utcnow().year
    for asset in assets_all.scalars().all():
        purchase_year = asset.purchase_date.year
        age = now_year - purchase_year
        if age >= asset.category.depreciation_years:
            forecast.append({
                "id": asset.id,
                "name": asset.name,
                "tag": asset.asset_tag,
                "age": age,
                "depreciation_years": asset.category.depreciation_years,
                "cost": asset.acquisition_cost
            })

    # Booking Heatmap
    bookings_heatmap = []
    booking_res = await db.execute(
        select(Asset.name, func.count(Booking.id).label("bookings_count"))
        .join(Booking, Booking.asset_id == Asset.id)
        .group_by(Asset.name)
        .order_by(func.count(Booking.id).desc())
    )
    for row in booking_res:
        bookings_heatmap.append({
            "asset_name": row[0],
            "count": row[1]
        })

    return {
        "utilization": {
            "total_assets": total_assets,
            "allocated_assets": allocated_assets,
            "rate": round(utilization_rate, 2)
        },
        "department_allocation": dept_allocs,
        "maintenance_frequency": maint_freq,
        "idle_assets": idle_assets,
        "retirement_forecast": forecast,
        "booking_heatmap": bookings_heatmap
    }

# ==================== EXPORTS ====================

@router.get("/reports/export/csv")
async def export_csv(
    report_type: str = "utilization",
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    output = io.StringIO()
    writer = csv.writer(output)

    if report_type == "utilization":
        writer.writerow(["Asset Tag", "Asset Name", "Category", "Status", "Acquisition Cost"])
        res = await db.execute(select(Asset).options(selectinload(Asset.category)))
        for a in res.scalars().all():
            writer.writerow([a.asset_tag, a.name, a.category.name, a.current_status.value, a.acquisition_cost])
    elif report_type == "maintenance":
        writer.writerow(["Asset Name", "Asset Tag", "Technician", "Description", "Status", "Requested At"])
        res = await db.execute(select(MaintenanceRequest).options(selectinload(MaintenanceRequest.asset)))
        for m in res.scalars().all():
            writer.writerow([m.asset.name, m.asset.asset_tag, m.technician_name or "N/A", m.description, m.status.value, m.requested_at])
    else:
        writer.writerow(["Export", "Not Supported"])

    output.seek(0)
    return StreamingResponse(
        io.BytesIO(output.getvalue().encode("utf-8")),
        media_type="text/csv",
        headers={"Content-Disposition": f"attachment; filename=assetflow_{report_type}_report.csv"}
    )

@router.get("/reports/export/excel")
async def export_excel(
    report_type: str = "utilization",
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    wb = Workbook()
    ws = wb.active
    ws.title = "Report"

    if report_type == "utilization":
        ws.append(["Asset Tag", "Asset Name", "Category", "Status", "Acquisition Cost"])
        res = await db.execute(select(Asset).options(selectinload(Asset.category)))
        for a in res.scalars().all():
            ws.append([a.asset_tag, a.name, a.category.name, a.current_status.value, a.acquisition_cost])
    elif report_type == "maintenance":
        ws.append(["Asset Name", "Asset Tag", "Technician", "Description", "Status", "Requested At"])
        res = await db.execute(select(MaintenanceRequest).options(selectinload(MaintenanceRequest.asset)))
        for m in res.scalars().all():
            ws.append([m.asset.name, m.asset.asset_tag, m.technician_name or "N/A", m.description, m.status.value, str(m.requested_at)])

    file_stream = io.BytesIO()
    wb.save(file_stream)
    file_stream.seek(0)

    return StreamingResponse(
        file_stream,
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        headers={"Content-Disposition": f"attachment; filename=assetflow_{report_type}_report.xlsx"}
    )

@router.get("/reports/export/pdf")
async def export_pdf(
    report_type: str = "utilization",
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    pdf_buffer = io.BytesIO()
    doc = SimpleDocTemplate(pdf_buffer, pagesize=letter)
    story = []
    
    styles = getSampleStyleSheet()
    title = Paragraph(f"AssetFlow Enterprise Report: {report_type.capitalize()}", styles['Title'])
    story.append(title)
    story.append(Spacer(1, 20))

    if report_type == "utilization":
        data = [["Asset Tag", "Asset Name", "Category", "Status", "Cost"]]
        res = await db.execute(select(Asset).options(selectinload(Asset.category)))
        for a in res.scalars().all():
            data.append([a.asset_tag, a.name, a.category.name, a.current_status.value, f"${a.acquisition_cost:.2f}"])
        
        t = Table(data)
        t.setStyle(TableStyle([
            ('BACKGROUND', (0,0), (-1,0), colors.grey),
            ('TEXTCOLOR', (0,0), (-1,0), colors.whitesmoke),
            ('ALIGN', (0,0), (-1,-1), 'CENTER'),
            ('FONTNAME', (0,0), (-1,0), 'Helvetica-Bold'),
            ('BOTTOMPADDING', (0,0), (-1,0), 6),
            ('GRID', (0,0), (-1,-1), 1, colors.black),
        ]))
        story.append(t)
    else:
        story.append(Paragraph("Reporting category layout not built.", styles['Normal']))

    doc.build(story)
    pdf_buffer.seek(0)

    return StreamingResponse(
        pdf_buffer,
        media_type="application/pdf",
        headers={"Content-Disposition": f"attachment; filename=assetflow_{report_type}_report.pdf"}
    )
