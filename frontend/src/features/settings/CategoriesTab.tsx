import { useState, useEffect } from "react";
import { Plus, Edit2, Trash2, X } from "lucide-react";
import { categoriesApi } from "../../api-client";
import { useToast } from "../../context/ToastContext";
import { CategoryOut } from "../../types";
import { SkeletonLoader, ConfirmDialog, EmptyState } from "../../components/shared";

export function CategoriesTab() {
  const { addToast } = useToast();

  const [categories, setCategories] = useState<CategoryOut[]>([]);
  const [loading, setLoading] = useState(true);

  // Category form
  const [showCategoryForm, setShowCategoryForm] = useState(false);
  const [editingCategory, setEditingCategory] = useState<CategoryOut | null>(null);
  const [categoryName, setCategoryName] = useState("");
  const [categoryDescription, setCategoryDescription] = useState("");
  const [saving, setSaving] = useState(false);

  // Subcategory form
  const [addingSubTo, setAddingSubTo] = useState<string | null>(null);
  const [subCategoryName, setSubCategoryName] = useState("");

  // Delete confirmation
  const [deleteConfirm, setDeleteConfirm] = useState<{ type: "category" | "subcategory"; id: string; parentId?: string } | null>(null);

  useEffect(() => {
    loadCategories();
  }, []);

  const loadCategories = async () => {
    setLoading(true);
    try {
      const cats = await categoriesApi.list();
      setCategories(cats);
    } catch {
      addToast("error", "Failed to load categories");
    } finally {
      setLoading(false);
    }
  };

  const handleSaveCategory = async () => {
    if (!categoryName.trim()) return;
    setSaving(true);
    try {
      if (editingCategory) {
        await categoriesApi.patch(editingCategory.id, {
          name: categoryName.trim(),
          description: categoryDescription.trim() || null,
        });
        addToast("success", "Category updated");
      } else {
        await categoriesApi.create({
          name: categoryName.trim(),
          description: categoryDescription.trim() || null,
        });
        addToast("success", "Category created");
      }
      resetForm();
      loadCategories();
    } catch {
      addToast("error", "Failed to save category");
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteCategory = async () => {
    if (!deleteConfirm || deleteConfirm.type !== "category") return;
    try {
      await categoriesApi.delete(deleteConfirm.id);
      addToast("success", "Category deleted");
      loadCategories();
    } catch {
      addToast("error", "Failed to delete category");
    } finally {
      setDeleteConfirm(null);
    }
  };

  const handleAddSubcategory = async (categoryId: string) => {
    if (!subCategoryName.trim()) return;
    try {
      await categoriesApi.createSubcategory(categoryId, { name: subCategoryName.trim() });
      addToast("success", "Subcategory added");
      setAddingSubTo(null);
      setSubCategoryName("");
      loadCategories();
    } catch {
      addToast("error", "Failed to add subcategory");
    }
  };

  const handleDeleteSubcategory = async () => {
    if (!deleteConfirm || deleteConfirm.type !== "subcategory" || !deleteConfirm.parentId) return;
    try {
      await categoriesApi.deleteSubcategory(deleteConfirm.parentId, deleteConfirm.id);
      addToast("success", "Subcategory deleted");
      loadCategories();
    } catch {
      addToast("error", "Failed to delete subcategory");
    } finally {
      setDeleteConfirm(null);
    }
  };

  const resetForm = () => {
    setShowCategoryForm(false);
    setEditingCategory(null);
    setCategoryName("");
    setCategoryDescription("");
  };

  const openEditForm = (category: CategoryOut) => {
    setEditingCategory(category);
    setCategoryName(category.name);
    setCategoryDescription(category.description || "");
    setShowCategoryForm(true);
  };

  if (loading) {
    return (
      <div className="card">
        <div className="card-header">
          <h3>Categories</h3>
        </div>
        <div className="card-body">
          <SkeletonLoader rows={5} />
        </div>
      </div>
    );
  }

  return (
    <>
      <div className="card">
        <div className="card-header">
          <h3>Categories</h3>
          <button className="btn btn-primary btn-sm" onClick={() => setShowCategoryForm(true)}>
            <Plus size={16} />
            Add Category
          </button>
        </div>
        <div className="card-body">
          {/* Category Form */}
          {showCategoryForm && (
            <div className="category-form card mb-4" style={{ padding: "var(--space-4)" }}>
              <h4>{editingCategory ? "Edit Category" : "New Category"}</h4>
              <div className="form-group mt-4">
                <label>Name</label>
                <input
                  type="text"
                  value={categoryName}
                  onChange={(e) => setCategoryName(e.target.value)}
                  placeholder="Category name"
                />
              </div>
              <div className="form-group">
                <label>Description (optional)</label>
                <input
                  type="text"
                  value={categoryDescription}
                  onChange={(e) => setCategoryDescription(e.target.value)}
                  placeholder="Brief description"
                />
              </div>
              <div className="flex gap-2">
                <button className="btn btn-primary btn-sm" onClick={handleSaveCategory} disabled={saving}>
                  {saving ? <span className="loading-spinner" /> : "Save"}
                </button>
                <button className="btn btn-secondary btn-sm" onClick={resetForm}>
                  Cancel
                </button>
              </div>
            </div>
          )}

          {/* Category List */}
          {categories.length === 0 ? (
            <EmptyState
              title="No categories yet"
              description="Create categories to organize service requests"
            />
          ) : (
            <div className="category-list">
              {categories.map((category) => (
                <div key={category.id} className="category-item">
                  <div className="category-header">
                    <div>
                      <span className="category-name">{category.name}</span>
                      {category.description && (
                        <p className="form-hint">{category.description}</p>
                      )}
                    </div>
                    <div className="category-actions">
                      <button
                        className="btn btn-ghost btn-sm"
                        onClick={() => openEditForm(category)}
                      >
                        <Edit2 size={14} />
                      </button>
                      <button
                        className="btn btn-ghost btn-sm"
                        onClick={() => setDeleteConfirm({ type: "category", id: category.id })}
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>

                  {/* Subcategories */}
                  <div className="subcategory-list">
                    {category.subCategories.map((sub) => (
                      <span key={sub.id} className="subcategory-chip">
                        {sub.name}
                        <button
                          className="chip-remove"
                          onClick={() => setDeleteConfirm({ type: "subcategory", id: sub.id, parentId: category.id })}
                        >
                          <X size={12} />
                        </button>
                      </span>
                    ))}

                    {addingSubTo === category.id ? (
                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          value={subCategoryName}
                          onChange={(e) => setSubCategoryName(e.target.value)}
                          placeholder="Subcategory name"
                          style={{ width: 150, padding: "4px 8px" }}
                          autoFocus
                          onKeyDown={(e) => {
                            if (e.key === "Enter") handleAddSubcategory(category.id);
                            if (e.key === "Escape") { setAddingSubTo(null); setSubCategoryName(""); }
                          }}
                        />
                        <button className="btn btn-primary btn-sm" onClick={() => handleAddSubcategory(category.id)}>
                          Add
                        </button>
                        <button className="btn btn-ghost btn-sm" onClick={() => { setAddingSubTo(null); setSubCategoryName(""); }}>
                          <X size={14} />
                        </button>
                      </div>
                    ) : (
                      <button
                        className="btn btn-ghost btn-sm"
                        onClick={() => setAddingSubTo(category.id)}
                      >
                        <Plus size={14} />
                        Add
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Delete Confirmation */}
      <ConfirmDialog
        isOpen={!!deleteConfirm}
        title={`Delete ${deleteConfirm?.type === "category" ? "Category" : "Subcategory"}`}
        message={`Are you sure you want to delete this ${deleteConfirm?.type}? This action cannot be undone.`}
        variant="danger"
        confirmLabel="Delete"
        onConfirm={deleteConfirm?.type === "category" ? handleDeleteCategory : handleDeleteSubcategory}
        onCancel={() => setDeleteConfirm(null)}
      />
    </>
  );
}
