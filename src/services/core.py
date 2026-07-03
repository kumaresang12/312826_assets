import uuid
from datetime import datetime
from typing import Any, Optional

from src.schemas import (
    UserCreate,
    UserUpdate,
    PostCreate,
    PostUpdate,
    TagCreate,
    TagUpdate,
)


# Collection keys
USERS_COLLECTION = "users"
POSTS_COLLECTION = "posts"
TAGS_COLLECTION = "tags"
POST_TAGS_COLLECTION = "post_tags"


# Helper functions
def _get_post_count_for_user(store: dict[str, Any], user_id: str) -> int:
    posts = store[POSTS_COLLECTION].values()
    return sum(1 for p in posts if p.get("author_id") == user_id)


def _get_post_count_for_tag(store: dict[str, Any], tag_id: str) -> int:
    post_tags = store[POST_TAGS_COLLECTION].values()
    return sum(1 for pt in post_tags if pt.get("tag_id") == tag_id)


def _get_tags_for_post(store: dict[str, Any], post_id: str) -> list[dict]:
    post_tags = store[POST_TAGS_COLLECTION].values()
    tag_ids = [pt["tag_id"] for pt in post_tags if pt.get("post_id") == post_id]
    tags = []
    for tag_id in tag_ids:
        tag = store[TAGS_COLLECTION].get(tag_id)
        if tag:
            tag_copy = dict(tag)
            tag_copy["post_count"] = _get_post_count_for_tag(store, tag_id)
            tags.append(tag_copy)
    return tags


def _get_author_for_post(store: dict[str, Any], author_id: str) -> Optional[dict]:
    user = store[USERS_COLLECTION].get(author_id)
    if user:
        user_copy = dict(user)
        user_copy["post_count"] = _get_post_count_for_user(store, author_id)
        return user_copy
    return None


def _enrich_post(store: dict[str, Any], post: dict) -> dict:
    post_copy = dict(post)
    post_copy["author"] = _get_author_for_post(store, post["author_id"])
    post_copy["tags"] = _get_tags_for_post(store, post["id"])
    return post_copy


# User functions
def create_user(store: dict[str, Any], data: UserCreate) -> dict:
    # Check email uniqueness
    existing_emails = [u["email"].lower() for u in store[USERS_COLLECTION].values()]
    if data.email.lower() in existing_emails:
        return {"error": "Email already exists", "status_code": 422}

    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store[USERS_COLLECTION][record_id] = record
    result = dict(record)
    result["post_count"] = 0
    return result


def get_user(store: dict[str, Any], user_id: str) -> Optional[dict]:
    user = store[USERS_COLLECTION].get(user_id)
    if user:
        user_copy = dict(user)
        user_copy["post_count"] = _get_post_count_for_user(store, user_id)
        return user_copy
    return None


