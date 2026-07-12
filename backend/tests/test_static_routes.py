from fastapi.testclient import TestClient

from app.main import app

client = TestClient(app)


def test_login_page_is_served_from_backend():
    response = client.get("/login.html")
    assert response.status_code == 200
    assert "AssetFlow - Login" in response.text


def test_landing_page_is_served_from_backend():
    response = client.get("/landing_page.html")
    assert response.status_code == 200
    assert "AssetFlow" in response.text
