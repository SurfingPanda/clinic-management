 import { useEffect, useState, type FormEvent } from "react"
import {
  UserPlus,
  UserCog,
  UserRound,
  KeyRound,
  Ban,
  CircleCheck,
  TriangleAlert,
  Mail,
  Lock,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from "@/components/ui/select"
import {
  Dialog,
  DialogTrigger,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  DialogClose,
} from "@/components/ui/dialog"
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from "@/components/ui/table"
import {
  useSortableTable,
  SortableTableHead,
  corporateHeaderRowClass,
  zebraRowClass,
  RowActions,
  RowActionButton,
  TableRangeFooter,
  gradientButtonClass,
} from "@/components/dashboard/table-kit"
import { SectionLabel, FormSection } from "@/components/dashboard/form-kit"
import { getUsers, addUser, resetUserPassword, setUserActive, type ManagedUser } from "@/lib/users"
import { getCurrentUser, roleLabel, type UserRole } from "@/lib/auth"

const ROLE_OPTIONS = [
  { value: "staff", label: "Nurse" },
  { value: "admin", label: "Admin" },
] as const

const EMPTY_ADD_FORM = { name: "", email: "", password: "", role: "staff" as UserRole }
const ITEMS_PER_PAGE = 10

type SortColumn = "name" | "email" | "role" | "status" | "createdAt"

function getSortValue(user: ManagedUser, column: SortColumn): string {
  switch (column) {
    case "name":
      return user.name.toLowerCase()
    case "email":
      return user.email.toLowerCase()
    case "role":
      return roleLabel(user.role).toLowerCase()
    case "status":
      return user.isActive ? "active" : "disabled"
    case "createdAt":
      return user.createdAt
  }
}

function getErrorMessage(error: unknown) {
  return error instanceof Error ? error.message : "Something went wrong. Please try again."
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  })
}

function initialsOf(name: string) {
  const parts = name.trim().split(/\s+/)
  return ((parts[0]?.[0] ?? "") + (parts[1]?.[0] ?? "")).toUpperCase() || "?"
}

