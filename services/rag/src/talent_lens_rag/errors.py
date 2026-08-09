from typing import Any

from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse


class RagServiceError(Exception):
    def __init__(
        self,
        *,
        status_code: int,
        code: str,
        message: str,
        retryable: bool = False,
    ) -> None:
        super().__init__(message)
        self.status_code = status_code
        self.code = code
        self.message = message
        self.retryable = retryable

    def payload(self) -> dict[str, dict[str, Any]]:
        return {
            "error": {
                "code": self.code,
                "message": self.message,
                "retryable": self.retryable,
            }
        }


def install_error_handlers(app: FastAPI) -> None:
    @app.exception_handler(RagServiceError)
    async def handle_rag_service_error(
        _request: Request, error: RagServiceError
    ) -> JSONResponse:
        return JSONResponse(
            status_code=error.status_code,
            content=error.payload(),
        )
