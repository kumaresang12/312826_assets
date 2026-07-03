# MDX Blog API

Production-ready authenticated MDX blog with private posts, author dashboard, and role-based access control.

## Features

- **Posts Management**: Create, read, update, delete blog posts with MDX content
- **User Management**: Role-based access control (reader, author, admin)
- **Tags System**: Organize posts with tags
- **Author Dashboard**: Statistics and recent posts for authors
- **View Tracking**: Track post views
- **Slug-based URLs**: SEO-friendly post URLs

## Quick Start

### Local Development

```bash
# Install dependencies
pip install -r requirements.txt

# Run the server
python app.py
```

The API will be available at `http://localhost:8000`

### Docker

```bash
# Build the image
docker build -t mdx-blog-api .

# Run the container
docker run -p 8000:8000 mdx-blog-api
```

## API Endpoints

### Health Check
- `GET /api/v1/health` - Health check endpoint

### Posts
- `GET /api/v1/posts` - List all posts with filtering and pagination
- `POST /api/v1/posts` - Create a new post
- `GET /api/v1/posts/{post_id}` - Get a post by ID
- `PUT /api/v1/posts/{post_id}` - Update a post
- `DELETE /api/v1/posts/{post_id}` - Delete a post
- `POST /api/v1/posts/{post_id}/increment-view` - Increment view count
- `GET /api/v1/posts/slug/{slug}` - Get a post by slug

### Users
- `GET /api/v1/users` - List all users
- `POST /api/v1/users` - Create a new user
- `GET /api/v1/users/{user_id}` - Get a user by ID
- `PUT /api/v1/users/{user_id}` - Update a user
- `DELETE /api/v1/users/{user_id}` - Delete a user

### Tags
- `GET /api/v1/tags` - List all tags
- `POST /api/v1/tags` - Create a new tag
- `GET /api/v1/tags/{tag_id}` - Get a tag by ID
- `PUT /api/v1/tags/{tag_id}` - Update a tag
- `DELETE /api/v1/tags/{tag_id}` - Delete a tag

### Dashboard
- `GET /api/v1/dashboard/stats?author_id={id}` - Get dashboard statistics

## Query Parameters

### Posts List
- `search` - Search in title and excerpt
- `status` - Filter by status (draft, published, archived)
- `visibility` - Filter by visibility (public, private)
- `author_id` - Filter by author
- `tag` - Filter by tag name or slug
- `sort_by` - Sort field (created_at, published_at, title, view_count)
- `order` - Sort order (asc, desc)
- `page` - Page number
- `page_size` - Items per page (max 100)

### Users List
- `search` - Search in name and email
- `role` - Filter by role (reader, author, admin)
- `sort_by` - Sort field (created_at, name, email)
- `order` - Sort order (asc, desc)
- `page` - Page number
- `page_size` - Items per page (max 100)

### Tags List
- `search` - Search in name
- `sort_by` - Sort field (name, post_count, created_at)
- `order` - Sort order (asc, desc)
- `page` - Page number
- `page_size` - Items per page (max 100)

## Data Models

### User Roles
- `reader` - Can read public posts
- `author` - Can create and manage own posts
- `admin` - Full access to all resources

### Post Status
- `draft` - Work in progress
- `published` - Live and visible
- `archived` - No longer active

### Post Visibility
- `public` - Visible to everyone
- `private` - Visible only to author

## API Documentation

Once running, visit:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`