export default function ManageUsers() {
  const currentUser = getCurrentUser()

  const [users, setUsers] = useState<ManagedUser[]>([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState("")

  const [addOpen, setAddOpen] = useState(false)
  const [addForm, setAddForm] = useState(EMPTY_ADD_FORM)
  const [addSaving, setAddSaving] = useState(false)
  const [addError, setAddError] = useState("")

  const [resetTarget, setResetTarget] = useState<ManagedUser | null>(null)
  const [newPassword, setNewPassword] = useState("")
  const [resetSaving, setResetSaving] = useState(false)
  const [resetError, setResetError] = useState("")

  const [statusError, setStatusError] = useState("")
  const [statusBusyId, setStatusBusyId] = useState<number | null>(null)

  const [currentPage, setCurrentPage] = useState(1)
  const { sortColumn, sortDirection, sortedItems: sortedUsers, handleSort } = useSortableTable<
    ManagedUser,
    SortColumn
  >(users, getSortValue)
  const totalPages = Math.max(1, Math.ceil(sortedUsers.length / ITEMS_PER_PAGE))
  const paginatedUsers = sortedUsers.slice(
    (currentPage - 1) * ITEMS_PER_PAGE,
    currentPage * ITEMS_PER_PAGE
  )
  const rangeStart = sortedUsers.length === 0 ? 0 : (currentPage - 1) * ITEMS_PER_PAGE + 1
  const rangeEnd = Math.min(currentPage * ITEMS_PER_PAGE, sortedUsers.length)

  useEffect(() => {
    setCurrentPage((prev) => Math.min(prev, totalPages))
  }, [totalPages])

  useEffect(() => {
    setCurrentPage(1)
  }, [sortColumn, sortDirection])

  function load() {
    setLoading(true)
    setLoadError("")
    getUsers()
      .then(setUsers)
      .catch((error: unknown) => setLoadError(getErrorMessage(error)))
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    load()
  }, [])

  async function handleAddSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setAddSaving(true)
    setAddError("")

    try {
      const user = await addUser(addForm)
      setUsers((prev) => [...prev, user].sort((a, b) => a.name.localeCompare(b.name)))
      setAddForm(EMPTY_ADD_FORM)
      setAddOpen(false)
    } catch (error) {
      setAddError(getErrorMessage(error))
    } finally {
      setAddSaving(false)
    }
  }

  async function handleResetSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!resetTarget) return
    setResetSaving(true)
    setResetError("")

    try {
      await resetUserPassword(resetTarget.id, newPassword)
      setNewPassword("")
      setResetTarget(null)
    } catch (error) {
      setResetError(getErrorMessage(error))
    } finally {
      setResetSaving(false)
    }
  }

  async function handleToggleActive(user: ManagedUser) {
    setStatusError("")
    setStatusBusyId(user.id)

    try {
      const updated = await setUserActive(user.id, !user.isActive)
      setUsers((prev) => prev.map((item) => (item.id === updated.id ? updated : item)))
    } catch (error) {
      setStatusError(getErrorMessage(error))
    } finally {
      setStatusBusyId(null)
    }
  }

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-heading text-2xl font-semibold tracking-tight text-foreground">
            Manage Users
          </h2>
          <p className="mt-1 text-muted-foreground">
            Add nurse and admin accounts, reset passwords, and enable or disable access.
          </p>
        </div>

        <Dialog
          open={addOpen}
          onOpenChange={(nextOpen) => {
            setAddOpen(nextOpen)
            if (!nextOpen) {
              setAddError("")
              setAddForm(EMPTY_ADD_FORM)
            }
          }}
        >
          <DialogTrigger render={<Button size="lg" className={gradientButtonClass} />}>
            <UserPlus />
            Add User
          </DialogTrigger>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <div className="flex items-center gap-3">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-blue-600 to-violet-600 text-white">
                  <UserCog className="size-5" />
                </span>
                <div>
                  <DialogTitle>Add User</DialogTitle>
                  <DialogDescription>Create a new admin or nurse account.</DialogDescription>
                </div>
              </div>
            </DialogHeader>

            <form onSubmit={handleAddSubmit} className="flex flex-col gap-4">
              <FormSection>
                <SectionLabel icon={UserCog} tone="blue">
                  Account Details
                </SectionLabel>

                <div className="flex flex-col gap-2">
                  <Label htmlFor="userName" className="flex items-center gap-1.5">
                    <UserRound className="size-3.5 text-muted-foreground" />
                    Name
                  </Label>
                  <Input
                    id="userName"
                    placeholder="Jane Doe"
                    value={addForm.name}
                    onChange={(event) => setAddForm((prev) => ({ ...prev, name: event.target.value }))}
                    required
                    className="bg-background"
                  />
                </div>

                <div className="flex flex-col gap-2">
                  <Label htmlFor="userEmail">Email</Label>
                  <div className="relative">
                    <Mail className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                      id="userEmail"
                      type="email"
                      placeholder="jane@clinicportal.com"
                      value={addForm.email}
                      onChange={(event) => setAddForm((prev) => ({ ...prev, email: event.target.value }))}
                      required
                      className="bg-background pl-8"
                    />
                  </div>
                </div>

                <div className="flex flex-col gap-2">
                  <Label htmlFor="userPassword">Password</Label>
                  <div className="relative">
                    <Lock className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                      id="userPassword"
                      type="password"
                      placeholder="At least 8 characters"
                      value={addForm.password}
                      onChange={(event) => setAddForm((prev) => ({ ...prev, password: event.target.value }))}
                      minLength={8}
                      required
                      className="bg-background pl-8"
                    />
                  </div>
                </div>

                <div className="flex flex-col gap-2">
                  <Label htmlFor="userRole">Role</Label>
                  <Select
                    items={ROLE_OPTIONS}
                    value={addForm.role}
                    onValueChange={(value) =>
                      setAddForm((prev) => ({ ...prev, role: (value ?? "staff") as UserRole }))
                    }
                  >
                    <SelectTrigger id="userRole" className="w-full bg-background">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {ROLE_OPTIONS.map((option) => (
                        <SelectItem key={option.value} value={option.value}>
                          {option.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </FormSection>

              {addError && (
                <div className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
                  <TriangleAlert className="mt-0.5 size-4 shrink-0" />
                  {addError}
                </div>
              )}

              <DialogFooter>
                <DialogClose render={<Button type="button" variant="outline" disabled={addSaving} />}>
                  Cancel
                </DialogClose>
                <Button type="submit" disabled={addSaving}>
                  {addSaving ? "Creating…" : "Create User"}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>

        <Dialog
          open={resetTarget !== null}
          onOpenChange={(nextOpen) => {
            if (!nextOpen) {
              setResetTarget(null)
              setNewPassword("")
              setResetError("")
            }
          }}
        >
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle>Reset password</DialogTitle>
              <DialogDescription>
                {resetTarget && (
                  <>
                    Set a new password for <strong className="text-foreground">{resetTarget.name}</strong>.
                  </>
                )}
              </DialogDescription>
            </DialogHeader>

            <form onSubmit={handleResetSubmit} className="flex flex-col gap-4">
              <div className="flex flex-col gap-2">
                <Label htmlFor="newPassword">New password</Label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  id="newPassword"
                  type="password"
                  placeholder="At least 8 characters"
                  value={newPassword}
                  onChange={(event) => setNewPassword(event.target.value)}
                  className="bg-background pl-8"
                  minLength={8}
                  required
                />
                </div>
              </div>

              {resetError && (
                <div className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
                  <TriangleAlert className="mt-0.5 size-4 shrink-0" />
                  {resetError}
                </div>
              )}

              <DialogFooter>
                <DialogClose render={<Button type="button" variant="outline" disabled={resetSaving} />}>
                  Cancel
                </DialogClose>
                <Button type="submit" disabled={resetSaving}>
                  {resetSaving ? "Saving…" : "Reset Password"}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {statusError && (
        <div className="mt-4 flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
          <TriangleAlert className="mt-0.5 size-4 shrink-0" />
          {statusError}
        </div>
      )}

      <div className="mt-6">
        {loading ? (
          <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border bg-background py-24 text-center">
            <p className="text-sm text-muted-foreground">Loading users…</p>
          </div>
        ) : loadError ? (
          <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-destructive/30 bg-destructive/5 py-24 text-center">
            <TriangleAlert className="size-6 text-destructive" />
            <p className="mt-3 font-heading text-lg font-semibold text-foreground">
              Couldn't load users
            </p>
            <p className="mt-1 text-sm text-muted-foreground">{loadError}</p>
            <Button variant="outline" size="sm" className="mt-4" onClick={load}>
              Try again
            </Button>
          </div>
        ) : (
          <div className="overflow-hidden rounded-xl border border-border/60 bg-background shadow-sm">
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className={corporateHeaderRowClass}>
                    <SortableTableHead column="name" active={sortColumn} direction={sortDirection} onSort={handleSort}>
                      User
                    </SortableTableHead>
                    <SortableTableHead column="email" active={sortColumn} direction={sortDirection} onSort={handleSort}>
                      Email
                    </SortableTableHead>
                    <SortableTableHead column="role" active={sortColumn} direction={sortDirection} onSort={handleSort}>
                      Role
                    </SortableTableHead>
                    <SortableTableHead column="status" active={sortColumn} direction={sortDirection} onSort={handleSort}>
                      Status
                    </SortableTableHead>
                    <SortableTableHead
                      column="createdAt"
                      active={sortColumn}
                      direction={sortDirection}
                      onSort={handleSort}
                    >
                      Created
                    </SortableTableHead>
                    <TableHead className="text-right text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                      Actions
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {paginatedUsers.map((user, index) => {
                    const isSelf = user.id === currentUser?.id
                    return (
                      <TableRow key={user.id} className={zebraRowClass(index)}>
                        <TableCell className="font-medium text-foreground">
                          <div className="flex items-center gap-2.5">
                            <Avatar size="sm">
                              <AvatarFallback className="bg-primary/10 text-primary">
                                {initialsOf(user.name)}
                              </AvatarFallback>
                            </Avatar>
                            {user.name}
                            {isSelf && (
                              <span className="text-xs font-normal text-muted-foreground">(you)</span>
                            )}
                          </div>
                        </TableCell>
                        <TableCell className="text-muted-foreground">{user.email}</TableCell>
                        <TableCell>
                          <Badge variant={user.role === "admin" ? "default" : "secondary"}>
                            {roleLabel(user.role)}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          {user.isActive ? (
                            <Badge variant="secondary">Active</Badge>
                          ) : (
                            <Badge variant="destructive">Disabled</Badge>
                          )}
                        </TableCell>
                        <TableCell className="whitespace-nowrap text-muted-foreground">
                          {formatDate(user.createdAt)}
                        </TableCell>
                        <TableCell className="text-right">
                          <RowActions className="ml-auto">
                            <RowActionButton
                              aria-label={`Reset password for ${user.name}`}
                              onClick={() => setResetTarget(user)}
                            >
                              <KeyRound />
                            </RowActionButton>
                            <RowActionButton
                              disabled={isSelf || statusBusyId === user.id}
                              aria-label={user.isActive ? `Disable ${user.name}` : `Enable ${user.name}`}
                              className={
                                user.isActive
                                  ? "text-destructive hover:bg-destructive/10 hover:text-destructive"
                                  : "text-emerald-600 hover:bg-emerald-500/10 hover:text-emerald-600"
                              }
                              onClick={() => handleToggleActive(user)}
                            >
                              {user.isActive ? <Ban /> : <CircleCheck />}
                            </RowActionButton>
                          </RowActions>
                        </TableCell>
                      </TableRow>
                    )
                  })}
                </TableBody>
              </Table>
            </div>
          </div>
        )}

        {!loading && !loadError && sortedUsers.length > 0 && (
          <TableRangeFooter
            rangeStart={rangeStart}
            rangeEnd={rangeEnd}
            total={sortedUsers.length}
            currentPage={currentPage}
            totalPages={totalPages}
            onPrev={() => setCurrentPage((prev) => Math.max(1, prev - 1))}
            onNext={() => setCurrentPage((prev) => Math.min(totalPages, prev + 1))}
            label="users"
          />
        )}
      </div>
    </div>
  )
}
