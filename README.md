# AssetFlow

A modern Enterprise Asset & Resource Management System (ERP) that enables organizations to efficiently manage physical assets, shared resources, maintenance workflows, audits, and asset lifecycles through a centralized, role-based platform.

Built for the **AssetFlow Hackathon Problem Statement**.

---

## Overview

AssetFlow digitizes the complete lifecycle of organizational assets, replacing spreadsheets and manual processes with a scalable ERP solution. It provides real-time visibility into asset allocation, resource booking, maintenance, audits, and operational analytics while enforcing business rules through role-based workflows.

The platform is designed to be industry-independent and can be adopted by educational institutions, corporate offices, healthcare organizations, manufacturing units, government agencies, and other enterprises managing physical assets.

---

## Features

* Secure Authentication & Role-Based Access Control (RBAC)
* Organization & Department Management
* Employee Directory
* Asset Registration & Lifecycle Tracking
* Asset Allocation & Transfer Workflows
* Shared Resource Booking with Conflict Detection
* Maintenance Request & Approval Workflow
* Asset Audit Management
* Reports & Analytics Dashboard
* Real-Time Notifications & Activity Logs
* Responsive UI with Role-Specific Dashboards

---

## Tech Stack

### Frontend

* React
* TypeScript
* Tailwind CSS
* React Router

### Backend

* Node.js
* Express.js

### Database

* PostgreSQL

### Authentication

* JWT
* bcrypt

### Other Tools

* Prisma ORM
* Chart.js / Recharts
* Cloudinary (File Uploads)

---

## Project Structure

```text
assetflow/
├── client/
├── server/
├── database/
├── docs/
└── README.md
```

---

## Getting Started

### Prerequisites

* Node.js (v18 or later)
* npm or yarn
* PostgreSQL

### Installation

```bash
git clone https://github.com/your-username/assetflow.git

cd assetflow

# Install frontend dependencies
cd client
npm install

# Install backend dependencies
cd ../server
npm install
```

### Environment Variables

Create a `.env` file inside the `server` directory.

```env
DATABASE_URL=

JWT_SECRET=

PORT=5000
```

### Run the Application

Backend

```bash
cd server
npm run dev
```

Frontend

```bash
cd client
npm run dev
```

The application will be available at:

* Frontend: `http://localhost:5173`
* Backend: `http://localhost:5000`

---

## Future Improvements

* QR Code & Barcode Scanning
* RFID Integration
* AI-based Predictive Maintenance
* Mobile Application
* Email & Push Notifications
* Calendar Integration
* Multi-Organization Support

---

## Team

Developed as part of a hackathon to demonstrate a scalable, modular, and user-centric Enterprise Asset & Resource Management System.
