"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Search,
  Pencil,
  Trash2,
  Shield,
  User,
  Eye,
  EyeOff,
  X,
  Save,
  Loader2,
  CheckCircle2,
  LogOut,
  Users,
} from "lucide-react";
import { useConfirmDialog } from "./ConfirmModal";

export interface AdminUserItem {
  id: string;
  name: string;
  username: string | null;
  email: string;
  phone: string | null;
  role: string;
  createdAt: string;
  cardsCount: number;
}

export default function AdminUsersPanel({
  initialUsers,
  currentAdminId,
  adminName,
}: {
  initialUsers: AdminUserItem[];
  currentAdminId: string;
  adminName: string;
}) {
  const router = useRouter();
  const { askConfirm, confirmModalElement } = useConfirmDialog();
  const [users, setUsers] = useState<AdminUserItem[]>(initialUsers);
  const [query, setQuery] = useState("");
  const [editing, setEditing] = useState<AdminUserItem | null>(null);

  // Edit modal form state
  const [name, setName] = useState("");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [role, setRole] = useState<"ADMIN" | "OWNER">("OWNER");
  const [newPassword, setNewPassword] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return users;
    return users.filter(
      (u) =>
        u.name.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        (u.username || "").toLowerCase().includes(q) ||
        (u.phone || "").toLowerCase().includes(q)
    );
  }, [users, query]);

  function openEdit(u: AdminUserItem) {
    setEditing(u);
    setName(u.name);
    setUsername(u.username || "");
    setEmail(u.email);
    setPhone(u.phone || "");
    setRole(u.role === "ADMIN" ? "ADMIN" : "OWNER");
    setNewPassword("");
    setShowPass(false);
    setError("");
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!editing) return;
    setSaving(true);
    setError("");

    try {
      const res = await fetch(`/api/admin/users/${editing.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          username: username.trim().toLowerCase(),
          email: email.trim().toLowerCase(),
          phone: phone.trim(),
          role,
          newPassword: newPassword.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Gagal menyimpan perubahan");
        setSaving(false);
        return;
      }

      setUsers((prev) =>
        prev.map((u) =>
          u.id === editing.id
            ? {
                ...u,
                name: data.user.name,
                username: data.user.username,
                email: data.user.email,
                phone: data.user.phone,
                role: data.user.role,
                cardsCount: data.user._count?.cards ?? u.cardsCount,
              }
            : u
        )
      );
      setEditing(null);
      setToast(
        newPassword.trim()
          ? `Akun ${data.user.email} & password barunya berhasil disimpan!`
          : `Akun ${data.user.email} berhasil diperbarui!`
      );
      setTimeout(() => setToast(""), 4000);
    } catch {
      setError("Gagal terhubung ke server");
    } finally {
      setSaving(false);
    }
  }

  function handleDelete(u: AdminUserItem) {
    askConfirm({
      title: "Hapus Permanen Akun User?",
      description: `Akun "${u.name}" (${u.email}) akan dihapus permanen. Kartu yang sebelumnya tertaut ke akun ini akan tetap ada namun tidak lagi terhubung ke user ini.`,
      confirmLabel: "Ya, Hapus Akun",
      variant: "danger",
      icon: "trash",
      onConfirm: async () => {
        setBusyId(u.id);
        try {
          const res = await fetch(`/api/admin/users/${u.id}`, { method: "DELETE" });
          const data = await res.json();
          if (!res.ok) {
            setError(data.error || "Gagal menghapus user");
            return;
          }
          setUsers((prev) => prev.filter((item) => item.id !== u.id));
          setToast(`Akun ${u.email} berhasil dihapus.`);
          setTimeout(() => setToast(""), 3500);
        } finally {
          setBusyId(null);
        }
      },
    });
  }

  function handleLogout() {
    askConfirm({
      title: "Keluar dari Akun?",
      description: "Anda akan keluar dari panel Super Admin dan perlu login kembali untuk mengaksesnya.",
      confirmLabel: "Ya, Keluar",
      variant: "warning",
      icon: "logout",
      onConfirm: async () => {
        await fetch("/api/auth/logout", { method: "POST" });
        router.push("/login");
        router.refresh();
      },
    });
  }

  return (
    <div className="min-h-screen bg-slate-50 pb-16">
      {/* Navbar */}
      <header className="sticky top-0 z-20 border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-2.5 sm:gap-3">
            <Link href="/admin" className="shrink-0">
              <img
                src="/logo-taptic.png"
                alt="TapTic Card"
                className="h-8 w-auto object-contain sm:h-10"
              />
            </Link>
            <div className="border-l border-slate-200 pl-2.5 sm:pl-3">
              <h1 className="text-sm font-bold text-slate-900 sm:text-base">Kelola User</h1>
              <p className="text-[11px] text-slate-500 sm:text-xs">Super Admin • {adminName}</p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2">
            <Link
              href="/admin"
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 sm:px-3 sm:text-sm"
            >
              <ArrowLeft className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
              Kartu
            </Link>
            <button
              onClick={handleLogout}
              className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-200 sm:px-3 sm:text-sm"
            >
              <LogOut className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
              Keluar
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-5 px-4 pt-6 sm:px-6">
        {toast && (
          <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            {toast}
          </div>
        )}

        {/* Search & Summary */}
        <div className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:flex-row sm:items-center">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
              <Users className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Daftar Semua Akun ({users.length})
              </h2>
              <p className="text-xs text-slate-500">
                Ubah email, username, nomor WA, atau ganti password user secara langsung.
              </p>
            </div>
          </div>

          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Cari nama, email, username..."
              className="w-full rounded-xl border border-slate-300 py-2 pl-9 pr-3 text-sm outline-none focus:border-blue-500"
            />
          </div>
        </div>

        {/* Users Table */}
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
          {/* Mobile Cards */}
          <div className="divide-y divide-slate-100 md:hidden">
            {filtered.map((u) => (
              <div key={u.id} className="space-y-2.5 p-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="font-bold text-slate-900">{u.name}</div>
                    <div className="font-mono text-xs text-slate-600">{u.email}</div>
                  </div>
                  {u.role === "ADMIN" ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-slate-900 px-2 py-0.5 text-[10px] font-bold text-white">
                      <Shield className="h-2.5 w-2.5" /> ADMIN
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 rounded-full bg-blue-100 px-2 py-0.5 text-[10px] font-bold text-blue-800">
                      <User className="h-2.5 w-2.5" /> OWNER
                    </span>
                  )}
                </div>
                <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500">
                  <span>Username: {u.username ? `@${u.username}` : "-"}</span>
                  <span>WA: {u.phone || "-"}</span>
                  <span className="font-semibold text-slate-700">{u.cardsCount} kartu</span>
                </div>
                <div className="flex items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => openEdit(u)}
                    className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold text-slate-700"
                  >
                    <Pencil className="h-3.5 w-3.5" /> Edit / Ganti Password
                  </button>
                  {u.id !== currentAdminId && (
                    <button
                      type="button"
                      disabled={busyId === u.id}
                      onClick={() => handleDelete(u)}
                      className="rounded-xl border border-red-200 p-2 text-red-600"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </div>
            ))}
            {filtered.length === 0 && (
              <div className="px-4 py-8 text-center text-sm text-slate-400">
                Tidak ada user yang cocok.
              </div>
            )}
          </div>

          <div className="hidden overflow-x-auto md:block">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">Nama & Role</th>
                  <th className="px-4 py-3">Email</th>
                  <th className="px-4 py-3">Username</th>
                  <th className="px-4 py-3">No. WhatsApp</th>
                  <th className="px-4 py-3">Jumlah Kartu</th>
                  <th className="px-4 py-3 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((u) => (
                  <tr key={u.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3.5">
                      <div className="font-semibold text-slate-900">{u.name}</div>
                      <div className="mt-0.5">
                        {u.role === "ADMIN" ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-slate-900 px-2 py-0.5 text-[10px] font-bold text-white">
                            <Shield className="h-2.5 w-2.5" /> ADMIN
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded-full bg-blue-100 px-2 py-0.5 text-[10px] font-bold text-blue-800">
                            <User className="h-2.5 w-2.5" /> OWNER
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3.5 font-mono text-xs text-slate-700">{u.email}</td>
                    <td className="px-4 py-3.5 font-mono text-xs text-slate-600">
                      {u.username ? `@${u.username}` : <span className="text-slate-400">-</span>}
                    </td>
                    <td className="px-4 py-3.5 text-xs text-slate-600">{u.phone || "-"}</td>
                    <td className="px-4 py-3.5 text-xs font-semibold text-slate-700">
                      {u.cardsCount} kartu
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEdit(u)}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                        >
                          <Pencil className="h-3.5 w-3.5" /> Edit / Password
                        </button>
                        {u.id !== currentAdminId && (
                          <button
                            type="button"
                            disabled={busyId === u.id}
                            onClick={() => handleDelete(u)}
                            title="Hapus akun"
                            className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600 disabled:opacity-40"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
                {filtered.length === 0 && (
                  <tr>
                    <td colSpan={6} className="px-4 py-8 text-center text-sm text-slate-400">
                      Tidak ada user yang cocok.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </main>

      {/* Edit User Modal */}
      {editing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs">
          <div className="max-h-[90dvh] w-full max-w-md overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="text-lg font-bold text-slate-900">Edit User & Password</h3>
                <p className="text-xs text-slate-500">Ubah detail akun atau set password baru.</p>
              </div>
              <button
                type="button"
                onClick={() => setEditing(null)}
                aria-label="Tutup modal edit user"
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {error && (
              <div className="mt-4 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700">
                {error}
              </div>
            )}

            <form onSubmit={handleSave} className="mt-4 space-y-3.5">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Nama *</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Email *</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-blue-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Username
                  </label>
                  <input
                    type="text"
                    value={username}
                    onChange={(e) =>
                      setUsername(e.target.value.toLowerCase().replace(/\s+/g, ""))
                    }
                    placeholder="opsional"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 font-mono text-sm outline-none focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    No. WhatsApp
                  </label>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="0812xxxx"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-blue-500"
                  />
                </div>
              </div>

              {editing.id !== currentAdminId && (
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">Role</label>
                  <select
                    value={role}
                    onChange={(e) => setRole(e.target.value as "ADMIN" | "OWNER")}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-blue-500"
                  >
                    <option value="OWNER">OWNER (Pemilik Kartu)</option>
                    <option value="ADMIN">ADMIN (Super Admin)</option>
                  </select>
                </div>
              )}

              <div className="border-t border-slate-100 pt-3">
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Set Password Baru (Kosongkan jika tidak diubah)
                </label>
                <div className="relative">
                  <input
                    type={showPass ? "text" : "password"}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Minimal 6 karakter..."
                    className="w-full rounded-xl border border-slate-300 py-2 pl-3 pr-10 text-sm outline-none focus:border-blue-500"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPass((v) => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  >
                    {showPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditing(null)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
                >
                  {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                  Simpan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {confirmModalElement}
    </div>
  );
}
