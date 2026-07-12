# AssetFlow Backend

This backend provides the FastAPI API for the AssetFlow enterprise asset and resource management system.

## Run locally

1. Install dependencies
   ```bash
   pip install -r requirements.txt
   ```
2. Create a `.env` file from `.env.example` and adjust values as needed.
3. Start the API server
   ```bash
   uvicorn app.main:app --reload --port 8000
   ```

## API docs

- Swagger UI: http://localhost:8000/docs
- OpenAPI: http://localhost:8000/openapi.json
