import { useState, type FormEvent } from "react"
import { TriangleAlert, CircleCheck, UserRound, KeyRound } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { getCurrentUser, updateProfile, updatePassword, roleLabel } from "@/lib/auth"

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

export default function AccountSettings() {
  const currentUser = getCurrentUser()

  const [name, setName] = useState(currentUser?.name ?? "")
  const [email, setEmail] = useState(currentUser?.email ?? "")
  const [profileSaving, setProfileSaving] = useState(false)
  const [profileError, setProfileError] = useState("")
  const [profileSuccess, setProfileSuccess] = useState(false)

  const [currentPassword, setCurrentPassword] = useState("")
  const [newPassword, setNewPassword] = useState("")
  const [passwordSaving, setPasswordSaving] = useState(false)
  const [passwordError, setPasswordError] = useState("")
  const [passwordSuccess, setPasswordSuccess] = useState(false)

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

  if (!currentUser) return null

  return (
    <div>
      <h2 className="font-heading text-2xl font-semibold tracking-tight text-foreground">
        Account Settings
      </h2>
      <p className="mt-1 text-muted-foreground">
        Manage your profile information and password.
      </p>

      <div className="mt-6 flex items-center gap-4 rounded-xl border border-border/60 bg-background p-5">
        <span className="flex size-16 shrink-0 items-center justify-center rounded-full bg-primary/10 font-heading text-xl font-semibold text-primary ring-1 ring-primary/15">
          {initials(currentUser.name)}
        </span>
        <div>
          <h3 className="font-heading text-xl font-semibold tracking-tight text-foreground">
            {currentUser.name}
          </h3>
          <Badge variant={currentUser.role === "admin" ? "default" : "secondary"} className="mt-2">
            {roleLabel(currentUser.role)}
          </Badge>
        </div>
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
    </div>
  )
}
