"""Core business logic and data operations."""
import uuid
from datetime import datetime
from typing import Any, Optional

from src.schemas import ReviewCreateRequest


def _now() -> datetime:
    """Return current UTC datetime."""
    return datetime.utcnow()


def _compute_product_stats(store: dict[str, Any], product_id: str) -> dict:
    """Compute average rating and review count for a product."""
    reviews = [r for r in store["reviews"].values() if r["product_id"] == product_id]
    review_count = len(reviews)
    if review_count > 0:
        total_rating = sum(r["rating"] for r in reviews)
        average_rating = round(total_rating / review_count, 2)
    else:
        average_rating = None
    return {"average_rating": average_rating, "review_count": review_count}


def _get_primary_image_url(store: dict[str, Any], product_id: str) -> Optional[str]:
    """Get primary image URL for a product."""
    images = [i for i in store["product_images"].values() if i["product_id"] == product_id]
    if not images:
        return None
    images.sort(key=lambda x: (not x.get("is_primary", False), x.get("display_order", 0)))
    return images[0].get("image_url")


def _get_category_name(store: dict[str, Any], category_id: str) -> str:
    """Get category name by ID."""
    category = store["categories"].get(category_id)
    return category["name"] if category else "Unknown"


def _count_products_in_category(store: dict[str, Any], category_id: str) -> int:
    """Count products in a category."""
    return len([p for p in store["products"].values() if p["category_id"] == category_id])


# Category Functions
def list_categories(store: dict[str, Any]) -> dict:
    """List all categories with product counts."""
    categories = list(store["categories"].values())
    items = []
    for cat in categories:
        cat_with_count = dict(cat)
        cat_with_count["product_count"] = _count_products_in_category(store, cat["id"])
        items.append(cat_with_count)
    return {"items": items, "total": len(items)}


def get_category(store: dict[str, Any], category_id: str) -> Optional[dict]:
    """Get category by ID."""
    category = store["categories"].get(category_id)
    if not category:
        return None
    result = dict(category)
    result["product_count"] = _count_products_in_category(store, category_id)
    return result


# Product Functions
def list_products(
    store: dict[str, Any],
    search: Optional[str] = None,
    category_id: Optional[str] = None,
    min_price: Optional[float] = None,
    max_price: Optional[float] = None,
    min_rating: Optional[float] = None,
    in_stock: Optional[bool] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 12,
) -> dict:
    """List products with filtering, sorting, and pagination."""
    items = list(store["products"].values())
    
    # Enrich with computed fields first
    enriched_items = []
    for p in items:
        product = dict(p)
        stats = _compute_product_stats(store, product["id"])
        product["average_rating"] = stats["average_rating"]
        product["review_count"] = stats["review_count"]
        product["is_in_stock"] = product.get("stock_quantity", 0) > 0
        product["primary_image_url"] = _get_primary_image_url(store, product["id"])
        product["category_name"] = _get_category_name(store, product["category_id"])
        enriched_items.append(product)
    
    items = enriched_items
    
    # Search filter (name and short_description)
    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in str(i.get("name", "")).lower()
            or search_lower in str(i.get("short_description", "")).lower()
        ]
    
    # Category filter
    if category_id:
        items = [i for i in items if i.get("category_id") == category_id]
    
    # Price range filter (inclusive)
    if min_price is not None:
        items = [i for i in items if i.get("price", 0) >= min_price]
    if max_price is not None:
        items = [i for i in items if i.get("price", 0) <= max_price]
    
    # Minimum rating filter (excludes products with no reviews)
    if min_rating is not None:
        items = [
            i for i in items
            if i.get("average_rating") is not None and i["average_rating"] >= min_rating
        ]
    
    # In-stock filter
    if in_stock is True:
        items = [i for i in items if i.get("stock_quantity", 0) > 0]
    
    # Sort
    reverse = order == "desc"
    if sort_by == "average_rating":
        items.sort(key=lambda i: (i.get("average_rating") is None, i.get("average_rating") or 0), reverse=reverse)
    else:
        items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    total_pages = (total + page_size - 1) // page_size if total > 0 else 0
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": total_pages,
    }


