"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  UserPlus,
  Users,
  Mail,
  Lock,
  User,
  Phone,
  Briefcase,
  ShieldCheck,
  Stethoscope,
  Headset,
  Trash2,
  Pencil,
  Loader2,
  Eye,
  EyeOff,
  Search,
  Sparkles,
  Copy,
  Check,
  RefreshCw,
  Award,
  Calendar,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import {
  StaffUserItem,
  createStaffUser,
  deleteStaffUser,
  listStaffUsers,
  updateStaffUser,
} from "@/services/authSessionService";

type StaffRole = "super-admin" | "doctor" | "receptionist";

const ROLE_META: Record<
  StaffRole,
  {
    label: string;
    shortDesc: string;
    badgeClass: string;
    iconBg: string;
    icon: React.ComponentType<{ className?: string }>;
  }
> = {
  "super-admin": {
    label: "Super-Admin",
    shortDesc: "Full portal, settings & staff management",
    badgeClass: "bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border-emerald-500/30",
    iconBg: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300",
    icon: ShieldCheck,
  },
  doctor: {
    label: "Doctor",
    shortDesc: "Clinical care, patients, sessions & payments",
    badgeClass: "bg-sky-500/12 text-sky-700 dark:text-sky-300 border-sky-500/30",
    iconBg: "bg-sky-500/15 text-sky-700 dark:text-sky-300",
    icon: Stethoscope,
  },
  receptionist: {
    label: "Receptionist",
    shortDesc: "Appointments, front-desk check-in & sessions",
    badgeClass: "bg-amber-500/12 text-amber-700 dark:text-amber-300 border-amber-500/30",
    iconBg: "bg-amber-500/15 text-amber-700 dark:text-amber-300",
    icon: Headset,
  },
};

function getInitials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "ST";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function generateStrongPassword(length = 12) {
  const upper = "ABCDEFGHJKLMNPQRSTUVWXYZ";
  const lower = "abcdefghijkmnopqrstuvwxyz";
  const digits = "23456789";
  const symbols = "@#$%&*!";
  const all = upper + lower + digits + symbols;
  const pick = (pool: string) => pool[Math.floor(Math.random() * pool.length)];
  const chars = [pick(upper), pick(lower), pick(digits), pick(symbols)];
  while (chars.length < length) chars.push(pick(all));
  return chars.sort(() => Math.random() - 0.5).join("");
}

function formatJoinedDate(iso?: string) {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
}