def get_users(
    store: dict[str, Any],
    search: Optional[str] = None,
    role: Optional[str] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 10,
) -> dict:
    items = list(store[USERS_COLLECTION].values())

    # Search by name or email
    if search:
        search_lower = search.lower()
        items = [
            i
            for i in items
            if search_lower in str(i.get("name", "")).lower()
            or search_lower in str(i.get("email", "")).lower()
        ]

    # Filter by role
    if role:
        items = [i for i in items if i.get("role") == role]

    # Add post_count
    for item in items:
        item["post_count"] = _get_post_count_for_user(store, item["id"])

    # Sort
    reverse = order == "desc"
    if sort_by == "post_count":
        items.sort(key=lambda i: i.get("post_count", 0), reverse=reverse)
    else:
        items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)

    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]

    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def update_user(
    store: dict[str, Any], user_id: str, data: UserUpdate
) -> Optional[dict]:
    record = store[USERS_COLLECTION].get(user_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        if value is not None:
            record[field] = value
    record["updated_at"] = datetime.utcnow()
    result = dict(record)
    result["post_count"] = _get_post_count_for_user(store, user_id)
    return result


def delete_user(store: dict[str, Any], user_id: str) -> bool:
    if user_id not in store[USERS_COLLECTION]:
        return False

    # Delete associated posts (cascade)
    posts_to_delete = [
        p["id"] for p in store[POSTS_COLLECTION].values() if p.get("author_id") == user_id
    ]
    for post_id in posts_to_delete:
        delete_post(store, post_id)

    del store[USERS_COLLECTION][user_id]
    return True


# Post functions
def create_post(store: dict[str, Any], data: PostCreate) -> dict:
    # Validate author exists
    if data.author_id not in store[USERS_COLLECTION]:
        return {"error": "Author not found", "status_code": 404}

    # Validate slug uniqueness
    existing_slugs = [p["slug"] for p in store[POSTS_COLLECTION].values()]
    if data.slug in existing_slugs:
        return {"error": "Slug already exists", "status_code": 422}

    # Validate tag_ids exist
    invalid_tags = [t for t in data.tag_ids if t not in store[TAGS_COLLECTION]]
    if invalid_tags:
        return {"error": f"Invalid tag IDs: {invalid_tags}", "status_code": 422}

    record_id = str(uuid.uuid4())
    now = datetime.utcnow()

    # Set published_at if status is published
    published_at = now if data.status == "published" else None

    record = {
        "id": record_id,
        "title": data.title,
        "slug": data.slug,
        "excerpt": data.excerpt,
        "content_mdx": data.content_mdx,
        "featured_image_url": data.featured_image_url,
        "status": data.status,
        "visibility": data.visibility,
        "view_count": 0,
        "author_id": data.author_id,
        "meta_title": data.meta_title,
        "meta_description": data.meta_description,
        "published_at": published_at,
        "created_at": now,
        "updated_at": now,
    }
    store[POSTS_COLLECTION][record_id] = record

    # Create post_tag associations
    for tag_id in data.tag_ids:
        pt_id = str(uuid.uuid4())
        store[POST_TAGS_COLLECTION][pt_id] = {
            "id": pt_id,
            "post_id": record_id,
            "tag_id": tag_id,
        }

    return _enrich_post(store, record)


def get_post(store: dict[str, Any], post_id: str) -> Optional[dict]:
    post = store[POSTS_COLLECTION].get(post_id)
    if post:
        return _enrich_post(store, post)
    return None


def get_post_by_slug(store: dict[str, Any], slug: str) -> Optional[dict]:
    for post in store[POSTS_COLLECTION].values():
        if post.get("slug") == slug:
            return _enrich_post(store, post)
    return None


def get_posts(
    store: dict[str, Any],
    search: Optional[str] = None,
    status: Optional[str] = None,
    visibility: Optional[str] = None,
    author_id: Optional[str] = None,
    tag: Optional[str] = None,
    sort_by: str = "published_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 10,
) -> dict:
    items = list(store[POSTS_COLLECTION].values())

    # Search by title or excerpt
    if search:
        search_lower = search.lower()
        items = [
            i
            for i in items
            if search_lower in str(i.get("title", "")).lower()
            or search_lower in str(i.get("excerpt", "")).lower()
        ]

    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]

    # Filter by visibility
    if visibility:
        items = [i for i in items if i.get("visibility") == visibility]

    # Filter by author
    if author_id:
        items = [i for i in items if i.get("author_id") == author_id]

    # Filter by tag (by tag name or slug)
    if tag:
        tag_lower = tag.lower()
        # Find tag IDs matching the tag name/slug
        matching_tag_ids = [
            t["id"]
            for t in store[TAGS_COLLECTION].values()
            if t.get("name", "").lower() == tag_lower
            or t.get("slug", "").lower() == tag_lower
        ]
        # Get post IDs that have those tags
        post_ids_with_tag = set()
        for pt in store[POST_TAGS_COLLECTION].values():
            if pt.get("tag_id") in matching_tag_ids:
                post_ids_with_tag.add(pt.get("post_id"))
        items = [i for i in items if i.get("id") in post_ids_with_tag]

    # Enrich with author and tags
    enriched_items = [_enrich_post(store, item) for item in items]

    # Sort
    reverse = order == "desc"
    if sort_by == "view_count":
        enriched_items.sort(key=lambda i: i.get("view_count", 0), reverse=reverse)
    else:
        enriched_items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)

    # Paginate
    total = len(enriched_items)
    start = (page - 1) * page_size
    paginated = enriched_items[start : start + page_size]

    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def update_post(
    store: dict[str, Any], post_id: str, data: PostUpdate
) -> Optional[dict]:
    record = store[POSTS_COLLECTION].get(post_id)
    if not record:
        return None

    update_data = data.model_dump(exclude_unset=True)

    # Validate slug uniqueness if changed
    if "slug" in update_data and update_data["slug"] != record["slug"]:
        existing_slugs = [
            p["slug"] for p in store[POSTS_COLLECTION].values() if p["id"] != post_id
        ]
        if update_data["slug"] in existing_slugs:
            return {"error": "Slug already exists"}

    # Validate tag_ids if provided
    if "tag_ids" in update_data:
        invalid_tags = [
            t for t in update_data["tag_ids"] if t not in store[TAGS_COLLECTION]
        ]
        if invalid_tags:
            return {"error": f"Invalid tag IDs: {invalid_tags}"}

    # Check if status is changing to published
    old_status = record.get("status")
    new_status = update_data.get("status")
    if (
        new_status == "published"
        and old_status != "published"
        and record.get("published_at") is None
    ):
        record["published_at"] = datetime.utcnow()

    # Handle tag_ids separately
    tag_ids = update_data.pop("tag_ids", None)

    # Update fields
    for field, value in update_data.items():
        if value is not None or field in update_data:
            record[field] = value

    record["updated_at"] = datetime.utcnow()

    # Update tag associations if provided
    if tag_ids is not None:
        # Remove existing associations
        to_delete = [
            pt_id
            for pt_id, pt in store[POST_TAGS_COLLECTION].items()
            if pt.get("post_id") == post_id
        ]
        for pt_id in to_delete:
            del store[POST_TAGS_COLLECTION][pt_id]

        # Create new associations
        for tag_id in tag_ids:
            pt_id = str(uuid.uuid4())
            store[POST_TAGS_COLLECTION][pt_id] = {
                "id": pt_id,
                "post_id": post_id,
                "tag_id": tag_id,
            }

    return _enrich_post(store, record)


