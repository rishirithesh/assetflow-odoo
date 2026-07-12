from __future__ import annotations

from fastapi import UploadFile
from supabase import create_client

from app.core.config import settings


async def upload_to_supabase_storage(file: UploadFile, path: str) -> str:
    if not settings.SUPABASE_URL or not settings.SUPABASE_KEY:
        raise ValueError("Supabase storage is not configured")

    client = create_client(settings.SUPABASE_URL, settings.SUPABASE_KEY)
    content = await file.read()
    response = client.storage.from_(settings.SUPABASE_BUCKET).upload(path, content, file_options={"content-type": file.content_type or "application/octet-stream"})
    public_url = client.storage.from_(settings.SUPABASE_BUCKET).get_public_url(path)
    if getattr(response, "status_code", None) not in {200, 201}: 
        raise RuntimeError("Upload failed")
    return public_url
