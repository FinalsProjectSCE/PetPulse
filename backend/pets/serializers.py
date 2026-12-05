import base64 #turns bytes into text (to send images as text)
import io   
from datetime import date, timedelta
from decimal import Decimal

from PIL import Image, ImageOps, UnidentifiedImageError #Image Library.
from django.db import transaction
from django.utils import timezone
from rest_framework import serializers

from weights.models import WeightEntry, validate_weight

from .access import OWNER
from .models import Pet

MAX_AGE = timedelta(days=round(50 * 365.25)) #Max age of 50 years.
MAX_UPLOAD_BYTES = 5 * 1024 * 1024          #5MB
MAX_PIXELS = 40_000_000  # 40 megapixels;
TOO_MANY_PIXELS = "Photo is too large. Use one under 40 megapixels."
ALLOWED_FORMATS = {"JPEG", "PNG", "WEBP"}
PHOTO_SIZE = (512, 512) #max width, height.


def process_photo(upload, size=PHOTO_SIZE, max_bytes=MAX_UPLOAD_BYTES) -> bytes:
    """Validate an uploaded image and re-encode it as a JPEG no larger than `size`, with no EXIF (no GPS location).

    `max_bytes` lets medical documents (PET-7) take larger scans; pet and symptom photos keep 5 MB.
    """
    
    #to check what is uploaded is a file (an image is considered a file), if someone sent plaintext we reject.
    if not hasattr(upload, "read"):
        raise serializers.ValidationError("Upload a JPEG, PNG or WebP image file.")

    #Size check before opening the image.
    if upload.size > max_bytes:
        raise serializers.ValidationError(f"Photo must be {max_bytes // (1024 * 1024)} MB or smaller.")
    
    try:

        img = Image.open(upload)
        if img.format not in ALLOWED_FORMATS:
            raise serializers.ValidationError("Upload a JPEG, PNG or WebP image file.")
        if img.width * img.height > MAX_PIXELS:
            raise serializers.ValidationError(TOO_MANY_PIXELS)
        img = ImageOps.exif_transpose(img)  # keep phone photos upright once EXIF is gone
        img.thumbnail(size)

        #can't story transparent images in JPEG, so if image is one, create a white background and paste the image on top.
        if img.mode in ("RGBA", "LA", "P"):
            rgba = img.convert("RGBA")
            img = Image.new("RGB", rgba.size, (255, 255, 255))
            img.paste(rgba, mask=rgba.getchannel("A"))
        else:
            img = img.convert("RGB")

        #save image in buffer, then extract the bytes usin getvalue() attr.
        out = io.BytesIO()
        img.save(out, "JPEG", quality=82, optimize=True)
        return out.getvalue()
    except (UnidentifiedImageError, OSError, ValueError, Image.DecompressionBombError) as exc:
        raise serializers.ValidationError("Upload a JPEG, PNG or WebP image file.") from exc


class PhotoField(serializers.Field):
    """Accepts an uploaded image file; returns the stored JPEG as a data URL.

    A data URL, because an <img> tag can't send the Bearer token a photo endpoint would need.
    """

    #JSON -> Photo
    def to_internal_value(self, data) -> bytes:
        """Turns an uploaded file into small JPEG bytes (see process_photo)."""
        return process_photo(data)

    #Phto -> JSON
    def to_representation(self, value) -> str:
        """Turns the stored JPEG bytes into a data URL an <img> tag can show directly."""
        return "data:image/jpeg;base64," + base64.b64encode(bytes(value)).decode("ascii")



class PetSerializer(serializers.ModelSerializer):
    """Turns a pet into JSON and validates the add/edit form, including the optional photo."""

    photo = PhotoField(required=False)
    # The latest measurement (annotated by accessible_pets). Sent only when adding a pet: it becomes the first one.
    weight_kg = serializers.DecimalField(max_digits=5, decimal_places=2, required=False, allow_null=True)
    remove_photo = serializers.BooleanField(write_only=True, required=False, default=False)
    # PET-16: OWNER, EDIT or VIEW (annotated by accessible_pets), and whose pet it is (shown to vets).
    my_access = serializers.CharField(read_only=True)
    owner_name = serializers.SerializerMethodField()

    class Meta:
        model = Pet
        fields = [
            "id", "name", "species", "breed", "birth_date", "birth_date_is_estimate",
            "weight_kg", "photo", "remove_photo", "my_access", "owner_name", "created_at", "updated_at",
        ]

        #can't be changed by client
        read_only_fields = ["id", "created_at", "updated_at"]

    def get_owner_name(self, pet: Pet) -> str:
        """The owner's full name, or their username when they haven't set one."""
        return pet.owner.get_full_name() or pet.owner.username

    def save(self, **kwargs):
        """Handles the "remove photo" checkbox by clearing the stored photo."""
        if self.validated_data.pop("remove_photo", False):
            kwargs["photo"] = None
        return super().save(**kwargs)


    def validate_birth_date(self, value: date) -> date:
        """
        ever method starts with validate runs automatically for that field in Rest framework.
        Refuses birth dates in the future or more than 50 years ago.
        """
        today = date.today()
        if value > today:
            raise serializers.ValidationError("Birth date can't be in the future.")
        if value < today - MAX_AGE:
            raise serializers.ValidationError("Birth date can't be more than 50 years ago.")
        return value

    def validate_weight_kg(self, value: Decimal) -> Decimal:
        """Refuses weights of 0 or less, or over 200 kg (same rule as a measurement)."""
        return value if value is None else validate_weight(value)

    def validate(self, attrs):
        """A new pet needs its first weight; an existing pet's weight changes only in the Weight section."""
        if self.instance is not None and "weight_kg" in attrs:
            raise serializers.ValidationError(
                {"weight_kg": "Add a new measurement in the Weight section to change the weight."}
            )
        if self.instance is None and attrs.get("weight_kg") is None:
            raise serializers.ValidationError({"weight_kg": "Enter the pet's weight."})
        return attrs

    def create(self, validated_data):
        """Saves the pet and its first weight measurement (dated today) together, or neither."""
        weight = validated_data.pop("weight_kg")
        with transaction.atomic():
            pet = super().create(validated_data)
            WeightEntry.objects.create(
                pet=pet, measured_on=timezone.localdate(), weight_kg=weight, created_by=pet.owner
            )
        pet.weight_kg = weight
        pet.my_access = OWNER  # the creator owns it (accessible_pets would say the same)
        return pet