export default function AdminUsersPage() {
  const [users, setUsers] = useState<StaffUserItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentEmail, setCurrentEmail] = useState("");

  // Filters
  const [searchQuery, setSearchQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState<"all" | StaffRole>("all");

  // Create Modal
  const [createOpen, setCreateOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [copiedPwd, setCopiedPwd] = useState(false);
  const [createForm, setCreateForm] = useState({
    name: "",
    email: "",
    password: "",
    confirmPassword: "",
    role: "doctor" as StaffRole,
    phone: "",
    title: "",
    specialization: "",
  });

  // Edit Modal
  const [editingUser, setEditingUser] = useState<StaffUserItem | null>(null);
  const [savingEdit, setSavingEdit] = useState(false);
  const [editForm, setEditForm] = useState({
    name: "",
    role: "doctor" as StaffRole,
    phone: "",
    title: "",
    specialization: "",
  });

  // Delete Confirm
  const [deletingUser, setDeletingUser] = useState<StaffUserItem | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadUsers = async () => {
    try {
      setLoading(true);
      const data = await listStaffUsers();
      setUsers(data);
    } catch (err: any) {
      toast.error(err.message || "Failed to load staff directory");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (typeof window !== "undefined") {
      setCurrentEmail((localStorage.getItem("admin_email") || "").toLowerCase());
    }
    loadUsers();
  }, []);

  const stats = useMemo(() => {
    return {
      total: users.length,
      superAdmins: users.filter((u) => u.role === "super-admin").length,
      doctors: users.filter((u) => u.role === "doctor").length,
      receptionists: users.filter((u) => u.role === "receptionist").length,
    };
  }, [users]);

  const filteredUsers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return users.filter((u) => {
      if (roleFilter !== "all" && u.role !== roleFilter) return false;
      if (!q) return true;
      return (
        u.name.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        (u.title || "").toLowerCase().includes(q) ||
        (u.specialization || "").toLowerCase().includes(q) ||
        (u.phone || "").toLowerCase().includes(q)
      );
    });
  }, [users, searchQuery, roleFilter]);

  const resetCreateForm = () => {
    setCreateForm({
      name: "",
      email: "",
      password: "",
      confirmPassword: "",
      role: "doctor",
      phone: "",
      title: "",
      specialization: "",
    });
    setShowPassword(false);
    setCopiedPwd(false);
  };

  const handleGeneratePassword = () => {
    const pwd = generateStrongPassword(12);
    setCreateForm((prev) => ({ ...prev, password: pwd, confirmPassword: pwd }));
    setShowPassword(true);
    toast.success("Generated a strong initial password");
  };

  const handleCopyPassword = async () => {
    if (!createForm.password) return;
    await navigator.clipboard.writeText(createForm.password);
    setCopiedPwd(true);
    toast.success("Password copied to clipboard");
    setTimeout(() => setCopiedPwd(false), 1800);
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!createForm.name.trim() || !createForm.email.trim() || createForm.password.length < 8) {
      toast.error("Full name, valid email, and password (min 8 characters) are required.");
      return;
    }
    if (createForm.password !== createForm.confirmPassword) {
      toast.error("Password and confirm password do not match.");
      return;
    }

    setCreating(true);
    try {
      const { confirmPassword: _cp, ...payload } = createForm;
      const created = await createStaffUser(payload);
      setUsers((prev) => [created, ...prev]);
      toast.success(`Onboarded ${created.name} as ${ROLE_META[created.role].label}`);
      setCreateOpen(false);
      resetCreateForm();
    } catch (err: any) {
      toast.error(err.message || "Failed to onboard employee");
    } finally {
      setCreating(false);
    }
  };

  const openEditModal = (user: StaffUserItem) => {
    setEditingUser(user);
    setEditForm({
      name: user.name,
      role: user.role,
      phone: user.phone || "",
      title: user.title || "",
      specialization: user.specialization || "",
    });
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingUser) return;
    if (editForm.name.trim().length < 2) {
      toast.error("Full name must be at least 2 characters.");
      return;
    }
    setSavingEdit(true);
    try {
      const updated = await updateStaffUser(editingUser._id, editForm);
      setUsers((prev) => prev.map((u) => (u._id === updated._id ? updated : u)));
      toast.success(`Updated ${updated.name}`);
      setEditingUser(null);
    } catch (err: any) {
      toast.error(err.message || "Failed to update employee");
    } finally {
      setSavingEdit(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deletingUser) return;
    setDeleting(true);
    try {
      await deleteStaffUser(deletingUser._id);
      setUsers((prev) => prev.filter((u) => u._id !== deletingUser._id));
      toast.success(`Removed ${deletingUser.name} (${deletingUser.email})`);
      setDeletingUser(null);
    } catch (err: any) {
      toast.error(err.message || "Failed to remove employee");
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="w-full space-y-6 pb-16">
      {/* Page Header */}
      <div className="bg-gradient-to-br from-primary/10 via-secondary/5 to-transparent border border-border rounded-2xl p-6 shadow-xs flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-primary/15 text-primary text-[11px] font-bold uppercase tracking-wider mb-1.5">
            <ShieldCheck className="h-3 w-3" />
            Super-Admin Control
          </div>
          <h1 className="text-xl sm:text-2xl font-black tracking-tight text-foreground">
            Staff &amp; Employee Directory
          </h1>
          <p className="text-xs text-muted-foreground mt-1">
            Onboard newly hired clinic employees, assign role-based permissions, and manage active staff accounts.
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={loadUsers}
            disabled={loading}
            className="h-10 rounded-xl text-xs font-semibold gap-1.5"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </Button>
          <Button
            type="button"
            onClick={() => {
              resetCreateForm();
              setCreateOpen(true);
            }}
            className="h-10 px-4 rounded-xl bg-primary hover:bg-primary/90 text-white text-xs font-bold gap-2 shadow-sm"
          >
            <UserPlus className="h-4 w-4" />
            Add New Employee
          </Button>
        </div>
      </div>

      {/* KPI Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <button
          type="button"
          onClick={() => setRoleFilter("all")}
          className={`text-left bg-card border rounded-2xl p-4 shadow-xs transition-all hover:border-primary/40 ${
            roleFilter === "all" ? "border-primary/50 ring-1 ring-primary/20" : "border-border"
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
              Total Staff
            </span>
            <span className="h-8 w-8 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
              <Users className="h-4 w-4" />
            </span>
          </div>
          <p className="text-2xl font-black text-foreground mt-2">{stats.total}</p>
          <p className="text-[11px] text-muted-foreground mt-0.5">Active clinic accounts</p>
        </button>

        {(["doctor", "receptionist", "super-admin"] as StaffRole[]).map((r) => {
          const meta = ROLE_META[r];
          const Icon = meta.icon;
          const count =
            r === "doctor"
              ? stats.doctors
              : r === "receptionist"
              ? stats.receptionists
              : stats.superAdmins;
          return (
            <button
              key={r}
              type="button"
              onClick={() => setRoleFilter((prev) => (prev === r ? "all" : r))}
              className={`text-left bg-card border rounded-2xl p-4 shadow-xs transition-all hover:border-primary/40 ${
                roleFilter === r ? "border-primary/50 ring-1 ring-primary/20" : "border-border"
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                  {meta.label}s
                </span>
                <span className={`h-8 w-8 rounded-xl flex items-center justify-center ${meta.iconBg}`}>
                  <Icon className="h-4 w-4" />
                </span>
              </div>
              <p className="text-2xl font-black text-foreground mt-2">{count}</p>
              <p className="text-[11px] text-muted-foreground mt-0.5 truncate">{meta.shortDesc}</p>
            </button>
          );
        })}
      </div>

      {/* Directory Table Card */}
      <div className="bg-card border border-border rounded-2xl shadow-xs overflow-hidden">
        {/* Toolbar */}
        <div className="p-4 sm:p-5 border-b border-border/70 flex flex-col md:flex-row md:items-center md:justify-between gap-3">
          <div className="relative w-full md:max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by name, email, title, or phone..."
              className="pl-9 h-9 text-xs rounded-xl"
            />
          </div>

          <div className="flex items-center gap-1.5 flex-wrap">
            {(
              [
                { id: "all", label: `All (${stats.total})` },
                { id: "super-admin", label: `Super-Admin (${stats.superAdmins})` },
                { id: "doctor", label: `Doctor (${stats.doctors})` },
                { id: "receptionist", label: `Receptionist (${stats.receptionists})` },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setRoleFilter(tab.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                  roleFilter === tab.id
                    ? "bg-primary text-white shadow-xs"
                    : "bg-muted/60 text-muted-foreground hover:text-foreground hover:bg-muted"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Table */}
        {loading ? (
          <div className="flex flex-col items-center justify-center py-16 gap-2">
            <Loader2 className="h-6 w-6 animate-spin text-primary" />
            <p className="text-xs text-muted-foreground">Loading employee directory...</p>
          </div>
        ) : filteredUsers.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 px-4 text-center">
            <div className="h-12 w-12 rounded-2xl bg-muted flex items-center justify-center mb-3">
              <Users className="h-6 w-6 text-muted-foreground" />
            </div>
            <p className="text-sm font-bold text-foreground">No matching staff members</p>
            <p className="text-xs text-muted-foreground mt-1 max-w-sm">
              Try clearing your search filter or onboard a new employee to your clinic team.
            </p>
          </div>
        ) : (
          <>
            {/* Mobile Card-First View (< 768px) — Rule 9 */}
            <div className="block md:hidden space-y-3 p-4">
              {filteredUsers.map((u) => {
                const isSelf = u.email.toLowerCase() === currentEmail;
                const meta = ROLE_META[u.role] || ROLE_META.receptionist;
                const RoleIcon = meta.icon;

                return (
                  <div
                    key={u._id}
                    className="bg-card rounded-2xl border border-border p-4 shadow-2xs space-y-3"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <div
                          className={`h-10 w-10 rounded-full flex items-center justify-center text-xs font-extrabold shrink-0 ${meta.iconBg}`}
                        >
                          {getInitials(u.name)}
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="text-sm font-bold text-foreground truncate">
                              {u.name}
                            </span>
                            {isSelf && (
                              <Badge variant="secondary" className="text-[10px] font-semibold px-1.5 py-0">
                                You
                              </Badge>
                            )}
                          </div>
                          <p className="text-xs text-muted-foreground truncate">{u.email}</p>
                        </div>
                      </div>
                      <Badge
                        variant="outline"
                        className={`text-[10px] font-bold uppercase tracking-wide gap-1 shrink-0 ${meta.badgeClass}`}
                      >
                        <RoleIcon className="h-3 w-3" />
                        {meta.label}
                      </Badge>
                    </div>

                    <div className="grid grid-cols-2 gap-2 pt-2 border-t border-border/60 text-xs">
                      <div>
                        <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                          Designation
                        </p>
                        <p className="font-semibold text-foreground truncate">
                          {u.title || "Not specified"}
                        </p>
                        {u.specialization && (
                          <p className="text-[11px] text-muted-foreground truncate">
                            {u.specialization}
                          </p>
                        )}
                      </div>
                      <div>
                        <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                          Contact &amp; Joined
                        </p>
                        <p className="font-medium text-foreground truncate">{u.phone || "—"}</p>
                        <p className="text-[11px] text-muted-foreground">
                          {formatJoinedDate(u.createdAt)}
                        </p>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2 pt-1">
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => openEditModal(u)}
                        className="min-h-[44px] rounded-xl text-xs font-semibold gap-1.5"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                        Edit
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        disabled={isSelf}
                        onClick={() => setDeletingUser(u)}
                        className="min-h-[44px] rounded-xl text-xs font-semibold gap-1.5 text-destructive hover:text-destructive border-destructive/30 hover:bg-destructive/10 disabled:opacity-40"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Remove
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Desktop Table View (>= 768px) — Rule 3 */}
            <div className="hidden md:block w-full overflow-x-auto">
              <Table className="w-full table-auto">
                <TableHeader>
                  <TableRow className="bg-muted/35 hover:bg-muted/35">
                    <TableHead className="text-[11px] font-bold uppercase tracking-wider pl-5">
                      Employee
                    </TableHead>
                    <TableHead className="text-[11px] font-bold uppercase tracking-wider">
                      Role &amp; Access
                    </TableHead>
                    <TableHead className="text-[11px] font-bold uppercase tracking-wider">
                      Designation
                    </TableHead>
                    <TableHead className="text-[11px] font-bold uppercase tracking-wider">
                      Contact
                    </TableHead>
                    <TableHead className="text-[11px] font-bold uppercase tracking-wider">
                      Joined
                    </TableHead>
                    <TableHead className="sticky right-0 z-20 bg-muted/95 backdrop-blur-xs text-[11px] font-bold uppercase tracking-wider text-right pr-5">
                      Actions
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredUsers.map((u) => {
                    const isSelf = u.email.toLowerCase() === currentEmail;
                    const meta = ROLE_META[u.role] || ROLE_META.receptionist;
                    const RoleIcon = meta.icon;

                    return (
                      <TableRow key={u._id} className="group hover:bg-muted/20">
                        <TableCell className="pl-5 py-3.5 max-w-[240px]">
                          <div className="flex items-center gap-3">
                            <div
                              className={`h-9 w-9 rounded-full flex items-center justify-center text-xs font-extrabold shrink-0 ${meta.iconBg}`}
                            >
                              {getInitials(u.name)}
                            </div>
                            <div className="min-w-0">
                              <div className="flex items-center gap-2">
                                <span className="text-sm font-bold text-foreground truncate" title={u.name}>
                                  {u.name}
                                </span>
                                {isSelf && (
                                  <Badge variant="secondary" className="text-[10px] font-semibold px-1.5 py-0">
                                    You
                                  </Badge>
                                )}
                              </div>
                              <p className="text-xs text-muted-foreground truncate" title={u.email}>
                                {u.email}
                              </p>
                            </div>
                          </div>
                        </TableCell>

                        <TableCell>
                          <Badge
                            variant="outline"
                            className={`text-[10px] font-bold uppercase tracking-wide gap-1 ${meta.badgeClass}`}
                          >
                            <RoleIcon className="h-3 w-3" />
                            {meta.label}
                          </Badge>
                        </TableCell>

                        <TableCell className="max-w-[200px]">
                          {u.title || u.specialization ? (
                            <div className="space-y-0.5">
                              {u.title && (
                                <p className="text-xs font-semibold text-foreground truncate" title={u.title}>
                                  {u.title}
                                </p>
                              )}
                              {u.specialization && (
                                <p className="text-[11px] text-muted-foreground truncate" title={u.specialization}>
                                  {u.specialization}
                                </p>
                              )}
                            </div>
                          ) : (
                            <span className="text-xs text-muted-foreground/60">Not specified</span>
                          )}
                        </TableCell>

                        <TableCell>
                          {u.phone ? (
                            <span className="text-xs text-foreground font-medium whitespace-nowrap">
                              {u.phone}
                            </span>
                          ) : (
                            <span className="text-xs text-muted-foreground/60">—</span>
                          )}
                        </TableCell>

                        <TableCell>
                          <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground whitespace-nowrap">
                            <Calendar className="h-3.5 w-3.5 opacity-70" />
                            {formatJoinedDate(u.createdAt)}
                          </span>
                        </TableCell>

                        <TableCell className="sticky right-0 z-10 bg-card group-hover:bg-muted/30 backdrop-blur-xs shadow-[-6px_0_10px_-4px_rgba(0,0,0,0.06)] text-right pr-5">
                          <div className="inline-flex items-center justify-end gap-1">
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              onClick={() => openEditModal(u)}
                              title="Edit employee details or role"
                              className="h-8 w-8 text-muted-foreground hover:text-foreground"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </Button>
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              disabled={isSelf}
                              onClick={() => setDeletingUser(u)}
                              title={
                                isSelf
                                  ? "You cannot remove your own active account"
                                  : "Remove employee account"
                              }
                              className="h-8 w-8 text-muted-foreground hover:text-destructive disabled:opacity-35"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          </>
        )}
      </div>

      {/* Onboard New Employee Modal */}
      <Dialog
        open={createOpen}
        onOpenChange={(open) => {
          setCreateOpen(open);
          if (!open) resetCreateForm();
        }}
      >
        <DialogContent className="sm:max-w-xl max-h-[92vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-lg font-black">
              <span className="h-8 w-8 rounded-xl bg-primary/15 text-primary flex items-center justify-center">
                <UserPlus className="h-4 w-4" />
              </span>
              Onboard New Employee
            </DialogTitle>
            <DialogDescription className="text-xs">
              Create clinic portal credentials for a newly hired doctor, receptionist, or super-admin.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleCreate} className="space-y-5 pt-2">
            {/* Section 1: Identity & Contact */}
            <div className="space-y-3">
              <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                1. Personal &amp; Contact Details
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5 sm:col-span-2">
                  <Label className="text-xs font-bold">Full Name *</Label>
                  <div className="relative">
                    <User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      value={createForm.name}
                      onChange={(e) => setCreateForm({ ...createForm, name: e.target.value })}
                      placeholder="e.g. Dr. Priya Kulkarni"
                      className="pl-9 h-10 text-xs"
                      required
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-bold">Work Email *</Label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      type="email"
                      value={createForm.email}
                      onChange={(e) => setCreateForm({ ...createForm, email: e.target.value })}
                      placeholder="priya@adaptus.co.in"
                      className="pl-9 h-10 text-xs"
                      required
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-bold">Phone Number</Label>
                  <div className="relative">
                    <Phone className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      value={createForm.phone}
                      onChange={(e) => setCreateForm({ ...createForm, phone: e.target.value })}
                      placeholder="+91 98765 43210"
                      className="pl-9 h-10 text-xs"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Section 2: Role & Clinical Designation */}
            <div className="space-y-3 border-t border-border/60 pt-4">
              <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                2. Role &amp; Clinical Designation
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {(["doctor", "receptionist"] as StaffRole[]).map((roleKey) => {
                  const meta = ROLE_META[roleKey];
                  const Icon = meta.icon;
                  const active = createForm.role === roleKey;
                  return (
                    <button
                      key={roleKey}
                      type="button"
                      onClick={() => setCreateForm({ ...createForm, role: roleKey })}
                      className={`p-3 rounded-xl border text-left transition-all ${
                        active
                          ? "border-primary bg-primary/8 ring-1 ring-primary/30"
                          : "border-border hover:border-primary/40 bg-card"
                      }`}
                    >
                      <div className="flex items-center gap-2 mb-1">
                        <span className={`h-6 w-6 rounded-lg flex items-center justify-center ${meta.iconBg}`}>
                          <Icon className="h-3.5 w-3.5" />
                        </span>
                        <span className="text-xs font-bold text-foreground">{meta.label}</span>
                      </div>
                      <p className="text-[11px] text-muted-foreground leading-snug">
                        {meta.shortDesc}
                      </p>
                    </button>
                  );
                })}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label className="text-xs font-bold">Job Title</Label>
                  <div className="relative">
                    <Briefcase className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
                    <Input
                      value={createForm.title}
                      onChange={(e) => setCreateForm({ ...createForm, title: e.target.value })}
                      placeholder="e.g. Senior Physiotherapist"
                      className="pl-8 h-9 text-xs"
                    />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs font-bold">Specialization</Label>
                  <div className="relative">
                    <Award className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
                    <Input
                      value={createForm.specialization}
                      onChange={(e) =>
                        setCreateForm({ ...createForm, specialization: e.target.value })
                      }
                      placeholder="e.g. Orthopedic & Sports Rehab"
                      className="pl-8 h-9 text-xs"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Section 3: Security Credentials */}
            <div className="space-y-2.5 border-t border-border/60 pt-4">
              <div className="flex items-center justify-between">
                <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                  3. Initial Login Password *
                </p>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={handleGeneratePassword}
                  className="h-7 px-2 text-[11px] font-bold text-primary hover:text-primary gap-1"
                >
                  <Sparkles className="h-3 w-3" />
                  Generate Strong Password
                </Button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label className="text-xs font-bold">Password *</Label>
                  <div className="relative flex gap-2">
                    <div className="relative flex-1">
                      <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                      <Input
                        type={showPassword ? "text" : "password"}
                        value={createForm.password}
                        onChange={(e) => setCreateForm({ ...createForm, password: e.target.value })}
                        placeholder="Minimum 8 characters"
                        className="pl-9 pr-9 h-10 text-xs font-mono"
                        required
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((p) => !p)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                        tabIndex={-1}
                      >
                        {showPassword ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
                      </button>
                    </div>
                    {createForm.password && (
                      <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        onClick={handleCopyPassword}
                        className="h-10 w-10 shrink-0"
                        title="Copy password"
                      >
                        {copiedPwd ? <Check className="h-4 w-4 text-emerald-600" /> : <Copy className="h-4 w-4" />}
                      </Button>
                    )}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-bold">Confirm Password *</Label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      type={showPassword ? "text" : "password"}
                      value={createForm.confirmPassword}
                      onChange={(e) =>
                        setCreateForm({ ...createForm, confirmPassword: e.target.value })
                      }
                      placeholder="Re-enter password"
                      className="pl-9 pr-9 h-10 text-xs font-mono"
                      required
                    />
                  </div>
                </div>
              </div>
              {createForm.confirmPassword &&
                createForm.password !== createForm.confirmPassword && (
                  <p className="text-[11px] font-semibold text-destructive">
                    Passwords do not match.
                  </p>
                )}
              <p className="text-[11px] text-muted-foreground">
                Share these credentials securely with the employee. They can update their password anytime in My Profile.
              </p>
            </div>

            <DialogFooter className="pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setCreateOpen(false)}
                className="rounded-xl text-xs font-semibold"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={creating}
                className="rounded-xl bg-primary hover:bg-primary/90 text-white text-xs font-bold gap-2"
              >
                {creating ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Onboarding...
                  </>
                ) : (
                  <>
                    <UserPlus className="h-4 w-4" />
                    Create Employee Account
                  </>
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Edit Employee Modal */}
      <Dialog open={!!editingUser} onOpenChange={(open) => !open && setEditingUser(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-base font-black">Edit Employee Details</DialogTitle>
            <DialogDescription className="text-xs">
              {editingUser?.email}
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSaveEdit} className="space-y-4 pt-1">
            <div className="space-y-1.5">
              <Label className="text-xs font-bold">Full Name</Label>
              <Input
                value={editForm.name}
                onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                className="h-9 text-xs"
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-bold">Role &amp; Access Level</Label>
              <Select
                value={editForm.role}
                disabled={
                  editingUser?.email.toLowerCase() === currentEmail ||
                  editingUser?.role === "super-admin"
                }
                onValueChange={(value) => setEditForm({ ...editForm, role: value as StaffRole })}
              >
                <SelectTrigger className="w-full h-9 text-xs font-semibold">
                  <SelectValue placeholder="Select role" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="doctor" className="text-xs">
                    Doctor (Full Clinic Access)
                  </SelectItem>
                  <SelectItem value="receptionist" className="text-xs">
                    Receptionist (Appointments &amp; Sessions)
                  </SelectItem>
                  {editingUser?.role === "super-admin" && (
                    <SelectItem value="super-admin" className="text-xs">
                      Super-Admin (Full Access + Staff Management)
                    </SelectItem>
                  )}
                </SelectContent>
              </Select>
              {editingUser?.email.toLowerCase() === currentEmail && (
                <p className="text-[11px] text-muted-foreground">
                  Your own Super-Admin role cannot be downgraded here.
                </p>
              )}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs font-bold">Job Title</Label>
                <Input
                  value={editForm.title}
                  onChange={(e) => setEditForm({ ...editForm, title: e.target.value })}
                  placeholder="Physiotherapist"
                  className="h-9 text-xs"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs font-bold">Phone</Label>
                <Input
                  value={editForm.phone}
                  onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })}
                  placeholder="+91..."
                  className="h-9 text-xs"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-bold">Specialization</Label>
              <Input
                value={editForm.specialization}
                onChange={(e) => setEditForm({ ...editForm, specialization: e.target.value })}
                placeholder="e.g. Neurological Rehabilitation"
                className="h-9 text-xs"
              />
            </div>

            <DialogFooter className="pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setEditingUser(null)}
                className="rounded-xl text-xs font-semibold"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={savingEdit}
                className="rounded-xl bg-primary hover:bg-primary/90 text-white text-xs font-bold"
              >
                {savingEdit ? <Loader2 className="h-4 w-4 animate-spin" /> : "Save Changes"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={!!deletingUser} onOpenChange={(open) => !open && setDeletingUser(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove employee account?</AlertDialogTitle>
            <AlertDialogDescription className="text-xs">
              This will permanently revoke portal access for{" "}
              <span className="font-bold text-foreground">{deletingUser?.name}</span> (
              {deletingUser?.email}). This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting} className="rounded-xl text-xs">
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={handleConfirmDelete}
              disabled={deleting}
              className="rounded-xl bg-destructive hover:bg-destructive/90 text-white text-xs"
            >
              {deleting ? "Removing..." : "Remove Employee"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