def get_product(store: dict[str, Any], product_id: str) -> Optional[dict]:
    """Get full product details including images and variants."""
    product = store["products"].get(product_id)
    if not product:
        return None
    
    result = dict(product)
    
    # Add computed fields
    stats = _compute_product_stats(store, product_id)
    result["average_rating"] = stats["average_rating"]
    result["review_count"] = stats["review_count"]
    result["is_in_stock"] = result.get("stock_quantity", 0) > 0
    result["category_name"] = _get_category_name(store, result["category_id"])
    
    # Get images sorted by display_order
    images = [i for i in store["product_images"].values() if i["product_id"] == product_id]
    images.sort(key=lambda x: x.get("display_order", 0))
    result["images"] = images
    
    # Get available variants
    variants = [
        v for v in store["product_variants"].values()
        if v["product_id"] == product_id
    ]
    # Add is_available computed field
    for variant in variants:
        variant["is_available"] = variant.get("stock_quantity", 0) > 0
    result["variants"] = [v for v in variants if v["is_available"]]
    
    return result


def get_related_products(store: dict[str, Any], product_id: str, limit: int = 4) -> Optional[dict]:
    """Get related products in the same category."""
    product = store["products"].get(product_id)
    if not product:
        return None
    
    category_id = product["category_id"]
    
    # Get products in same category, excluding current product
    items = [
        p for p in store["products"].values()
        if p["category_id"] == category_id and p["id"] != product_id
    ]
    
    # Enrich with computed fields
    enriched_items = []
    for p in items:
        prod = dict(p)
        stats = _compute_product_stats(store, prod["id"])
        prod["average_rating"] = stats["average_rating"]
        prod["review_count"] = stats["review_count"]
        prod["is_in_stock"] = prod.get("stock_quantity", 0) > 0
        prod["primary_image_url"] = _get_primary_image_url(store, prod["id"])
        prod["category_name"] = _get_category_name(store, prod["category_id"])
        enriched_items.append(prod)
    
    # Sort by average_rating descending (nulls last)
    enriched_items.sort(
        key=lambda i: (i.get("average_rating") is None, -(i.get("average_rating") or 0))
    )
    
    return {"items": enriched_items[:limit]}


# Review Functions
def list_product_reviews(
    store: dict[str, Any],
    product_id: str,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 10,
) -> Optional[dict]:
    """List reviews for a product."""
    # Verify product exists
    if product_id not in store["products"]:
        return None
    
    items = [r for r in store["reviews"].values() if r["product_id"] == product_id]
    
    # Sort
    reverse = order == "desc"
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    total_pages = (total + page_size - 1) // page_size if total > 0 else 0
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": total_pages,
    }


def create_review(store: dict[str, Any], product_id: str, data: ReviewCreateRequest) -> Optional[dict]:
    """Create a new review for a product."""
    # Verify product exists
    if product_id not in store["products"]:
        return None
    
    review_id = str(uuid.uuid4())
    now = _now()
    
    review = {
        "id": review_id,
        "product_id": product_id,
        "reviewer_name": data.reviewer_name,
        "reviewer_email": data.reviewer_email,
        "rating": data.rating,
        "title": data.title,
        "comment": data.comment,
        "helpful_count": 0,
        "is_verified_purchase": False,
        "created_at": now,
    }
    
    store["reviews"][review_id] = review
    return review


def mark_review_helpful(store: dict[str, Any], review_id: str) -> Optional[dict]:
    """Mark a review as helpful by incrementing helpful_count."""
    review = store["reviews"].get(review_id)
    if not review:
        return None
    
    review["helpful_count"] = review.get("helpful_count", 0) + 1
    return review


