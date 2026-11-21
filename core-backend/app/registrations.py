import base64
import hashlib
import hmac
import json
import uuid
from datetime import date, datetime, timedelta, timezone
from typing import Annotated, Any, Literal

from cryptography.fernet import Fernet
from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, ConfigDict, EmailStr, Field, field_validator, model_validator

from app.config import get_settings
from app.database import get_database

router = APIRouter(prefix="/api/v1/registrations", tags=["registrations"])
CONSENT_VERSION = "registration-v1"


class RegistrationRequest(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)

    full_name_english: str = Field(min_length=2, max_length=100)
    full_name_bangla: str = Field(min_length=2, max_length=100)
    date_of_birth: date
    gender: Literal["female", "male", "other"]
    division: str = Field(min_length=2, max_length=40)
    district: str = Field(min_length=2, max_length=50)
    area: str = Field(min_length=2, max_length=80)
    mobile: str = Field(min_length=11, max_length=17)
    email: EmailStr | None = None
    privacy_consent: Literal[True]

    @field_validator("mobile")
    @classmethod
    def normalize_bangladesh_mobile(cls, value: str) -> str:
        normalized = "".join(character for character in value if character not in " -()")
        if normalized.startswith("00880"):
            normalized = f"+{normalized[2:]}"
        elif normalized.startswith("880"):
            normalized = f"+{normalized}"
        if normalized.startswith("01") and len(normalized) == 11:
            normalized = f"+88{normalized}"
        if not normalized.startswith("+8801") or len(normalized) != 14:
            raise ValueError("Enter a valid Bangladesh mobile number.")
        if normalized[5] not in "3456789" or not normalized[6:].isascii() or not normalized[6:].isdigit():
            raise ValueError("Enter a valid Bangladesh mobile number.")
        return normalized

    @model_validator(mode="after")
    def reject_future_birth_date(self) -> "RegistrationRequest":
        if self.date_of_birth > datetime.now(timezone.utc).date():
            raise ValueError("Date of birth cannot be in the future.")
        return self


class RegistrationAcknowledgement(BaseModel):
    registration_id: str
    status: Literal["pending_phone_verification"]
    expires_at: datetime
    message: str


def _cipher_and_lookup_key() -> tuple[Fernet, bytes]:
    encoded_key = get_settings().registration_encryption_key
    try:
        key_bytes = base64.urlsafe_b64decode(encoded_key.encode("ascii"))
        cipher = Fernet(encoded_key.encode("ascii"))
    except (ValueError, UnicodeEncodeError) as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Registration storage encryption is not configured.",
        ) from exc
    if len(key_bytes) != 32:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Registration storage encryption is not configured.",
        )
    lookup_key = hmac.new(key_bytes, b"govai-phone-lookup-v1", hashlib.sha256).digest()
    return cipher, lookup_key


def _encrypt_personal_data(cipher: Fernet, payload: RegistrationRequest) -> str:
    serialized = payload.model_dump(mode="json", exclude={"privacy_consent"})
    return cipher.encrypt(
        json.dumps(serialized, ensure_ascii=False, separators=(",", ":")).encode("utf-8")
    ).decode("ascii")


@router.post(
    "",
    response_model=RegistrationAcknowledgement,
    status_code=status.HTTP_202_ACCEPTED,
    summary="Start account registration",
)
async def start_registration(
    payload: RegistrationRequest,
    database: Annotated[Any, Depends(get_database)],
) -> RegistrationAcknowledgement:
    settings = get_settings()
    if not settings.registration_enabled:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Registration is only available through a supported application flow.",
        )

    cipher, lookup_key = _cipher_and_lookup_key()
    registration_id = str(uuid.uuid4())
    created_at = datetime.now(timezone.utc)
    expires_at = created_at + timedelta(hours=settings.registration_pending_ttl_hours)
    phone_lookup = hmac.new(
        lookup_key,
        payload.mobile.encode("ascii"),
        hashlib.sha256,
    ).hexdigest()

    document = {
        "_id": registration_id,
        "status": "pending_phone_verification",
        "schema_version": 1,
        "privacy_consent": True,
        "consent_version": CONSENT_VERSION,
        "consent_at": created_at,
        "created_at": created_at,
        "expires_at": expires_at,
        "phone_lookup": phone_lookup,
        "personal_data_encrypted": _encrypt_personal_data(cipher, payload),
    }

    await database["pending_registrations"].insert_one(document)
    return RegistrationAcknowledgement(
        registration_id=registration_id,
        status="pending_phone_verification",
        expires_at=expires_at,
        message=(
            "Registration details were encrypted and saved temporarily. "
            "The phone number is not verified; no active account was created."
        ),
    )
