import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from "react"
import { useNavigate } from "react-router-dom"
import {
  TriangleAlert,
  CircleCheck,
  UserRound,
  KeyRound,
  Monitor,
  LogOut,
  ChevronLeft,
  ChevronRight,
  Camera,
  Trash2,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import {
  getCurrentUser,
  updateProfile,
  updatePassword,
  uploadProfilePhoto,
  removeProfilePhoto,
  clearToken,
  roleLabel,
} from "@/lib/auth"
import { getSessions, revokeSession, type Session } from "@/lib/sessions"

function getErrorMessage(error: unknown) {
  return error instanceof Error ? error.message : "Something went wrong. Please try again."
}

function initials(name: string) {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("")
}

const SESSIONS_PER_PAGE = 5

function formatDateTime(iso: string) {
  return new Date(iso).toLocaleString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  })
}

export default function AccountSettings() {
  const currentUser = getCurrentUser()
  const navigate = useNavigate()

  const [name, setName] = useState(currentUser?.name ?? "")
  const [email, setEmail] = useState(currentUser?.email ?? "")
  const [profileSaving, setProfileSaving] = useState(false)
  const [profileError, setProfileError] = useState("")
  const [profileSuccess, setProfileSuccess] = useState(false)
  const [profilePhotoUrl, setProfilePhotoUrl] = useState(currentUser?.profile_photo_url ?? null)
  const [photoLoadFailed, setPhotoLoadFailed] = useState(false)
  const [photoSaving, setPhotoSaving] = useState(false)
  const [photoError, setPhotoError] = useState("")
  const photoInputRef = useRef<HTMLInputElement>(null)

  const [currentPassword, setCurrentPassword] = useState("")
  const [newPassword, setNewPassword] = useState("")
  const [passwordSaving, setPasswordSaving] = useState(false)
  const [passwordError, setPasswordError] = useState("")
  const [passwordSuccess, setPasswordSuccess] = useState(false)

  const [sessions, setSessions] = useState<Session[]>([])
  const [sessionsLoading, setSessionsLoading] = useState(true)
  const [sessionsError, setSessionsError] = useState("")
  const [revokingId, setRevokingId] = useState<number | null>(null)
  const [sessionsPage, setSessionsPage] = useState(1)

  function loadSessions() {
    setSessionsLoading(true)
    setSessionsError("")
    getSessions()
      .then(setSessions)
      .catch((error: unknown) => setSessionsError(getErrorMessage(error)))
      .finally(() => setSessionsLoading(false))
  }

  useEffect(() => {
    loadSessions()
  }, [])

  useEffect(() => {
    setPhotoLoadFailed(false)
  }, [profilePhotoUrl])

  const sessionsTotalPages = Math.max(1, Math.ceil(sessions.length / SESSIONS_PER_PAGE))
  const paginatedSessions = sessions.slice(
    (sessionsPage - 1) * SESSIONS_PER_PAGE,
    sessionsPage * SESSIONS_PER_PAGE
  )

  useEffect(() => {
    setSessionsPage((prev) => Math.min(prev, sessionsTotalPages))
  }, [sessionsTotalPages])

  async function handleRevokeSession(session: Session) {
    setRevokingId(session.id)
    try {
      await revokeSession(session.id)
      if (session.isCurrent) {
        clearToken()
        navigate("/login")
        return
      }
      setSessions((prev) => prev.filter((entry) => entry.id !== session.id))
    } catch (error) {
      setSessionsError(getErrorMessage(error))
    } finally {
      setRevokingId(null)
    }
  }

  async function handleProfileSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setProfileSaving(true)
    setProfileError("")
    setProfileSuccess(false)

    try {
      await updateProfile(name, email)
      setProfileSuccess(true)
    } catch (error) {
      setProfileError(getErrorMessage(error))
    } finally {
      setProfileSaving(false)
    }
  }

  async function handlePasswordSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setPasswordSaving(true)
    setPasswordError("")
    setPasswordSuccess(false)

    try {
      await updatePassword(currentPassword, newPassword)
      setCurrentPassword("")
      setNewPassword("")
      setPasswordSuccess(true)
    } catch (error) {
      setPasswordError(getErrorMessage(error))
    } finally {
      setPasswordSaving(false)
    }
  }

  async function handlePhotoChange(event: ChangeEvent<HTMLInputElement>) {
    const photo = event.target.files?.[0]
    event.target.value = ""
    if (!photo) return

    if (!["image/jpeg", "image/png", "image/webp"].includes(photo.type)) {
      setPhotoError("Choose a JPG, PNG, or WebP image.")
      return
    }
    if (photo.size > 2 * 1024 * 1024) {
      setPhotoError("The profile photo must be 2 MB or smaller.")
      return
    }

    setPhotoSaving(true)
    setPhotoError("")
    try {
      const user = await uploadProfilePhoto(photo)
      setProfilePhotoUrl(user.profile_photo_url)
    } catch (error) {
      setPhotoError(getErrorMessage(error))
    } finally {
      setPhotoSaving(false)
    }
  }

  async function handleRemovePhoto() {
    setPhotoSaving(true)
    setPhotoError("")
    try {
      await removeProfilePhoto()
      setProfilePhotoUrl(null)
    } catch (error) {
      setPhotoError(getErrorMessage(error))
    } finally {
      setPhotoSaving(false)
    }
  }

  if (!currentUser) return null

  return (
    <div>
      <h2 className="font-heading text-2xl font-semibold tracking-tight text-foreground">
        Account Settings
      </h2>
      <p className="mt-1 text-muted-foreground">
        Manage your profile information and password.
      </p>

      <div className="mt-6 flex flex-wrap items-center gap-4 rounded-xl border border-border/60 bg-background p-5">
        <Avatar className="size-16">
          {profilePhotoUrl && !photoLoadFailed ? (
            <img
              src={profilePhotoUrl}
              alt={currentUser.name}
              className="size-full rounded-full object-cover"
              onError={() => setPhotoLoadFailed(true)}
            />
          ) : (
            <AvatarFallback className="bg-primary/10 font-heading text-xl font-semibold text-primary">
              {initials(currentUser.name)}
            </AvatarFallback>
          )}
        </Avatar>
        <div className="min-w-0 flex-1">
          <h3 className="font-heading text-xl font-semibold tracking-tight text-foreground">
            {currentUser.name}
          </h3>
          <Badge variant={currentUser.role === "admin" ? "default" : "secondary"} className="mt-2">
            {roleLabel(currentUser.role)}
          </Badge>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <input
            ref={photoInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="sr-only"
            onChange={handlePhotoChange}
          />
          <Button
            type="button"
            variant="outline"
            disabled={photoSaving}
            onClick={() => photoInputRef.current?.click()}
          >
            <Camera />
            {photoSaving ? "Uploading…" : profilePhotoUrl ? "Change photo" : "Upload photo"}
          </Button>
          {profilePhotoUrl && (
            <Button
              type="button"
              variant="ghost"
              disabled={photoSaving}
              onClick={handleRemovePhoto}
              className="text-destructive hover:text-destructive"
            >
              <Trash2 />
              Remove
            </Button>
          )}
        </div>
        <p className="basis-full text-xs text-muted-foreground">
          JPG, PNG, or WebP. Maximum file size 2 MB.
        </p>
        {photoError && (
          <div className="flex basis-full items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
            <TriangleAlert className="mt-0.5 size-4 shrink-0" />
            {photoError}
          </div>
        )}
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-border/60 bg-background p-5">
          <div className="flex items-center gap-2">
            <span className="flex size-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <UserRound className="size-4" />
            </span>
            <h3 className="font-heading text-base font-semibold text-foreground">
              Profile Information
            </h3>
          </div>
          <p className="mt-1 text-sm text-muted-foreground">
            Update your display name and email address.
          </p>

          <form onSubmit={handleProfileSubmit} className="mt-4 flex flex-col gap-4">
            <div className="flex flex-col gap-2">
              <Label htmlFor="profileName">Name</Label>
              <Input
                id="profileName"
                value={name}
                onChange={(event) => {
                  setName(event.target.value)
                  setProfileSuccess(false)
                }}
                required
              />
            </div>

            <div className="flex flex-col gap-2">
              <Label htmlFor="profileEmail">Email</Label>
              <Input
                id="profileEmail"
                type="email"
                value={email}
                onChange={(event) => {
                  setEmail(event.target.value)
                  setProfileSuccess(false)
                }}
                required
              />
            </div>

            {profileError && (
              <div className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
                <TriangleAlert className="mt-0.5 size-4 shrink-0" />
                {profileError}
              </div>
            )}

            {profileSuccess && (
              <div className="flex items-start gap-2 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-sm text-emerald-700 dark:text-emerald-400">
                <CircleCheck className="mt-0.5 size-4 shrink-0" />
                Profile updated.
              </div>
            )}

            <div>
              <Button type="submit" disabled={profileSaving}>
                {profileSaving ? "Saving…" : "Save Changes"}
              </Button>
            </div>
          </form>
        </div>

        <div className="rounded-xl border border-border/60 bg-background p-5">
          <div className="flex items-center gap-2">
            <span className="flex size-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <KeyRound className="size-4" />
            </span>
            <h3 className="font-heading text-base font-semibold text-foreground">
              Change Password
            </h3>
          </div>
          <p className="mt-1 text-sm text-muted-foreground">
            Choose a strong password you don't use elsewhere.
          </p>

          <form onSubmit={handlePasswordSubmit} className="mt-4 flex flex-col gap-4">
            <div className="flex flex-col gap-2">
              <Label htmlFor="currentPassword">Current Password</Label>
              <Input
                id="currentPassword"
                type="password"
                value={currentPassword}
                onChange={(event) => {
                  setCurrentPassword(event.target.value)
                  setPasswordSuccess(false)
                }}
                required
              />
            </div>

            <div className="flex flex-col gap-2">
              <Label htmlFor="newPassword">New Password</Label>
              <Input
                id="newPassword"
                type="password"
                placeholder="At least 8 characters"
                value={newPassword}
                onChange={(event) => {
                  setNewPassword(event.target.value)
                  setPasswordSuccess(false)
                }}
                minLength={8}
                required
              />
            </div>

            {passwordError && (
              <div className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
                <TriangleAlert className="mt-0.5 size-4 shrink-0" />
                {passwordError}
              </div>
            )}

            {passwordSuccess && (
              <div className="flex items-start gap-2 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-sm text-emerald-700 dark:text-emerald-400">
                <CircleCheck className="mt-0.5 size-4 shrink-0" />
                Password updated.
              </div>
            )}

            <div>
              <Button type="submit" disabled={passwordSaving}>
                {passwordSaving ? "Saving…" : "Update Password"}
              </Button>
            </div>
          </form>
        </div>
      </div>

      <div className="mt-6 rounded-xl border border-border/60 bg-background p-5">
        <div className="flex items-center gap-2">
          <span className="flex size-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
            <Monitor className="size-4" />
          </span>
          <h3 className="font-heading text-base font-semibold text-foreground">
            Active Sessions
          </h3>
        </div>
        <p className="mt-1 text-sm text-muted-foreground">
          Devices currently signed in to your account. Log out of any you don't recognize.
        </p>

        <div className="mt-4">
          {sessionsLoading ? (
            <p className="py-6 text-center text-sm text-muted-foreground">Loading sessions…</p>
          ) : sessionsError ? (
            <div className="flex flex-col items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
              <div className="flex items-start gap-2">
                <TriangleAlert className="mt-0.5 size-4 shrink-0" />
                {sessionsError}
              </div>
              <Button type="button" variant="outline" size="sm" onClick={loadSessions}>
                Try again
              </Button>
            </div>
          ) : sessions.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted-foreground">No active sessions.</p>
          ) : (
            <ul className="flex flex-col divide-y divide-border/60">
              {paginatedSessions.map((session) => (
                <li
                  key={session.id}
                  className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-medium text-foreground">
                        {session.device}
                      </span>
                      {session.isCurrent && (
                        <Badge variant="secondary" className="text-xs">
                          This device
                        </Badge>
                      )}
                    </div>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      {session.ipAddress ?? "Unknown IP"} · Last active{" "}
                      {formatDateTime(session.lastActiveAt)}
                    </p>
                  </div>

                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={revokingId === session.id}
                    onClick={() => handleRevokeSession(session)}
                  >
                    <LogOut />
                    {revokingId === session.id
                      ? "Logging out…"
                      : session.isCurrent
                        ? "Log out"
                        : "Revoke"}
                  </Button>
                </li>
              ))}
            </ul>
          )}

          {!sessionsLoading && !sessionsError && sessions.length > 0 && sessionsTotalPages > 1 && (
            <div className="mt-4 flex items-center justify-between gap-4">
              <p className="text-sm text-muted-foreground">
                Page {sessionsPage} of {sessionsTotalPages}
              </p>
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={sessionsPage === 1}
                  onClick={() => setSessionsPage((prev) => Math.max(1, prev - 1))}
                >
                  <ChevronLeft />
                  Previous
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={sessionsPage === sessionsTotalPages}
                  onClick={() => setSessionsPage((prev) => Math.min(sessionsTotalPages, prev + 1))}
                >
                  Next
                  <ChevronRight />
                </Button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
