from __future__ import annotations

import os
from pathlib import Path
from tempfile import TemporaryDirectory

from haystack import Document
from pypdf import PdfReader

from talent_lens_rag.errors import RagServiceError


MAX_PDF_BYTES = 20 * 1024 * 1024
MAX_PDF_PAGES = 200


def validate_and_extract_pdf(
    *,
    filename: str,
    content_type: str,
    data: bytes,
    temp_root: Path,
) -> list[Document]:
    safe_filename = Path(filename.replace("\\", "/")).name
    if (
        not safe_filename
        or Path(safe_filename).suffix.lower() != ".pdf"
        or content_type.lower() != "application/pdf"
        or not data.startswith(b"%PDF-")
    ):
        raise _pdf_error(
            status_code=400,
            code="invalid_pdf",
            message="Choose a valid PDF file.",
        )

    if len(data) > MAX_PDF_BYTES:
        raise _pdf_error(
            status_code=413,
            code="pdf_too_large",
            message="Choose a PDF that is 20 MB or smaller.",
        )

    temp_root.mkdir(parents=True, exist_ok=True, mode=0o700)
    os.chmod(temp_root, 0o700)
    with TemporaryDirectory(prefix="talent-lens-upload-", dir=temp_root) as temp:
        upload_path = Path(temp) / "upload.pdf"
        upload_path.write_bytes(data)
        os.chmod(upload_path, 0o600)

        try:
            reader = PdfReader(upload_path)
            if reader.is_encrypted:
                raise _pdf_error(
                    status_code=422,
                    code="encrypted_pdf",
                    message="Encrypted PDFs are not supported.",
                )

            page_count = len(reader.pages)
            if page_count > MAX_PDF_PAGES:
                raise _pdf_error(
                    status_code=422,
                    code="pdf_too_long",
                    message="Choose a PDF with 200 pages or fewer.",
                )

            documents = [
                Document(
                    content=(page.extract_text() or "").strip(),
                    meta={
                        "filename": safe_filename,
                        "page_number": page_number,
                    },
                )
                for page_number, page in enumerate(reader.pages, start=1)
            ]
        except RagServiceError:
            raise
        except Exception as error:
            raise _pdf_error(
                status_code=400,
                code="invalid_pdf",
                message="The PDF could not be read.",
            ) from error

        if not any((document.content or "").strip() for document in documents):
            raise _pdf_error(
                status_code=422,
                code="image_only_pdf",
                message=(
                    "No searchable text was found. Upload a text-based PDF."
                ),
            )

        return documents


def _pdf_error(
    *, status_code: int, code: str, message: str
) -> RagServiceError:
    return RagServiceError(
        status_code=status_code,
        code=code,
        message=message,
        retryable=False,
    )
