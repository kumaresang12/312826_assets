"""Category routes."""
import uuid
from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException

from src.schemas.categories import (
    CategoryCreate,
    CategoryPatch,
    CategoryOut,
    SubCategoryCreate,
    SubCategoryPatch,
    SubCategoryOut,
)
from src.store.store import InMemoryStore, get_store
from src.store.models import Category, SubCategory, User
from src.dependencies.auth import get_current_user, require_roles

router = APIRouter(prefix="/categories", tags=["categories"])


def category_to_out(category: Category) -> CategoryOut:
    """Convert a Category model to CategoryOut schema."""
    sub_categories = [
        SubCategoryOut(
            id=sub.id,
            categoryId=sub.category_id,
            name=sub.name,
            isDeleted=sub.is_deleted,
            createdAt=sub.created_at
        )
        for sub in category.sub_categories.values()
        if not sub.is_deleted
    ]
    
    return CategoryOut(
        id=category.id,
        name=category.name,
        description=category.description,
        isDeleted=category.is_deleted,
        createdAt=category.created_at,
        subCategories=sub_categories
    )


@router.get("", response_model=list[CategoryOut])
async def list_categories(
    user: User = Depends(get_current_user),
    store: InMemoryStore = Depends(get_store)
) -> list[CategoryOut]:
    """List all active categories with subcategories."""
    categories = [
        c for c in store.categories.values() if not c.is_deleted
    ]
    categories.sort(key=lambda c: c.name)
    return [category_to_out(c) for c in categories]


@router.post("", response_model=CategoryOut, status_code=201)
async def create_category(
    body: CategoryCreate,
    user: User = Depends(require_roles("Admin")),
    store: InMemoryStore = Depends(get_store)
) -> CategoryOut:
    """Create a new category (Admin only)."""
    # Check for duplicate name
    for cat in store.categories.values():
        if cat.name.lower() == body.name.lower() and not cat.is_deleted:
            raise HTTPException(status_code=400, detail="Category name already exists")
    
    category_id = str(uuid.uuid4())
    category = Category(
        id=category_id,
        name=body.name,
        description=body.description,
        created_at=datetime.utcnow()
    )
    store.categories[category_id] = category
    
    return category_to_out(category)


@router.patch("/{category_id}", response_model=CategoryOut)
async def update_category(
    category_id: str,
    body: CategoryPatch,
    user: User = Depends(require_roles("Admin")),
    store: InMemoryStore = Depends(get_store)
) -> CategoryOut:
    """Update a category (Admin only)."""
    category = store.categories.get(category_id)
    if not category or category.is_deleted:
        raise HTTPException(status_code=404, detail="Category not found")
    
    # Check for duplicate name
    if body.name:
        for cat in store.categories.values():
            if cat.id != category_id and cat.name.lower() == body.name.lower() and not cat.is_deleted:
                raise HTTPException(status_code=400, detail="Category name already exists")
        category.name = body.name
    
    if body.description is not None:
        category.description = body.description
    
    return category_to_out(category)


@router.delete("/{category_id}")
async def delete_category(
    category_id: str,
    user: User = Depends(require_roles("Admin")),
    store: InMemoryStore = Depends(get_store)
) -> dict:
    """Soft-delete a category (Admin only)."""
    category = store.categories.get(category_id)
    if not category or category.is_deleted:
        raise HTTPException(status_code=404, detail="Category not found")
    
    # Soft-delete the category
    category.is_deleted = True
    
    # Soft-delete all subcategories
    for sub in category.sub_categories.values():
        sub.is_deleted = True
    
    return {"message": "Category deleted"}


# Subcategory routes

@router.post("/{category_id}/subcategories", response_model=SubCategoryOut, status_code=201)
async def create_subcategory(
    category_id: str,
    body: SubCategoryCreate,
    user: User = Depends(require_roles("Admin")),
    store: InMemoryStore = Depends(get_store)
) -> SubCategoryOut:
    """Create a new subcategory (Admin only)."""
    category = store.categories.get(category_id)
    if not category or category.is_deleted:
        raise HTTPException(status_code=404, detail="Category not found")
    
    # Check for duplicate name within category
    for sub in category.sub_categories.values():
        if sub.name.lower() == body.name.lower() and not sub.is_deleted:
            raise HTTPException(status_code=400, detail="Subcategory name already exists")
    
    sub_id = str(uuid.uuid4())
    subcategory = SubCategory(
        id=sub_id,
        category_id=category_id,
        name=body.name,
        created_at=datetime.utcnow()
    )
    category.sub_categories[sub_id] = subcategory
    
    return SubCategoryOut(
        id=subcategory.id,
        categoryId=subcategory.category_id,
        name=subcategory.name,
        isDeleted=subcategory.is_deleted,
        createdAt=subcategory.created_at
    )


@router.patch("/{category_id}/subcategories/{subcategory_id}", response_model=SubCategoryOut)
async def update_subcategory(
    category_id: str,
    subcategory_id: str,
    body: SubCategoryPatch,
    user: User = Depends(require_roles("Admin")),
    store: InMemoryStore = Depends(get_store)
) -> SubCategoryOut:
    """Update a subcategory (Admin only)."""
    category = store.categories.get(category_id)
    if not category or category.is_deleted:
        raise HTTPException(status_code=404, detail="Category not found")
    
    subcategory = category.sub_categories.get(subcategory_id)
    if not subcategory or subcategory.is_deleted:
        raise HTTPException(status_code=404, detail="Subcategory not found")
    
    # Check for duplicate name
    for sub in category.sub_categories.values():
        if sub.id != subcategory_id and sub.name.lower() == body.name.lower() and not sub.is_deleted:
            raise HTTPException(status_code=400, detail="Subcategory name already exists")
    
    subcategory.name = body.name
    
    return SubCategoryOut(
        id=subcategory.id,
        categoryId=subcategory.category_id,
        name=subcategory.name,
        isDeleted=subcategory.is_deleted,
        createdAt=subcategory.created_at
    )


@router.delete("/{category_id}/subcategories/{subcategory_id}")
async def delete_subcategory(
    category_id: str,
    subcategory_id: str,
    user: User = Depends(require_roles("Admin")),
    store: InMemoryStore = Depends(get_store)
) -> dict:
    """Soft-delete a subcategory (Admin only)."""
    category = store.categories.get(category_id)
    if not category or category.is_deleted:
        raise HTTPException(status_code=404, detail="Category not found")
    
    subcategory = category.sub_categories.get(subcategory_id)
    if not subcategory or subcategory.is_deleted:
        raise HTTPException(status_code=404, detail="Subcategory not found")
    
    subcategory.is_deleted = True
    
    return {"message": "Subcategory deleted"}
