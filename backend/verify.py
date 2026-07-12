import sys
try:
    from app.main import app
    print("Success: FastAPI application loaded and compiled successfully with no import errors!")
    sys.exit(0)
except Exception as e:
    import traceback
    print("Error loading FastAPI application:")
    traceback.print_exc()
    sys.exit(1)
