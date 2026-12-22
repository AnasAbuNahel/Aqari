"""Photo uploads: decode with Pillow, cap the size, and re-encode to WebP.

Re-encoding drops EXIF metadata (including GPS coordinates of the photographer's
phone) and neutralises files that only pretend to be images.
"""

from __future__ import annotations

import io

from django.conf import settings
from django.core.files.base import ContentFile
from PIL import Image, ImageOps, UnidentifiedImageError
from rest_framework.exceptions import ValidationError

ALLOWED_FORMATS = {"JPEG", "PNG", "WEBP"}
MAX_EDGE = 2000
MAX_PIXELS = 40_000_000  # refuse decompression bombs before decoding
WEBP_QUALITY = 82


def process_upload(upload) -> tuple[ContentFile, int, int]:
    if upload.size > settings.MAX_UPLOAD_BYTES:
        raise ValidationError({"image": "Photos must be 8 MB or smaller."})
    try:
        probe = Image.open(upload)
        if probe.format not in ALLOWED_FORMATS:
            raise ValidationError({"image": "Upload a JPEG, PNG or WebP photo."})
        if probe.width * probe.height > MAX_PIXELS:
            raise ValidationError({"image": "This photo's resolution is too large."})
        probe.verify()
        upload.seek(0)
        img = ImageOps.exif_transpose(Image.open(upload))  # keep orientation, then drop EXIF
    except (UnidentifiedImageError, OSError, Image.DecompressionBombError) as exc:
        raise ValidationError({"image": "This file isn't a valid image."}) from exc
    img = img.convert("RGB")
    img.thumbnail((MAX_EDGE, MAX_EDGE))
    out = io.BytesIO()
    img.save(out, "WEBP", quality=WEBP_QUALITY, method=4)
    return ContentFile(out.getvalue(), name="photo.webp"), img.width, img.height
