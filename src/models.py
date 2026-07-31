"""Collection keys used in the in-memory store."""

# Collection keys used in the in-memory store — one per entity
ENTITY_KEYS: list[str] = [
    "users",
    "addresses",
    "categories",
    "products",
    "carts",
    "cart_items",
    "orders",
    "order_items",
    "password_reset_tokens",
    "refresh_tokens",
]