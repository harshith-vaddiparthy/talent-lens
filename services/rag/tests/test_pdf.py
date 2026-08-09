from __future__ import annotations

from io import BytesIO
from pathlib import Path

import pytest
from fpdf import FPDF
from haystack import Document
from pypdf import PdfWriter

from talent_lens_rag.errors import RagServiceError
from talent_lens_rag.pdf import MAX_PDF_BYTES, validate_and_extract_pdf


def text_pdf(*pages: str) -> bytes:
    pdf = FPDF()
    for page in pages:
        pdf.add_page()
        pdf.set_font("Helvetica", size=12)
        pdf.multi_cell(0, 8, page)
    return bytes(pdf.output())


def blank_pdf(*, page_count: int = 1, encrypted: bool = False) -> bytes:
    output = BytesIO()
    writer = PdfWriter()
    for _ in range(page_count):
        writer.add_blank_page(width=612, height=792)
    if encrypted:
        writer.encrypt("private")
    writer.write(output)
    return output.getvalue()


def extract(data: bytes, temp_root: Path) -> list[Document]:
    return validate_and_extract_pdf(
        filename="handbook.pdf",
        content_type="application/pdf",
        data=data,
        temp_root=temp_root,
    )


def assert_error_code(
    expected_code: str,
    *,
    filename: str,
    content_type: str,
    data: bytes,
    temp_root: Path,
) -> None:
    with pytest.raises(RagServiceError) as captured:
        validate_and_extract_pdf(
            filename=filename,
            content_type=content_type,
            data=data,
            temp_root=temp_root,
        )
    assert captured.value.code == expected_code
    assert list(temp_root.iterdir()) == []


def test_valid_pdf_returns_one_document_per_page_with_page_metadata(
    tmp_path: Path,
) -> None:
    documents = extract(
        text_pdf("Paid leave policy", "Manager responsibilities"),
        tmp_path,
    )

    assert len(documents) == 2
    assert all(isinstance(document, Document) for document in documents)
    assert [document.meta["page_number"] for document in documents] == [1, 2]
    assert [document.meta["filename"] for document in documents] == [
        "handbook.pdf",
        "handbook.pdf",
    ]
    assert "Paid leave policy" in documents[0].content
    assert "Manager responsibilities" in documents[1].content
    assert list(tmp_path.iterdir()) == []


def test_client_paths_are_removed_from_the_stored_filename(
    tmp_path: Path,
) -> None:
    documents = validate_and_extract_pdf(
        filename="C:\\fakepath\\handbook.pdf",
        content_type="application/pdf",
        data=text_pdf("Policy"),
        temp_root=tmp_path,
    )

    assert documents[0].meta["filename"] == "handbook.pdf"


@pytest.mark.parametrize(
    ("filename", "content_type"),
    [
        ("handbook.txt", "application/pdf"),
        ("handbook.pdf", "text/plain"),
    ],
)
def test_wrong_extension_or_mime_is_rejected(
    filename: str,
    content_type: str,
    tmp_path: Path,
) -> None:
    assert_error_code(
        "invalid_pdf",
        filename=filename,
        content_type=content_type,
        data=text_pdf("Policy"),
        temp_root=tmp_path,
    )


def test_missing_pdf_signature_is_rejected(tmp_path: Path) -> None:
    assert_error_code(
        "invalid_pdf",
        filename="handbook.pdf",
        content_type="application/pdf",
        data=b"This is not a PDF.",
        temp_root=tmp_path,
    )


def test_pdf_over_20_mb_is_rejected_before_parsing(tmp_path: Path) -> None:
    assert_error_code(
        "pdf_too_large",
        filename="handbook.pdf",
        content_type="application/pdf",
        data=b"%PDF-" + b"0" * (MAX_PDF_BYTES - 4),
        temp_root=tmp_path,
    )


def test_encrypted_pdf_is_rejected(tmp_path: Path) -> None:
    assert_error_code(
        "encrypted_pdf",
        filename="handbook.pdf",
        content_type="application/pdf",
        data=blank_pdf(encrypted=True),
        temp_root=tmp_path,
    )


def test_pdf_over_200_pages_is_rejected(tmp_path: Path) -> None:
    assert_error_code(
        "pdf_too_long",
        filename="handbook.pdf",
        content_type="application/pdf",
        data=blank_pdf(page_count=201),
        temp_root=tmp_path,
    )


def test_pdf_without_extractable_text_is_rejected(tmp_path: Path) -> None:
    assert_error_code(
        "image_only_pdf",
        filename="handbook.pdf",
        content_type="application/pdf",
        data=blank_pdf(),
        temp_root=tmp_path,
    )


def test_temporary_upload_is_removed_when_parser_fails(
    tmp_path: Path,
) -> None:
    assert_error_code(
        "invalid_pdf",
        filename="broken.pdf",
        content_type="application/pdf",
        data=b"%PDF-this-is-corrupt",
        temp_root=tmp_path,
    )
