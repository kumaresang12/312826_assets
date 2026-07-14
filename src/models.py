# Collection keys used in the in-memory store — one per entity
ENTITY_KEYS: list[str] = [
    "users",
    "programs", 
    "email_verification_tokens",
    "phone_otps",
    "password_reset_tokens",
    "audit_logs"
]