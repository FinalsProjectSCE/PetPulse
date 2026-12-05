"""PET-7 (AC2): checks an uploaded document and decides what it is from its content, never its name."""

from rest_framework import serializers

from pets.serializers import TOO_MANY_PIXELS, process_photo

MAX_DOCUMENT_BYTES = 10 * 1024 * 1024  # 10 MB: a multi-page scanned PDF or a sharp phone photo
DOCUMENT_PHOTO_SIZE = (2400, 2400)  # large enough to read the small print on a lab result
PDF_MAGIC = b"%PDF-"

NOT_A_FILE = "Choose a PDF or a photo of the document."
TOO_LARGE = "The file must be 10 MB or smaller."
WRONG_TYPE = "Upload a PDF, or a JPEG, PNG or WebP photo."


def read_document(upload) -> tuple[str, str, bytes]:
    """Returns (kind, content_type, data): a PDF as it is, or a photo cleaned into an upright JPEG without EXIF."""
    if not hasattr(upload, "read"):
        raise serializers.ValidationError(NOT_A_FILE)
    if upload.size > MAX_DOCUMENT_BYTES:
        raise serializers.ValidationError(TOO_LARGE)

    head = upload.read(len(PDF_MAGIC))
    upload.seek(0)
    if head == PDF_MAGIC:
        return "PDF", "application/pdf", upload.read()

    try:
        return "IMAGE", "image/jpeg", process_photo(upload, size=DOCUMENT_PHOTO_SIZE, max_bytes=MAX_DOCUMENT_BYTES)
    except serializers.ValidationError as exc:
        if TOO_MANY_PIXELS in exc.detail:  # a real photo, just too big: say so, not "wrong type"
            raise
        raise serializers.ValidationError(WRONG_TYPE) from exc