# Helper functions for creating entities
def create_category(store: dict[str, Any], data: dict) -> dict:
    """Create a new category."""
    category_id = str(uuid.uuid4())
    now = _now()
    
    category = {
        "id": category_id,
        "name": data["name"],
        "slug": data["slug"],
        "description": data.get("description"),
        "image_url": data.get("image_url"),
        "created_at": now,
        "updated_at": now,
    }
    
    store["categories"][category_id] = category
    return category


def create_product(store: dict[str, Any], data: dict) -> dict:
    """Create a new product."""
    product_id = str(uuid.uuid4())
    now = _now()
    
    product = {
        "id": product_id,
        "sku": data["sku"],
        "name": data["name"],
        "slug": data["slug"],
        "short_description": data.get("short_description"),
        "full_description": data.get("full_description"),
        "price": data["price"],
        "sale_price": data.get("sale_price"),
        "currency": data.get("currency", "USD"),
        "category_id": data["category_id"],
        "stock_quantity": data.get("stock_quantity", 0),
        "specifications": data.get("specifications"),
        "created_at": now,
        "updated_at": now,
    }
    
    store["products"][product_id] = product
    return product


def create_product_image(store: dict[str, Any], data: dict) -> dict:
    """Create a new product image."""
    image_id = str(uuid.uuid4())
    
    image = {
        "id": image_id,
        "product_id": data["product_id"],
        "image_url": data["image_url"],
        "alt_text": data.get("alt_text"),
        "display_order": data.get("display_order", 0),
        "is_primary": data.get("is_primary", False),
    }
    
    store["product_images"][image_id] = image
    return image