def delete_post(store: dict[str, Any], post_id: str) -> bool:
    if post_id not in store[POSTS_COLLECTION]:
        return False

    # Delete associated post_tags
    to_delete = [
        pt_id
        for pt_id, pt in store[POST_TAGS_COLLECTION].items()
        if pt.get("post_id") == post_id
    ]
    for pt_id in to_delete:
        del store[POST_TAGS_COLLECTION][pt_id]

    del store[POSTS_COLLECTION][post_id]
    return True


def increment_post_view(store: dict[str, Any], post_id: str) -> Optional[dict]:
    record = store[POSTS_COLLECTION].get(post_id)
    if not record:
        return None
    record["view_count"] = record.get("view_count", 0) + 1
    return {"view_count": record["view_count"]}


# Tag functions
def create_tag(store: dict[str, Any], data: TagCreate) -> dict:
    # Check name uniqueness
    existing_names = [t["name"].lower() for t in store[TAGS_COLLECTION].values()]
    if data.name.lower() in existing_names:
        return {"error": "Tag name already exists", "status_code": 422}

    # Check slug uniqueness
    existing_slugs = [t["slug"] for t in store[TAGS_COLLECTION].values()]
    if data.slug in existing_slugs:
        return {"error": "Tag slug already exists", "status_code": 422}

    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store[TAGS_COLLECTION][record_id] = record
    result = dict(record)
    result["post_count"] = 0
    return result


def get_tag(store: dict[str, Any], tag_id: str) -> Optional[dict]:
    tag = store[TAGS_COLLECTION].get(tag_id)
    if tag:
        tag_copy = dict(tag)
        tag_copy["post_count"] = _get_post_count_for_tag(store, tag_id)
        return tag_copy
    return None


