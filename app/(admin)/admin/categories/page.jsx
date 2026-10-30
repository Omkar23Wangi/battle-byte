"use client";

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Plus, Edit2, Trash2, ToggleLeft, ToggleRight, X, Loader2, BookOpen } from "lucide-react";
import { toast } from "sonner";
import Link from "next/link";
import AdminHeader from "@/components/admin/AdminHeader";
import ConfirmDialog from "@/components/admin/ConfirmDialog";
import { getAdminCategories, createCategory, updateCategory, deleteCategory, toggleCategoryStatus } from "@/actions/admin";
import { useLoading } from "@/context/LoadingContext";
import { cn } from "@/lib/utils";

const defaultForm = { name: "", slug: "", description: "", icon: "BookOpen", isActive: true };

export default function CategoriesPage() {
    const [categories, setCategories] = useState([]);
    const [loading, setLoading] = useState(true);
    const [modalOpen, setModalOpen] = useState(false);
    const [editItem, setEditItem] = useState(null);
    const [form, setForm] = useState(defaultForm);
    const [saving, setSaving] = useState(false);
    const [deleteId, setDeleteId] = useState(null);

    const { startLoading, stopLoading } = useLoading();

    const load = async () => {
        setLoading(true);
        try { setCategories(await getAdminCategories() || []); }
        catch { toast.error("Failed to load categories"); }
        finally { setLoading(false); }
    };

    useEffect(() => {
        startLoading();
        load().finally(() => stopLoading());
    }, []);

    const openCreate = () => { setEditItem(null); setForm(defaultForm); setModalOpen(true); };
    const openEdit = (cat) => { setEditItem(cat); setForm({ name: cat.name, slug: cat.slug, description: cat.description || "", icon: cat.icon || "", isActive: cat.isActive }); setModalOpen(true); };

    const handleSave = async () => {
        if (!form.name.trim() || !form.slug.trim()) { toast.error("Name and slug are required."); return; }
        setSaving(true);
        try {
            if (editItem) { await updateCategory(editItem.id, form); toast.success("Category updated!"); }
            else { const r = await createCategory(form); if (r.error) throw new Error(r.error); toast.success("Category created!"); }
            setModalOpen(false);
            load();
        } catch (err) { toast.error(err.message); }
        finally { setSaving(false); }
    };

    const handleToggle = async (cat) => {
        try { await toggleCategoryStatus(cat.id, !cat.isActive); toast.success(`Category ${cat.isActive ? "disabled" : "enabled"}`); load(); }
        catch { toast.error("Failed to toggle status"); }
    };

    const handleDelete = async () => {
        try { await deleteCategory(deleteId); toast.success("Category deleted"); setDeleteId(null); load(); }
        catch { toast.error("Failed to delete"); }
    };

    const inputClass = "w-full bg-[#0c1220] border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white placeholder:text-gray-500 focus:outline-none focus:border-purple-500/50";

    return (
        <div>
            <AdminHeader title="Categories" subtitle="Manage learning realms and skill domains" />

            <div className="flex justify-between items-center mb-6">
                <p className="text-sm text-gray-400">{categories.length} total categories</p>
                <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }} onClick={openCreate}
                    className="flex items-center gap-2 px-4 py-2 bg-purple-600 hover:bg-purple-500 rounded-xl text-sm font-semibold transition-colors"
                >
                    <Plus className="w-4 h-4" /> New Category
                </motion.button>
            </div>

            {/* Categories Grid */}
            {loading ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {Array.from({ length: 6 }).map((_, i) => (
                        <div key={i} className="glass rounded-2xl border border-white/5 p-5 animate-pulse">
                            <div className="h-4 bg-white/5 rounded w-1/2 mb-2" />
                            <div className="h-3 bg-white/5 rounded w-3/4" />
                        </div>
                    ))}
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {categories.map((cat, i) => (
                        <motion.div
                            key={cat.id}
                            initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }}
                            className={cn("glass rounded-2xl border p-5 transition-all", cat.isActive ? "border-white/5 hover:border-purple-500/20" : "border-white/5 opacity-60")}
                        >
                            <div className="flex items-start justify-between mb-3">
                                <div className="flex items-center gap-2">
                                    <div className={cn("p-2 rounded-lg border", cat.isActive ? "bg-purple-500/10 border-purple-500/20" : "bg-white/5 border-white/10")}>
                                        <BookOpen className={cn("w-4 h-4", cat.isActive ? "text-purple-400" : "text-gray-500")} />
                                    </div>
                                    <span className={cn("text-[10px] font-bold uppercase border px-2 py-0.5 rounded-full", cat.isActive ? "bg-emerald-500/10 border-emerald-500/20 text-emerald-400" : "bg-red-500/10 border-red-500/20 text-red-400")}>
                                        {cat.isActive ? "Active" : "Disabled"}
                                    </span>
                                </div>
                                <div className="flex items-center gap-1">
                                    <button onClick={() => handleToggle(cat)} className="p-1.5 hover:bg-white/5 rounded-lg text-gray-500 hover:text-white transition-colors">
                                        {cat.isActive ? <ToggleRight className="w-4 h-4 text-emerald-400" /> : <ToggleLeft className="w-4 h-4" />}
                                    </button>
                                    <button onClick={() => openEdit(cat)} className="p-1.5 hover:bg-white/5 rounded-lg text-gray-500 hover:text-white transition-colors">
                                        <Edit2 className="w-3.5 h-3.5" />
                                    </button>
                                    <button onClick={() => setDeleteId(cat.id)} className="p-1.5 hover:bg-red-500/10 rounded-lg text-gray-500 hover:text-red-400 transition-colors">
                                        <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                </div>
                            </div>
                            <h3 className="font-bold text-white">{cat.name}</h3>
                            <p className="text-xs text-gray-400 mt-1 line-clamp-2">{cat.description || "No description provided"}</p>
                            <div className="flex items-center justify-between mt-4 pt-2 border-t border-white/5">
                                <span className="text-[10px] font-mono text-gray-500">/{cat.slug}</span>
                                <Link href={`/admin/categories/${cat.id}/levels`} className="text-xs text-purple-400 hover:text-purple-300 font-bold transition-colors">
                                    Manage Levels →
                                </Link>
                            </div>
                        </motion.div>
                    ))}
                </div>
            )}

            {/* Category Modal */}
            <AnimatePresence>
                {modalOpen && (
                    <div className="fixed inset-0 z-100 flex items-center justify-center">
                        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setModalOpen(false)} className="absolute inset-0 bg-black/70 backdrop-blur-sm" />
                        <motion.div initial={{ opacity: 0, scale: 0.92 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.92 }}
                            className="relative glass-premium rounded-2xl border border-white/10 p-6 max-w-md w-full mx-4 z-10 shadow-2xl"
                        >
                            <button onClick={() => setModalOpen(false)} className="absolute top-4 right-4 text-gray-500 hover:text-white"><X className="w-4 h-4" /></button>
                            <h3 className="font-bold text-white text-lg mb-5">{editItem ? "Edit Category" : "Create Category"}</h3>
                            <div className="space-y-4">
                                <div>
                                    <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-1.5">Name *</label>
                                    <input className={inputClass} value={form.name} onChange={(e) => { setForm({ ...form, name: e.target.value, slug: e.target.value.toLowerCase().replace(/\s+/g, "-").replace(/[^a-z0-9-]/g, "") }); }} placeholder="Category name" />
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-1.5">Slug *</label>
                                    <input className={inputClass} value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value })} placeholder="url-friendly-slug" />
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-1.5">Description</label>
                                    <textarea className={inputClass + " resize-none h-20"} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Category description" />
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-1.5">Icon (Lucide Name)</label>
                                    <input className={inputClass} value={form.icon} onChange={(e) => setForm({ ...form, icon: e.target.value })} placeholder="e.g. Code, Brain, Trophy" />
                                </div>
                                <div className="flex items-center gap-3">
                                    <input type="checkbox" id="isActive" checked={form.isActive} onChange={(e) => setForm({ ...form, isActive: e.target.checked })} className="w-4 h-4 accent-purple-600" />
                                    <label htmlFor="isActive" className="text-sm text-gray-300">Active (visible to users)</label>
                                </div>
                            </div>
                            <div className="flex gap-3 mt-6">
                                <button onClick={() => setModalOpen(false)} className="flex-1 py-2.5 rounded-xl border border-white/10 text-gray-300 hover:bg-white/5 text-sm font-medium transition-colors">Cancel</button>
                                <button onClick={handleSave} disabled={saving} className="flex-1 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-sm font-bold transition-colors flex items-center justify-center gap-2">
                                    {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                                    {editItem ? "Save Changes" : "Create Category"}
                                </button>
                            </div>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>

            <ConfirmDialog open={!!deleteId} onConfirm={handleDelete} onCancel={() => setDeleteId(null)}
                title="Delete Category" message="Deleting this category will remove all 100+ default levels and battles associated with it. This cannot be undone." confirmLabel="Delete Category"
            />
        </div>
    );
}
