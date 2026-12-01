"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  User,
  Mail,
  Phone,
  Briefcase,
  Stethoscope,
  ShieldCheck,
  Lock,
  KeyRound,
  Eye,
  EyeOff,
  Save,
  Loader2,
  CheckCircle2,
  Timer,
  RefreshCw,
  Calendar,
  Award,
  Copy,
  Check,
  LogOut,
  Users,
  RotateCcw,
  ShieldAlert,
  Sparkles,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  InputOTP,
  InputOTPGroup,
  InputOTPSlot,
} from "@/components/ui/input-otp";
import { toast } from "sonner";
import {
  AdminProfile,
  confirmPasswordChange,
  getAdminProfile,
  logoutSession,
  requestPasswordChangeOtp,
  updateAdminProfile,
} from "@/services/authSessionService";

function getInitials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "ST";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function formatDate(iso?: string) {
  if (!iso) return "Active Account";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "Active Account";
  return d.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
}

function getPasswordChecks(pwd: string) {
  return [
    { label: "At least 8 characters", ok: pwd.length >= 8 },
    { label: "Uppercase letter", ok: /[A-Z]/.test(pwd) },
    { label: "Number", ok: /[0-9]/.test(pwd) },
    { label: "Special character", ok: /[^A-Za-z0-9]/.test(pwd) },
  ];
}

function getPermissionsForRole(role: string) {
  const normalized = role.toLowerCase();
  if (normalized === "super-admin") {
    return [
      { module: "Clinical Care", scope: "Dashboard, Appointments & Patient Records", allowed: true },
      { module: "Operations", scope: "Session Queue & Payment Ledger", allowed: true },
      { module: "Insights", scope: "Clinic Analytics & Reports", allowed: true },
      { module: "Master Controls", scope: "Website Content, Pricing & Branding", allowed: true },
      { module: "Staff Directory", scope: "Onboard, Edit & Remove Employees", allowed: true },
    ];
  }
  if (normalized === "receptionist") {
    return [
      { module: "Clinical Care", scope: "Appointments & Front-Desk Check-In", allowed: true },
      { module: "Operations", scope: "Session Queue & Check-Out", allowed: true },
      { module: "Insights", scope: "Clinic Analytics & Reports", allowed: false },
      { module: "Master Controls", scope: "Website Content, Pricing & Branding", allowed: false },
      { module: "Staff Directory", scope: "Onboard, Edit & Remove Employees", allowed: false },
    ];
  }
  return [
    { module: "Clinical Care", scope: "Dashboard, Appointments & Patient Records", allowed: true },
    { module: "Operations", scope: "Session Queue & Payment Ledger", allowed: true },
    { module: "Insights", scope: "Clinic Analytics & Reports", allowed: true },
    { module: "Master Controls", scope: "Website Content, Pricing & Branding", allowed: true },
    { module: "Staff Directory", scope: "Onboard, Edit & Remove Employees", allowed: false },
  ];
}