def get_tags(
    store: dict[str, Any],
    search: Optional[str] = None,
    sort_by: str = "name",
    order: str = "asc",
    page: int = 1,
    page_size: int = 50,
) -> dict:
    items = list(store[TAGS_COLLECTION].values())

    # Search by name
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("name", "")).lower()]

    # Add post_count
    for item in items:
        item["post_count"] = _get_post_count_for_tag(store, item["id"])

    # Sort
    reverse = order == "desc"
    if sort_by == "post_count":
        items.sort(key=lambda i: i.get("post_count", 0), reverse=reverse)
    else:
        items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)

    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]

    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def update_tag(store: dict[str, Any], tag_id: str, data: TagUpdate) -> Optional[dict]:
    record = store[TAGS_COLLECTION].get(tag_id)
    if not record:
        return None

    update_data = data.model_dump(exclude_unset=True)

    # Check name uniqueness if changed
    if "name" in update_data and update_data["name"].lower() != record["name"].lower():
        existing_names = [
            t["name"].lower()
            for t in store[TAGS_COLLECTION].values()
            if t["id"] != tag_id
        ]
        if update_data["name"].lower() in existing_names:
            return {"error": "Tag name already exists"}

    # Check slug uniqueness if changed
    if "slug" in update_data and update_data["slug"] != record["slug"]:
        existing_slugs = [
            t["slug"] for t in store[TAGS_COLLECTION].values() if t["id"] != tag_id
        ]
        if update_data["slug"] in existing_slugs:
            return {"error": "Tag slug already exists"}

    for field, value in update_data.items():
        if value is not None:
            record[field] = value
    record["updated_at"] = datetime.utcnow()

    result = dict(record)
    result["post_count"] = _get_post_count_for_tag(store, tag_id)
    return result


def delete_tag(store: dict[str, Any], tag_id: str) -> bool:
    if tag_id not in store[TAGS_COLLECTION]:
        return False

    # Delete associated post_tags
    to_delete = [
        pt_id
        for pt_id, pt in store[POST_TAGS_COLLECTION].items()
        if pt.get("tag_id") == tag_id
    ]
    for pt_id in to_delete:
        del store[POST_TAGS_COLLECTION][pt_id]

    del store[TAGS_COLLECTION][tag_id]
    return True


# Dashboard functions
def get_dashboard_stats(store: dict[str, Any], author_id: str) -> dict:
    author_posts = [
        p for p in store[POSTS_COLLECTION].values() if p.get("author_id") == author_id
    ]

    total_posts = len(author_posts)
    published_posts = sum(1 for p in author_posts if p.get("status") == "published")
    draft_posts = sum(1 for p in author_posts if p.get("status") == "draft")
    total_views = sum(p.get("view_count", 0) for p in author_posts)

    # Get recent posts (5 most recent by created_at)
    sorted_posts = sorted(
        author_posts, key=lambda p: p.get("created_at") or "", reverse=True
    )
    recent_posts = [_enrich_post(store, p) for p in sorted_posts[:5]]

    return {
        "total_posts": total_posts,
        "published_posts": published_posts,
        "draft_posts": draft_posts,
        "total_views": total_views,
        "recent_posts": recent_posts,
    }


