import asyncio
from httpx import ASGITransport, AsyncClient

from app.main import app


async def _run_smoke_test():
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        login_resp = await client.post(
            "/api/auth/login",
            json={"email": "admin@assetflow.com", "password": "adminpassword123"},
        )
        assert login_resp.status_code == 200, login_resp.text
        token = login_resp.json()["access_token"]
        dashboard_resp = await client.get(
            "/api/dashboard/kpis",
            headers={"Authorization": f"Bearer {token}"},
        )
        assert dashboard_resp.status_code == 200, dashboard_resp.text
        payload = dashboard_resp.json()
        assert "assets_available" in payload


def test_admin_login_and_dashboard_access():
    asyncio.run(_run_smoke_test())