export default function AdminProfilePage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [savingProfile, setSavingProfile] = useState(false);
  const [copiedEmail, setCopiedEmail] = useState(false);

  const [initialProfile, setInitialProfile] = useState<AdminProfile | null>(null);
  const [profile, setProfile] = useState<AdminProfile>({
    email: "",
    name: "",
    phone: "",
    title: "",
    specialization: "",
    role: "doctor",
  });

  // 2FA Password Change state
  const [pwdStep, setPwdStep] = useState<"current" | "otp">("current");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [otp, setOtp] = useState("");
  const [showCurrentPwd, setShowCurrentPwd] = useState(false);
  const [showNewPwd, setShowNewPwd] = useState(false);
  const [pwdLoading, setPwdLoading] = useState(false);
  const [countdown, setCountdown] = useState(0);
  const [signingOut, setSigningOut] = useState(false);

  useEffect(() => {
    getAdminProfile()
      .then((data) => {
        setProfile(data);
        setInitialProfile(data);
        if (data.name) {
          localStorage.setItem("admin_name", data.name);
        }
      })
      .catch((err) => {
        toast.error(err.message || "Could not load profile");
      })
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (countdown <= 0) return;
    const t = setTimeout(() => setCountdown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [countdown]);

  const isDirty = useMemo(() => {
    if (!initialProfile) return false;
    return (
      profile.name !== initialProfile.name ||
      (profile.phone || "") !== (initialProfile.phone || "") ||
      (profile.title || "") !== (initialProfile.title || "") ||
      (profile.specialization || "") !== (initialProfile.specialization || "")
    );
  }, [profile, initialProfile]);

  const permissions = useMemo(() => getPermissionsForRole(profile.role), [profile.role]);
  const pwdChecks = useMemo(() => getPasswordChecks(newPassword), [newPassword]);

  const handleCopyEmail = async () => {
    if (!profile.email) return;
    await navigator.clipboard.writeText(profile.email);
    setCopiedEmail(true);
    toast.success("Email copied to clipboard");
    setTimeout(() => setCopiedEmail(false), 1800);
  };

  const handleResetProfile = () => {
    if (initialProfile) {
      setProfile(initialProfile);
      toast.info("Reverted unsaved profile changes");
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile.name.trim() || profile.name.trim().length < 2) {
      toast.error("Please enter a valid name (at least 2 characters).");
      return;
    }

    setSavingProfile(true);
    try {
      const updated = await updateAdminProfile({
        name: profile.name,
        phone: profile.phone,
        title: profile.title,
        specialization: profile.specialization,
      });
      setProfile(updated);
      setInitialProfile(updated);
      localStorage.setItem("admin_name", updated.name);
      window.dispatchEvent(new Event("admin-profile-updated"));
      toast.success("Profile updated successfully!");
    } catch (err: any) {
      toast.error(err.message || "Failed to update profile");
    } finally {
      setSavingProfile(false);
    }
  };

  const handleRequestOtp = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!currentPassword) {
      toast.error("Please enter your current password.");
      return;
    }

    setPwdLoading(true);
    try {
      const msg = await requestPasswordChangeOtp(currentPassword);
      setPwdStep("otp");
      setCountdown(60);
      toast.success(msg || "2FA verification code sent to your email.");
    } catch (err: any) {
      toast.error(err.message || "Failed to send 2FA code");
    } finally {
      setPwdLoading(false);
    }
  };

  const handleConfirmPasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    if (otp.length !== 6) {
      toast.error("Please enter the 6-digit 2FA verification code.");
      return;
    }
    if (newPassword.length < 8) {
      toast.error("New password must be at least 8 characters long.");
      return;
    }
    if (newPassword !== confirmPassword) {
      toast.error("New password and confirmation do not match.");
      return;
    }

    setPwdLoading(true);
    try {
      const msg = await confirmPasswordChange(otp, newPassword);
      toast.success(msg || "Password changed successfully!");
      setPwdStep("current");
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setOtp("");
      setCountdown(0);
    } catch (err: any) {
      toast.error(err.message || "Failed to update password");
    } finally {
      setPwdLoading(false);
    }
  };

  const handleSignOut = async () => {
    setSigningOut(true);
    try {
      await logoutSession();
      router.push("/login");
    } catch {
      router.push("/login");
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-3">
        <Loader2 className="h-8 w-8 text-primary animate-spin" />
        <p className="text-xs text-muted-foreground font-semibold">Loading staff profile...</p>
      </div>
    );
  }

  return (
    <div className="w-full space-y-6 pb-16">
      {/* Full-Width Hero Profile Banner */}
      <div className="bg-gradient-to-br from-primary/10 via-secondary/5 to-transparent border border-border rounded-2xl p-6 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5 shadow-xs">
        <div className="flex items-center gap-4 min-w-0">
          <div className="w-16 h-16 rounded-2xl bg-primary text-white flex items-center justify-center text-xl font-black shadow-sm shrink-0">
            {getInitials(profile.name || "Staff")}
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap mb-1">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-primary/15 text-primary text-[11px] font-bold uppercase tracking-wider">
                <ShieldCheck className="h-3 w-3" />
                {profile.role}
              </span>
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 text-[11px] font-semibold">
                <CheckCircle2 className="h-3 w-3" />
                Email 2FA Active
              </span>
            </div>
            <h1 className="text-xl sm:text-2xl font-black tracking-tight text-foreground truncate">
              {profile.name || "Staff Profile"}
            </h1>
            <p className="text-xs text-muted-foreground mt-0.5 truncate">
              {[profile.title, profile.specialization, profile.email].filter(Boolean).join(" • ")}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap shrink-0">
          {profile.role.toLowerCase() === "super-admin" && (
            <Button asChild variant="outline" size="sm" className="h-9 rounded-xl text-xs font-semibold gap-1.5">
              <Link href="/admin/users">
                <Users className="h-3.5 w-3.5" />
                Manage Staff
              </Link>
            </Button>
          )}
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleSignOut}
            disabled={signingOut}
            className="h-9 rounded-xl text-xs font-semibold gap-1.5 text-destructive hover:text-destructive border-destructive/30 hover:bg-destructive/10"
          >
            {signingOut ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <LogOut className="h-3.5 w-3.5" />}
            Sign Out
          </Button>
        </div>
      </div>

      {/* 4-Card Account Overview Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-card border border-border rounded-2xl p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
              Access Role
            </span>
            <span className="h-8 w-8 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
              <ShieldCheck className="h-4 w-4" />
            </span>
          </div>
          <p className="text-lg font-black text-foreground mt-2 uppercase">{profile.role}</p>
          <p className="text-[11px] text-muted-foreground mt-0.5">Role-based portal access</p>
        </div>

        <div className="bg-card border border-border rounded-2xl p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
              Designation
            </span>
            <span className="h-8 w-8 rounded-xl bg-sky-500/12 text-sky-700 dark:text-sky-300 flex items-center justify-center">
              <Briefcase className="h-4 w-4" />
            </span>
          </div>
          <p className="text-lg font-black text-foreground mt-2 truncate">
            {profile.title || "Not Set"}
          </p>
          <p className="text-[11px] text-muted-foreground mt-0.5 truncate">
            {profile.specialization || "Add specialization below"}
          </p>
        </div>

        <div className="bg-card border border-border rounded-2xl p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
              2FA Security
            </span>
            <span className="h-8 w-8 rounded-xl bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 flex items-center justify-center">
              <KeyRound className="h-4 w-4" />
            </span>
          </div>
          <p className="text-lg font-black text-foreground mt-2">Email OTP</p>
          <p className="text-[11px] text-muted-foreground mt-0.5 truncate">{profile.email}</p>
        </div>

        <div className="bg-card border border-border rounded-2xl p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
              Member Since
            </span>
            <span className="h-8 w-8 rounded-xl bg-amber-500/12 text-amber-700 dark:text-amber-300 flex items-center justify-center">
              <Calendar className="h-4 w-4" />
            </span>
          </div>
          <p className="text-lg font-black text-foreground mt-2">{formatDate(profile.createdAt)}</p>
          <p className="text-[11px] text-muted-foreground mt-0.5">Verified clinic staff</p>
        </div>
      </div>

      {/* Main 12-Column Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Profile Form + Role Permissions (7 cols) */}
        <div className="lg:col-span-7 space-y-6">
          <form
            onSubmit={handleSaveProfile}
            className="bg-card border border-border rounded-2xl p-6 shadow-xs space-y-5"
          >
            <div className="border-b border-border/60 pb-3 flex items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-bold text-foreground flex items-center gap-2">
                  <User className="h-4 w-4 text-primary" />
                  Personal &amp; Clinical Profile
                </h2>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Manage how your name, clinical title, and contact information appear across the clinic desk.
                </p>
              </div>
              {isDirty && (
                <Badge variant="outline" className="text-[10px] font-bold bg-amber-500/10 text-amber-700 border-amber-500/30">
                  Unsaved Changes
                </Badge>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5 sm:col-span-2">
                <Label className="text-xs font-bold text-foreground">Full Name *</Label>
                <div className="relative">
                  <User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    value={profile.name}
                    onChange={(e) => setProfile({ ...profile, name: e.target.value })}
                    placeholder="e.g. Dr. Shubham Sharma"
                    className="pl-9 h-10 text-xs font-semibold"
                    required
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-bold text-foreground">Work Email (Login ID)</Label>
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      value={profile.email}
                      disabled
                      className="pl-9 h-10 text-xs bg-muted/50 text-muted-foreground"
                    />
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    onClick={handleCopyEmail}
                    title="Copy email"
                    className="h-10 w-10 shrink-0"
                  >
                    {copiedEmail ? <Check className="h-4 w-4 text-emerald-600" /> : <Copy className="h-4 w-4" />}
                  </Button>
                </div>
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-bold text-foreground">Phone Number</Label>
                <div className="relative">
                  <Phone className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    value={profile.phone}
                    onChange={(e) => setProfile({ ...profile, phone: e.target.value })}
                    placeholder="+91 98765 43210"
                    className="pl-9 h-10 text-xs"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-bold text-foreground">Professional Title</Label>
                <div className="relative">
                  <Briefcase className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    value={profile.title}
                    onChange={(e) => setProfile({ ...profile, title: e.target.value })}
                    placeholder="e.g. Lead Physiotherapist"
                    className="pl-9 h-10 text-xs"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-bold text-foreground">Clinical Specialization</Label>
                <div className="relative">
                  <Stethoscope className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    value={profile.specialization}
                    onChange={(e) => setProfile({ ...profile, specialization: e.target.value })}
                    placeholder="e.g. Spine & Sports Rehab"
                    className="pl-9 h-10 text-xs"
                  />
                </div>
              </div>
            </div>

            <div className="pt-2 flex items-center justify-end gap-2.5 border-t border-border/60">
              {isDirty && (
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleResetProfile}
                  className="gap-1.5 rounded-xl h-10 px-4 text-xs font-semibold"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Reset
                </Button>
              )}
              <Button
                type="submit"
                disabled={savingProfile}
                className="gap-2 bg-primary hover:bg-primary/90 text-white rounded-xl h-10 px-5 text-xs font-bold shadow-xs"
              >
                {savingProfile ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Saving...
                  </>
                ) : (
                  <>
                    <Save className="h-4 w-4" />
                    Save Profile Changes
                  </>
                )}
              </Button>
            </div>
          </form>

          {/* Role & Portal Permissions Card */}
          <div className="bg-card border border-border rounded-2xl p-6 shadow-xs space-y-4">
            <div className="border-b border-border/60 pb-3 flex items-center justify-between">
              <div>
                <h2 className="text-base font-bold text-foreground flex items-center gap-2">
                  <Award className="h-4 w-4 text-primary" />
                  Role &amp; Portal Permissions
                </h2>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Modules enabled for your assigned <span className="font-semibold uppercase">{profile.role}</span> role.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {permissions.map((perm) => (
                <div
                  key={perm.module}
                  className={`p-3 rounded-xl border flex items-start gap-2.5 ${
                    perm.allowed
                      ? "bg-emerald-500/5 border-emerald-500/25"
                      : "bg-muted/30 border-border/60 opacity-65"
                  }`}
                >
                  {perm.allowed ? (
                    <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                  ) : (
                    <ShieldAlert className="h-4 w-4 text-muted-foreground shrink-0 mt-0.5" />
                  )}
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-foreground">{perm.module}</p>
                    <p className="text-[11px] text-muted-foreground leading-snug">{perm.scope}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right Column: 2FA Password Change + Account Security Info (5 cols) */}
        <div className="lg:col-span-5 space-y-6">
          <div className="bg-card border border-border rounded-2xl p-6 shadow-xs space-y-5">
            <div className="border-b border-border/60 pb-3">
              <h2 className="text-base font-bold text-foreground flex items-center gap-2">
                <Lock className="h-4 w-4 text-primary" />
                Password &amp; 2FA Verification
              </h2>
              <p className="text-xs text-muted-foreground mt-0.5">
                Email two-factor verification is required before updating your password.
              </p>
            </div>

            {pwdStep === "current" ? (
              <form onSubmit={handleRequestOtp} className="space-y-4">
                <div className="space-y-1.5">
                  <Label className="text-xs font-bold text-foreground">Current Password</Label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      type={showCurrentPwd ? "text" : "password"}
                      value={currentPassword}
                      onChange={(e) => setCurrentPassword(e.target.value)}
                      placeholder="Enter your current password"
                      className="pl-9 pr-9 h-10 text-xs"
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowCurrentPwd((p) => !p)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                      tabIndex={-1}
                    >
                      {showCurrentPwd ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
                    </button>
                  </div>
                </div>

                <Button
                  type="submit"
                  disabled={pwdLoading || !currentPassword}
                  className="w-full gap-2 bg-primary hover:bg-primary/90 text-white rounded-xl h-10 text-xs font-bold shadow-xs"
                >
                  {pwdLoading ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Sending 2FA Code...
                    </>
                  ) : (
                    <>
                      <KeyRound className="h-4 w-4" />
                      Send 2FA Verification Code
                    </>
                  )}
                </Button>

                <div className="p-3 rounded-xl bg-muted/40 border border-border/60 text-[11px] text-muted-foreground leading-relaxed">
                  A 6-digit verification code will be sent to{" "}
                  <span className="font-semibold text-foreground">{profile.email}</span> to confirm your identity.
                </div>
              </form>
            ) : (
              <form onSubmit={handleConfirmPasswordChange} className="space-y-4">
                <div className="space-y-2">
                  <Label className="text-xs font-bold text-foreground block">
                    6-Digit Email 2FA Code
                  </Label>
                  <div className="flex justify-center py-1">
                    <InputOTP maxLength={6} value={otp} onChange={setOtp} disabled={pwdLoading}>
                      <InputOTPGroup className="gap-1.5">
                        {[0, 1, 2, 3, 4, 5].map((i) => (
                          <InputOTPSlot
                            key={i}
                            index={i}
                            className="w-10 h-11 text-base font-bold border rounded-lg bg-background"
                          />
                        ))}
                      </InputOTPGroup>
                    </InputOTP>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-bold text-foreground">New Password</Label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      type={showNewPwd ? "text" : "password"}
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="Minimum 8 characters"
                      className="pl-9 pr-9 h-10 text-xs"
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowNewPwd((p) => !p)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                      tabIndex={-1}
                    >
                      {showNewPwd ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
                    </button>
                  </div>

                  {newPassword && (
                    <div className="grid grid-cols-2 gap-1.5 pt-1">
                      {pwdChecks.map((check) => (
                        <div
                          key={check.label}
                          className={`flex items-center gap-1.5 text-[11px] ${
                            check.ok ? "text-emerald-600 font-semibold" : "text-muted-foreground"
                          }`}
                        >
                          <CheckCircle2 className={`h-3 w-3 ${check.ok ? "opacity-100" : "opacity-35"}`} />
                          {check.label}
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-bold text-foreground">Confirm New Password</Label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      type={showNewPwd ? "text" : "password"}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Re-enter new password"
                      className="pl-9 h-10 text-xs"
                      required
                    />
                  </div>
                </div>

                <Button
                  type="submit"
                  disabled={pwdLoading}
                  className="w-full gap-2 bg-primary hover:bg-primary/90 text-white rounded-xl h-10 text-xs font-bold shadow-xs"
                >
                  {pwdLoading ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Updating Password...
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="h-4 w-4" />
                      Verify 2FA &amp; Update Password
                    </>
                  )}
                </Button>

                <div className="flex items-center justify-between text-xs pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      setPwdStep("current");
                      setOtp("");
                    }}
                    className="text-muted-foreground hover:text-foreground font-semibold"
                  >
                    Cancel
                  </button>
                  {countdown > 0 ? (
                    <span className="inline-flex items-center gap-1 text-muted-foreground font-medium">
                      <Timer className="h-3.5 w-3.5" /> Resend in {countdown}s
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleRequestOtp()}
                      className="inline-flex items-center gap-1 text-primary hover:underline font-bold"
                    >
                      <RefreshCw className="h-3.5 w-3.5" /> Resend Code
                    </button>
                  )}
                </div>
              </form>
            )}
          </div>

          {/* Account & Security Tips Card */}
          <div className="bg-card border border-border rounded-2xl p-6 shadow-xs space-y-3">
            <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-primary" />
              Account Security Checklist
            </h3>
            <ul className="space-y-2.5 text-xs text-muted-foreground">
              <li className="flex items-start gap-2">
                <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                <span>Your login email is protected with email-based 2FA verification for password updates.</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                <span>Keep your clinical title and phone updated so patients and front-desk staff can identify you accurately.</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                <span>Use Sign Out when stepping away from shared clinic reception desks.</span>
              </li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