# Seed data function
def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    from src.database import get_store

    store = get_store()

    if store[USERS_COLLECTION]:
        return  # Already seeded

    # Create users
    user1 = create_user(
        store,
        UserCreate(
            email="john.doe@example.com",
            name="John Doe",
            bio="Senior technical writer and software architect with 10+ years of experience.",
            role="author",
            avatar_url="https://example.com/avatars/john.jpg",
        ),
    )

    user2 = create_user(
        store,
        UserCreate(
            email="jane.smith@example.com",
            name="Jane Smith",
            bio="Full-stack developer passionate about React and Node.js.",
            role="author",
            avatar_url="https://example.com/avatars/jane.jpg",
        ),
    )

    user3 = create_user(
        store,
        UserCreate(
            email="admin@example.com",
            name="Admin User",
            bio="Platform administrator",
            role="admin",
        ),
    )

    user4 = create_user(
        store,
        UserCreate(
            email="reader@example.com",
            name="Regular Reader",
            role="reader",
        ),
    )

    # Create tags
    tag1 = create_tag(
        store,
        TagCreate(
            name="JavaScript",
            slug="javascript",
            description="Articles about JavaScript programming language",
        ),
    )

    tag2 = create_tag(
        store,
        TagCreate(
            name="React",
            slug="react",
            description="React.js framework tutorials and best practices",
        ),
    )

    tag3 = create_tag(
        store,
        TagCreate(
            name="Python",
            slug="python",
            description="Python programming tutorials",
        ),
    )

    tag4 = create_tag(
        store,
        TagCreate(
            name="DevOps",
            slug="devops",
            description="DevOps practices and tools",
        ),
    )

    tag5 = create_tag(
        store,
        TagCreate(
            name="Tutorial",
            slug="tutorial",
            description="Step-by-step tutorials",
        ),
    )

    # Create posts
    create_post(
        store,
        PostCreate(
            title="Getting Started with React Hooks",
            slug="getting-started-with-react-hooks",
            excerpt="Learn the fundamentals of React Hooks and how to use useState and useEffect in your applications.",
            content_mdx="""# Getting Started with React Hooks

React Hooks revolutionized how we write React components. In this tutorial, we'll explore the most commonly used hooks.

## useState

The `useState` hook allows you to add state to functional components.

```jsx
const [count, setCount] = useState(0);
```

## useEffect

The `useEffect` hook lets you perform side effects in components.

```jsx
useEffect(() => {
  document.title = `Count: ${count}`;
}, [count]);
```

Happy coding!
""",
            status="published",
            visibility="public",
            author_id=user1["id"],
            tag_ids=[tag1["id"], tag2["id"], tag5["id"]],
            meta_title="React Hooks Tutorial - Getting Started",
            meta_description="A comprehensive guide to React Hooks including useState and useEffect.",
        ),
    )

    create_post(
        store,
        PostCreate(
            title="Building REST APIs with FastAPI",
            slug="building-rest-apis-with-fastapi",
            excerpt="Discover how to build high-performance REST APIs using Python's FastAPI framework.",
            content_mdx="""# Building REST APIs with FastAPI

FastAPI is a modern, fast web framework for building APIs with Python.

## Why FastAPI?

- **Fast**: Very high performance
- **Easy**: Intuitive and easy to use
- **Automatic docs**: OpenAPI documentation out of the box

## Your First Endpoint

```python
from fastapi import FastAPI

app = FastAPI()

@app.get("/")
def read_root():
    return {"Hello": "World"}
```

Let's build something amazing!
""",
            status="published",
            visibility="public",
            author_id=user2["id"],
            tag_ids=[tag3["id"], tag5["id"]],
            meta_title="FastAPI Tutorial - Build REST APIs",
            meta_description="Learn how to build fast and scalable REST APIs with FastAPI.",
        ),
    )

    create_post(
        store,
        PostCreate(
            title="Docker for Developers",
            slug="docker-for-developers",
            excerpt="A practical guide to using Docker in your development workflow.",
            content_mdx="""# Docker for Developers

Docker containers have transformed how we develop and deploy applications.

## Key Concepts

- **Images**: Read-only templates
- **Containers**: Running instances of images
- **Dockerfile**: Instructions to build images

## Basic Commands

```bash
docker build -t myapp .
docker run -p 8000:8000 myapp
```
""",
            status="published",
            visibility="public",
            author_id=user1["id"],
            tag_ids=[tag4["id"], tag5["id"]],
        ),
    )

    create_post(
        store,
        PostCreate(
            title="Advanced TypeScript Patterns",
            slug="advanced-typescript-patterns",
            excerpt="Explore advanced TypeScript patterns for building type-safe applications.",
            content_mdx="""# Advanced TypeScript Patterns

This post covers advanced TypeScript patterns that will level up your code.

## Generics

Generics provide a way to make components work with any data type.

```typescript
function identity<T>(arg: T): T {
  return arg;
}
```

## Conditional Types

Conditional types help create types that depend on other types.

```typescript
type IsString<T> = T extends string ? true : false;
```
""",
            status="draft",
            visibility="private",
            author_id=user2["id"],
            tag_ids=[tag1["id"]],
        ),
    )

    create_post(
        store,
        PostCreate(
            title="Introduction to CI/CD Pipelines",
            slug="introduction-to-cicd-pipelines",
            excerpt="Learn how to set up continuous integration and deployment pipelines.",
            content_mdx="""# Introduction to CI/CD Pipelines

CI/CD pipelines automate the software delivery process.

## Continuous Integration

- Automated testing
- Code quality checks
- Build verification

## Continuous Deployment

- Automated deployments
- Environment management
- Rollback strategies
""",
            status="archived",
            visibility="public",
            author_id=user1["id"],
            tag_ids=[tag4["id"]],
        ),
    )