def create_product_variant(store: dict[str, Any], data: dict) -> dict:
    """Create a new product variant."""
    variant_id = str(uuid.uuid4())
    
    variant = {
        "id": variant_id,
        "product_id": data["product_id"],
        "sku": data["sku"],
        "name": data["name"],
        "variant_type": data["variant_type"],
        "variant_value": data["variant_value"],
        "price_adjustment": data.get("price_adjustment", 0),
        "stock_quantity": data.get("stock_quantity", 0),
    }
    
    store["product_variants"][variant_id] = variant
    return variant


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    from src.database import get_store
    
    store = get_store()
    
    # Check if already seeded
    if store.get("categories"):
        return
    
    # Create categories
    cat_electronics = create_category(store, {
        "name": "Electronics",
        "slug": "electronics",
        "description": "Latest gadgets and electronic devices",
        "image_url": "https://example.com/images/electronics.jpg",
    })
    
    cat_clothing = create_category(store, {
        "name": "Clothing",
        "slug": "clothing",
        "description": "Fashion apparel for all occasions",
        "image_url": "https://example.com/images/clothing.jpg",
    })
    
    cat_home = create_category(store, {
        "name": "Home & Garden",
        "slug": "home-garden",
        "description": "Everything for your home and garden",
        "image_url": "https://example.com/images/home-garden.jpg",
    })
    
    cat_sports = create_category(store, {
        "name": "Sports & Outdoors",
        "slug": "sports-outdoors",
        "description": "Equipment for sports and outdoor activities",
        "image_url": "https://example.com/images/sports.jpg",
    })
    
    # Create products
    prod_laptop = create_product(store, {
        "sku": "ELEC-LAP-001",
        "name": "ProBook Laptop 15",
        "slug": "probook-laptop-15",
        "short_description": "Powerful 15-inch laptop for professionals",
        "full_description": "The ProBook Laptop 15 features a stunning 15.6-inch display, 16GB RAM, 512GB SSD, and the latest Intel processor. Perfect for work and entertainment.",
        "price": 1299.99,
        "sale_price": 1149.99,
        "currency": "USD",
        "category_id": cat_electronics["id"],
        "stock_quantity": 25,
        "specifications": {"processor": "Intel i7-12700H", "ram": "16GB DDR5", "storage": "512GB NVMe SSD", "display": "15.6\" FHD IPS"},
    })
    
    prod_headphones = create_product(store, {
        "sku": "ELEC-HEAD-002",
        "name": "SoundMax Pro Headphones",
        "slug": "soundmax-pro-headphones",
        "short_description": "Premium wireless noise-canceling headphones",
        "full_description": "Experience crystal-clear audio with active noise cancellation, 30-hour battery life, and premium comfort padding.",
        "price": 349.99,
        "currency": "USD",
        "category_id": cat_electronics["id"],
        "stock_quantity": 50,
        "specifications": {"driver_size": "40mm", "battery_life": "30 hours", "connectivity": "Bluetooth 5.2", "noise_cancellation": "Active"},
    })
    
    prod_tshirt = create_product(store, {
        "sku": "CLTH-TSH-001",
        "name": "Classic Cotton T-Shirt",
        "slug": "classic-cotton-tshirt",
        "short_description": "Comfortable 100% organic cotton t-shirt",
        "full_description": "Our classic t-shirt is made from 100% organic cotton for ultimate comfort. Pre-shrunk and machine washable.",
        "price": 29.99,
        "sale_price": 24.99,
        "currency": "USD",
        "category_id": cat_clothing["id"],
        "stock_quantity": 200,
        "specifications": {"material": "100% Organic Cotton", "care": "Machine Washable", "fit": "Regular"},
    })
    
    prod_planter = create_product(store, {
        "sku": "HOME-PLT-001",
        "name": "Ceramic Indoor Planter Set",
        "slug": "ceramic-indoor-planter-set",
        "short_description": "Set of 3 elegant ceramic planters",
        "full_description": "Beautify your home with this set of 3 ceramic planters in varying sizes. Includes drainage holes and saucers.",
        "price": 59.99,
        "currency": "USD",
        "category_id": cat_home["id"],
        "stock_quantity": 35,
        "specifications": {"sizes": "Small, Medium, Large", "material": "Ceramic", "includes": "3 planters, 3 saucers"},
    })
    
    prod_yoga_mat = create_product(store, {
        "sku": "SPRT-YOG-001",
        "name": "Premium Yoga Mat",
        "slug": "premium-yoga-mat",
        "short_description": "Non-slip eco-friendly yoga mat",
        "full_description": "6mm thick yoga mat with superior grip and cushioning. Made from eco-friendly TPE material.",
        "price": 45.99,
        "currency": "USD",
        "category_id": cat_sports["id"],
        "stock_quantity": 0,
        "specifications": {"thickness": "6mm", "material": "TPE", "dimensions": "72\" x 24\""},
    })
    
    # Create product images
    create_product_image(store, {
        "product_id": prod_laptop["id"],
        "image_url": "https://example.com/images/probook-laptop-main.jpg",
        "alt_text": "ProBook Laptop 15 front view",
        "display_order": 0,
        "is_primary": True,
    })
    create_product_image(store, {
        "product_id": prod_laptop["id"],
        "image_url": "https://example.com/images/probook-laptop-side.jpg",
        "alt_text": "ProBook Laptop 15 side view",
        "display_order": 1,
        "is_primary": False,
    })
    
    create_product_image(store, {
        "product_id": prod_headphones["id"],
        "image_url": "https://example.com/images/soundmax-pro-main.jpg",
        "alt_text": "SoundMax Pro Headphones",
        "display_order": 0,
        "is_primary": True,
    })
    
    create_product_image(store, {
        "product_id": prod_tshirt["id"],
        "image_url": "https://example.com/images/classic-tshirt-main.jpg",
        "alt_text": "Classic Cotton T-Shirt",
        "display_order": 0,
        "is_primary": True,
    })
    
    create_product_image(store, {
        "product_id": prod_planter["id"],
        "image_url": "https://example.com/images/ceramic-planter-main.jpg",
        "alt_text": "Ceramic Indoor Planter Set",
        "display_order": 0,
        "is_primary": True,
    })
    
    create_product_image(store, {
        "product_id": prod_yoga_mat["id"],
        "image_url": "https://example.com/images/yoga-mat-main.jpg",
        "alt_text": "Premium Yoga Mat",
        "display_order": 0,
        "is_primary": True,
    })
    
    # Create product variants
    create_product_variant(store, {
        "product_id": prod_tshirt["id"],
        "sku": "CLTH-TSH-001-S-BLK",
        "name": "Small Black",
        "variant_type": "size",
        "variant_value": "S",
        "price_adjustment": 0,
        "stock_quantity": 50,
    })
    create_product_variant(store, {
        "product_id": prod_tshirt["id"],
        "sku": "CLTH-TSH-001-M-BLK",
        "name": "Medium Black",
        "variant_type": "size",
        "variant_value": "M",
        "price_adjustment": 0,
        "stock_quantity": 75,
    })
    create_product_variant(store, {
        "product_id": prod_tshirt["id"],
        "sku": "CLTH-TSH-001-L-BLK",
        "name": "Large Black",
        "variant_type": "size",
        "variant_value": "L",
        "price_adjustment": 0,
        "stock_quantity": 75,
    })
    create_product_variant(store, {
        "product_id": prod_tshirt["id"],
        "sku": "CLTH-TSH-001-M-WHT",
        "name": "Medium White",
        "variant_type": "color",
        "variant_value": "White",
        "price_adjustment": 0,
        "stock_quantity": 0,
    })
    
    create_product_variant(store, {
        "product_id": prod_headphones["id"],
        "sku": "ELEC-HEAD-002-BLK",
        "name": "Black",
        "variant_type": "color",
        "variant_value": "Black",
        "price_adjustment": 0,
        "stock_quantity": 30,
    })
    create_product_variant(store, {
        "product_id": prod_headphones["id"],
        "sku": "ELEC-HEAD-002-SLV",
        "name": "Silver",
        "variant_type": "color",
        "variant_value": "Silver",
        "price_adjustment": 20,
        "stock_quantity": 20,
    })
    
    # Create reviews
    review_data = ReviewCreateRequest(
        reviewer_name="John Smith",
        reviewer_email="john.smith@email.com",
        rating=5,
        title="Excellent laptop!",
        comment="This laptop exceeded my expectations. Fast, lightweight, and the battery lasts all day. Highly recommend for professionals.",
    )
    create_review(store, prod_laptop["id"], review_data)
    
    review_data = ReviewCreateRequest(
        reviewer_name="Sarah Johnson",
        reviewer_email="sarah.j@email.com",
        rating=4,
        title="Great value",
        comment="Good laptop for the price. Only minor complaint is the webcam quality could be better.",
    )
    create_review(store, prod_laptop["id"], review_data)
    
    review_data = ReviewCreateRequest(
        reviewer_name="Michael Chen",
        reviewer_email="m.chen@email.com",
        rating=5,
        title="Best headphones I've owned",
        comment="The noise cancellation is incredible. Perfect for working from home and traveling. Sound quality is superb.",
    )
    create_review(store, prod_headphones["id"], review_data)
    
    review_data = ReviewCreateRequest(
        reviewer_name="Emily Davis",
        reviewer_email="emily.d@email.com",
        rating=5,
        title="Super comfortable!",
        comment="These t-shirts are so soft and comfortable. I've already ordered more in different colors.",
    )
    create_review(store, prod_tshirt["id"], review_data)
    
    review_data = ReviewCreateRequest(
        reviewer_name="Robert Wilson",
        reviewer_email="r.wilson@email.com",
        rating=4,
        title="Beautiful planters",
        comment="These planters look great in my living room. Well made and the drainage system works perfectly.",
    )
    create_review(store, prod_planter["id"], review_data)