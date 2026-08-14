import { useEffect, useState, type FormEvent } from "react"
import { useLocation, useNavigate } from "react-router-dom"
import {
  Plus,
  TriangleAlert,
  Search,
  X,
  Pencil,
  Trash2,
  FileDown,
  Package,
  PackageX,
  Clock,
  CalendarX,
  ChevronLeft,
  ChevronRight,
} from "lucide-react"
import * as XLSX from "xlsx"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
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
  addMedicine,
  deleteMedicine,
  getMedicines,
  updateMedicine,
  LOW_STOCK_THRESHOLD,
  type Medicine,
  type MedicineInput,
} from "@/lib/medicines"
import { cn } from "@/lib/utils"

const ITEMS_PER_PAGE = 7

const STATUS_OPTIONS = [
  { value: "active", label: "Active" },
  { value: "inactive", label: "Inactive" },
] as const

type FormState = Omit<MedicineInput, "stock" | "expiryDate"> & {
  stock: string
  expiryDate: string
}

const EMPTY_FORM: FormState = {
  name: "",
  unit: "",
  stock: "",
  expiryDate: "",
  status: "active",
}

function getErrorMessage(error: unknown) {
  return error instanceof Error ? error.message : "Something went wrong. Please try again."
}

function formatDateTime(iso: string) {
  return new Date(iso).toLocaleString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  })
}

function formatDate(date: string) {
  return new Date(`${date}T00:00:00`).toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  })
}

function getStatusLabel(medicine: Medicine) {
  if (medicine.status === "inactive") return "Inactive"
  if (medicine.stock <= 0) return "Out of stock"
  if (medicine.stock <= LOW_STOCK_THRESHOLD) return "Low stock"
  return "In stock"
}

function getExpiryLabel(medicine: Medicine) {
  if (!medicine.expiryDate) return "—"
  if (medicine.isExpired) return `Expired ${formatDate(medicine.expiryDate)}`
  if (medicine.isExpiringSoon) return `Expiring soon (${formatDate(medicine.expiryDate)})`
  return formatDate(medicine.expiryDate)
}

function exportToXlsx(medicines: Medicine[]) {
  const rows = medicines.map((medicine) => ({
    Medicine: medicine.name,
    Unit: medicine.unit,
    Quantity: medicine.stock,
    "Est. Days Left": medicine.daysRemaining === null ? "—" : medicine.daysRemaining,
    Expiry: getExpiryLabel(medicine),
    "Last Updated": formatDateTime(medicine.updatedAt),
    Status: getStatusLabel(medicine),
  }))

  const worksheet = XLSX.utils.json_to_sheet(rows)
  worksheet["!cols"] = [
    { wch: 24 },
    { wch: 12 },
    { wch: 10 },
    { wch: 14 },
    { wch: 22 },
    { wch: 20 },
    { wch: 14 },
  ]

  const workbook = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(workbook, worksheet, "Inventory")

  const stamp = new Date().toISOString().slice(0, 10)
  XLSX.writeFile(workbook, `inventory-${stamp}.xlsx`)
}

export default function Inventory() {
  const location = useLocation()
  const navigate = useNavigate()
  const [medicines, setMedicines] = useState<Medicine[]>([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState("")

  const [open, setOpen] = useState(false)
  const [editingId, setEditingId] = useState<number | null>(null)
  const [form, setForm] = useState<FormState>(EMPTY_FORM)
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState("")

  const [deleteTarget, setDeleteTarget] = useState<Medicine | null>(null)
  const [deleting, setDeleting] = useState(false)
  const [deleteError, setDeleteError] = useState("")

  const [search, setSearch] = useState("")
  const [dateFrom, setDateFrom] = useState("")
  const [dateTo, setDateTo] = useState("")
  const [insightFilter, setInsightFilter] = useState<"all" | "restock" | "expiring" | "expired">(
    "all"
  )
  const [currentPage, setCurrentPage] = useState(1)
  const hasFilters =
    search.trim() !== "" || dateFrom !== "" || dateTo !== "" || insightFilter !== "all"

  function clearFilters() {
    setSearch("")
    setDateFrom("")
    setDateTo("")
    setInsightFilter("all")
  }

  function toggleInsightFilter(filter: "restock" | "expiring" | "expired") {
    setInsightFilter((prev) => (prev === filter ? "all" : filter))
  }

  const needsRestocking = (medicine: Medicine) =>
    medicine.status === "active" && medicine.stock <= LOW_STOCK_THRESHOLD

  const restockCount = medicines.filter(needsRestocking).length
  const expiringSoonCount = medicines.filter((medicine) => medicine.isExpiringSoon).length
  const expiredCount = medicines.filter((medicine) => medicine.isExpired).length

  const filteredMedicines = medicines.filter((medicine) => {
    if (search.trim() && !medicine.name.toLowerCase().includes(search.trim().toLowerCase())) {
      return false
    }
    const updatedDate = medicine.updatedAt.slice(0, 10)
    if (dateFrom && updatedDate < dateFrom) return false
    if (dateTo && updatedDate > dateTo) return false
    if (insightFilter === "restock" && !needsRestocking(medicine)) return false
    if (insightFilter === "expiring" && !medicine.isExpiringSoon) return false
    if (insightFilter === "expired" && !medicine.isExpired) return false
    return true
  })

  const totalPages = Math.max(1, Math.ceil(filteredMedicines.length / ITEMS_PER_PAGE))
  const paginatedMedicines = filteredMedicines.slice(
    (currentPage - 1) * ITEMS_PER_PAGE,
    currentPage * ITEMS_PER_PAGE
  )

  useEffect(() => {
    setCurrentPage(1)
  }, [search, dateFrom, dateTo, insightFilter])

  useEffect(() => {
    setCurrentPage((prev) => Math.min(prev, totalPages))
  }, [totalPages])

  function loadMedicines() {
    setLoading(true)
    setLoadError("")
    getMedicines()
      .then(setMedicines)
      .catch((error: unknown) => setLoadError(getErrorMessage(error)))
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    loadMedicines()
  }, [])

  useEffect(() => {
    const incomingSearch = (location.state as { search?: string } | null)?.search
    if (incomingSearch) {
      setSearch(incomingSearch)
      navigate(location.pathname, { replace: true, state: {} })
    }
  }, [location.state])

  function updateField<K extends keyof FormState>(field: K, value: FormState[K]) {
    setForm((prev) => ({ ...prev, [field]: value }))
  }

  function openAddDialog() {
    setEditingId(null)
    setForm(EMPTY_FORM)
    setFormError("")
    setOpen(true)
  }

  function openEditDialog(medicine: Medicine) {
    setEditingId(medicine.id)
    setForm({
      name: medicine.name,
      unit: medicine.unit,
      stock: String(medicine.stock),
      expiryDate: medicine.expiryDate ?? "",
      status: medicine.status,
    })
    setFormError("")
    setOpen(true)
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSaving(true)
    setFormError("")

    const payload: MedicineInput = {
      name: form.name,
      unit: form.unit,
      stock: Number(form.stock),
      expiryDate: form.expiryDate || null,
      status: form.status,
    }

    try {
      if (editingId !== null) {
        const medicine = await updateMedicine(editingId, payload)
        setMedicines((prev) =>
          prev
            .map((item) => (item.id === editingId ? medicine : item))
            .sort((a, b) => a.name.localeCompare(b.name))
        )
      } else {
        const medicine = await addMedicine(payload)
        setMedicines((prev) => [...prev, medicine].sort((a, b) => a.name.localeCompare(b.name)))
      }
      setForm(EMPTY_FORM)
      setEditingId(null)
      setOpen(false)
    } catch (error) {
      setFormError(getErrorMessage(error))
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return
    setDeleting(true)
    setDeleteError("")

    try {
      await deleteMedicine(deleteTarget.id)
      setMedicines((prev) => prev.filter((item) => item.id !== deleteTarget.id))
      setDeleteTarget(null)
    } catch (error) {
      setDeleteError(getErrorMessage(error))
    } finally {
      setDeleting(false)
    }
  }

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-heading text-2xl font-semibold tracking-tight text-foreground">
            Inventory
          </h2>
          <p className="mt-1 text-muted-foreground">
            Medicine stock on hand. Deducted automatically when dispensed on a visitation record.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            disabled={filteredMedicines.length === 0}
            onClick={() => exportToXlsx(filteredMedicines)}
          >
            <FileDown />
            Export to Excel
          </Button>

          <Dialog
            open={open}
            onOpenChange={(nextOpen) => {
              setOpen(nextOpen)
              if (!nextOpen) {
                setFormError("")
                setForm(EMPTY_FORM)
                setEditingId(null)
              }
            }}
          >
            <DialogTrigger render={<Button onClick={openAddDialog} />}>
              <Plus />
              Add Item
            </DialogTrigger>
            <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <div className="flex items-center gap-3">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-blue-600 to-violet-600 text-white">
                  <Package className="size-5" />
                </span>
                <div>
                  <DialogTitle>{editingId !== null ? "Edit Inventory Item" : "Add Inventory Item"}</DialogTitle>
                  <DialogDescription>
                    {editingId !== null
                      ? "Update this medicine's details."
                      : "Add a medicine to the clinic's stock."}
                  </DialogDescription>
                </div>
              </div>
            </DialogHeader>

            <form onSubmit={handleSubmit} className="flex flex-col gap-4">
              <div className="flex flex-col gap-2">
                <Label htmlFor="name">Medicine</Label>
                <Input
                  id="name"
                  placeholder="Paracetamol 500mg"
                  value={form.name}
                  onChange={(event) => updateField("name", event.target.value)}
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="flex flex-col gap-2">
                  <Label htmlFor="unit">Unit</Label>
                  <Input
                    id="unit"
                    placeholder="tablet, box, bottle…"
                    value={form.unit}
                    onChange={(event) => updateField("unit", event.target.value)}
                    required
                  />
                </div>
                <div className="flex flex-col gap-2">
                  <Label htmlFor="stock">Quantity</Label>
                  <Input
                    id="stock"
                    type="number"
                    min={0}
                    value={form.stock}
                    onChange={(event) => updateField("stock", event.target.value)}
                    required
                  />
                </div>
              </div>

              <div className="flex flex-col gap-2">
                <Label htmlFor="expiryDate">Expiry Date (optional)</Label>
                <Input
                  id="expiryDate"
                  type="date"
                  value={form.expiryDate}
                  onChange={(event) => updateField("expiryDate", event.target.value)}
                />
              </div>

              <div className="flex flex-col gap-2">
                <Label htmlFor="status">Status</Label>
                <Select
                  items={STATUS_OPTIONS}
                  value={form.status}
                  onValueChange={(value) => updateField("status", value ?? "active")}
                >
                  <SelectTrigger id="status" className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {STATUS_OPTIONS.map((option) => (
                      <SelectItem key={option.value} value={option.value}>
                        {option.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {formError && (
                <div className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
                  <TriangleAlert className="mt-0.5 size-4 shrink-0" />
                  {formError}
                </div>
              )}

              <DialogFooter>
                <DialogClose render={<Button type="button" variant="outline" disabled={saving} />}>
                  Cancel
                </DialogClose>
                <Button type="submit" disabled={saving}>
                  {saving ? "Saving…" : editingId !== null ? "Save Changes" : "Save Item"}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
        </div>

        <Dialog
          open={deleteTarget !== null}
          onOpenChange={(nextOpen) => {
            if (!nextOpen) {
              setDeleteTarget(null)
              setDeleteError("")
            }
          }}
        >
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle>Delete inventory item?</DialogTitle>
              <DialogDescription>
                {deleteTarget && (
                  <>
                    This will permanently remove <strong className="text-foreground">{deleteTarget.name}</strong>{" "}
                    from inventory. This can't be undone.
                  </>
                )}
              </DialogDescription>
            </DialogHeader>

            {deleteError && (
              <div className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
                <TriangleAlert className="mt-0.5 size-4 shrink-0" />
                {deleteError}
              </div>
            )}

            <DialogFooter>
              <DialogClose render={<Button type="button" variant="outline" disabled={deleting} />}>
                Cancel
              </DialogClose>
              <Button type="button" variant="destructive" disabled={deleting} onClick={handleDelete}>
                {deleting ? "Deleting…" : "Delete"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-border/60 bg-background p-4">
          <span className="flex size-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
            <Package className="size-4.5" />
          </span>
          <p className="mt-3 font-heading text-2xl font-semibold text-foreground">
            {medicines.length}
          </p>
          <p className="text-xs text-muted-foreground">Total Items</p>
        </div>

        <button
          type="button"
          onClick={() => toggleInsightFilter("restock")}
          disabled={restockCount === 0}
          className={cn(
            "rounded-xl border p-4 text-left transition-colors disabled:cursor-default",
            insightFilter === "restock"
              ? "border-amber-500/50 bg-amber-500/10"
              : "border-border/60 bg-background enabled:hover:bg-muted/40"
          )}
        >
          <span className="flex size-9 items-center justify-center rounded-lg bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-400">
            <PackageX className="size-4.5" />
          </span>
          <p className="mt-3 font-heading text-2xl font-semibold text-foreground">
            {restockCount}
          </p>
          <p className="text-xs text-muted-foreground">Needs Restocking</p>
        </button>

        <button
          type="button"
          onClick={() => toggleInsightFilter("expiring")}
          disabled={expiringSoonCount === 0}
          className={cn(
            "rounded-xl border p-4 text-left transition-colors disabled:cursor-default",
            insightFilter === "expiring"
              ? "border-amber-500/50 bg-amber-500/10"
              : "border-border/60 bg-background enabled:hover:bg-muted/40"
          )}
        >
          <span className="flex size-9 items-center justify-center rounded-lg bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-400">
            <Clock className="size-4.5" />
          </span>
          <p className="mt-3 font-heading text-2xl font-semibold text-foreground">
            {expiringSoonCount}
          </p>
          <p className="text-xs text-muted-foreground">Expiring Soon</p>
        </button>

        <button
          type="button"
          onClick={() => toggleInsightFilter("expired")}
          disabled={expiredCount === 0}
          className={cn(
            "rounded-xl border p-4 text-left transition-colors disabled:cursor-default",
            insightFilter === "expired"
              ? "border-destructive/50 bg-destructive/10"
              : "border-border/60 bg-background enabled:hover:bg-muted/40"
          )}
        >
          <span className="flex size-9 items-center justify-center rounded-lg bg-destructive/10 text-destructive">
            <CalendarX className="size-4.5" />
          </span>
          <p className="mt-3 font-heading text-2xl font-semibold text-foreground">
            {expiredCount}
          </p>
          <p className="text-xs text-muted-foreground">Expired</p>
        </button>
      </div>

      <div className="mt-6 flex flex-wrap items-end gap-3">
        <div className="flex min-w-48 flex-1 flex-col gap-2">
          <Label htmlFor="search" className="text-xs text-muted-foreground">
            Search
          </Label>
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              id="search"
              placeholder="Search medicine…"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              className="pl-8"
            />
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <Label htmlFor="dateFrom" className="text-xs text-muted-foreground">
            Last updated from
          </Label>
          <Input
            id="dateFrom"
            type="date"
            value={dateFrom}
            onChange={(event) => setDateFrom(event.target.value)}
            className="w-fit"
          />
        </div>

        <div className="flex flex-col gap-2">
          <Label htmlFor="dateTo" className="text-xs text-muted-foreground">
            to
          </Label>
          <Input
            id="dateTo"
            type="date"
            value={dateTo}
            onChange={(event) => setDateTo(event.target.value)}
            className="w-fit"
          />
        </div>

        {hasFilters && (
          <Button type="button" variant="ghost" size="sm" onClick={clearFilters}>
            <X />
            Clear
          </Button>
        )}
      </div>

      {(() => {
        const itemsExpiringOrExpired = medicines.filter(
          (medicine) => medicine.isExpired || medicine.isExpiringSoon
        )
        if (itemsExpiringOrExpired.length === 0) return null

        return (
          <div className="mt-6 rounded-xl border border-destructive/30 bg-destructive/5 p-4">
            <div className="flex items-center gap-2">
              <TriangleAlert className="size-4.5 shrink-0 text-destructive" />
              <p className="font-heading text-sm font-semibold text-foreground">
                {itemsExpiringOrExpired.length === 1
                  ? "1 medicine expired or expiring soon"
                  : `${itemsExpiringOrExpired.length} medicines expired or expiring soon`}
              </p>
            </div>
            <ul className="mt-3 space-y-1.5">
              {itemsExpiringOrExpired.map((medicine) => (
                <li
                  key={medicine.id}
                  className="flex items-center justify-between text-sm text-muted-foreground"
                >
                  <span className="text-foreground">{medicine.name}</span>
                  <span>{medicine.isExpired ? "Expired" : "Expiring soon"} · {formatDate(medicine.expiryDate!)}</span>
                </li>
              ))}
            </ul>
          </div>
        )
      })()}

      {(() => {
        const itemsToReorder = medicines.filter((medicine) => medicine.reorderSoon)
        if (itemsToReorder.length === 0) return null

        return (
          <div className="mt-6 rounded-xl border border-destructive/30 bg-destructive/5 p-4">
            <div className="flex items-center gap-2">
              <TriangleAlert className="size-4.5 shrink-0 text-destructive" />
              <p className="font-heading text-sm font-semibold text-foreground">
                {itemsToReorder.length === 1
                  ? "1 medicine needs reordering soon"
                  : `${itemsToReorder.length} medicines need reordering soon`}
              </p>
            </div>
            <ul className="mt-3 space-y-1.5">
              {itemsToReorder.map((medicine) => (
                <li
                  key={medicine.id}
                  className="flex items-center justify-between text-sm text-muted-foreground"
                >
                  <span className="text-foreground">{medicine.name}</span>
                  <span>
                    {medicine.daysRemaining === 0
                      ? "Out of supply"
                      : `~${medicine.daysRemaining} day${medicine.daysRemaining === 1 ? "" : "s"} left`}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )
      })()}

      <div className="mt-6">
        {loading ? (
          <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border bg-background py-24 text-center">
            <p className="text-sm text-muted-foreground">Loading inventory…</p>
          </div>
        ) : loadError ? (
          <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-destructive/30 bg-destructive/5 py-24 text-center">
            <TriangleAlert className="size-6 text-destructive" />
            <p className="mt-3 font-heading text-lg font-semibold text-foreground">
              Couldn't load inventory
            </p>
            <p className="mt-1 text-sm text-muted-foreground">{loadError}</p>
            <Button variant="outline" size="sm" className="mt-4" onClick={loadMedicines}>
              Try again
            </Button>
          </div>
        ) : medicines.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border bg-background py-24 text-center">
            <p className="font-heading text-lg font-semibold text-foreground">No items yet</p>
            <p className="mt-1 text-sm text-muted-foreground">Add the first medicine to inventory.</p>
          </div>
        ) : filteredMedicines.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border bg-background py-24 text-center">
            <p className="font-heading text-lg font-semibold text-foreground">No matches</p>
            <p className="mt-1 text-sm text-muted-foreground">
              No medicines match your search or filters.
            </p>
            <Button variant="outline" size="sm" className="mt-4" onClick={clearFilters}>
              Clear filters
            </Button>
          </div>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-border/60 bg-background">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Medicine</TableHead>
                  <TableHead>Unit</TableHead>
                  <TableHead>Quantity</TableHead>
                  <TableHead>Est. Days Left</TableHead>
                  <TableHead>Expiry</TableHead>
                  <TableHead>Last Updated</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {paginatedMedicines.map((medicine) => (
                  <TableRow key={medicine.id}>
                    <TableCell className="font-medium text-foreground">{medicine.name}</TableCell>
                    <TableCell className="capitalize">{medicine.unit}</TableCell>
                    <TableCell>{medicine.stock}</TableCell>
                    <TableCell
                      className={
                        medicine.reorderSoon ? "font-medium text-destructive" : "text-muted-foreground"
                      }
                    >
                      {medicine.daysRemaining === null ? "—" : `${medicine.daysRemaining} days`}
                    </TableCell>
                    <TableCell className="whitespace-nowrap">
                      {!medicine.expiryDate ? (
                        <span className="text-muted-foreground">—</span>
                      ) : medicine.isExpired ? (
                        <Badge variant="destructive">Expired {formatDate(medicine.expiryDate)}</Badge>
                      ) : medicine.isExpiringSoon ? (
                        <Badge className="bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-400">
                          {formatDate(medicine.expiryDate)}
                        </Badge>
                      ) : (
                        <span className="text-muted-foreground">{formatDate(medicine.expiryDate)}</span>
                      )}
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-muted-foreground">
                      {formatDateTime(medicine.updatedAt)}
                    </TableCell>
                    <TableCell>
                      {medicine.status === "inactive" ? (
                        <Badge variant="secondary">Inactive</Badge>
                      ) : medicine.stock <= 0 ? (
                        <Badge variant="destructive">Out of stock</Badge>
                      ) : medicine.stock <= LOW_STOCK_THRESHOLD ? (
                        <Badge className="bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-400">
                          Low stock
                        </Badge>
                      ) : (
                        <Badge variant="secondary">In stock</Badge>
                      )}
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center justify-end gap-1">
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-sm"
                          aria-label={`Edit ${medicine.name}`}
                          onClick={() => openEditDialog(medicine)}
                        >
                          <Pencil />
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-sm"
                          aria-label={`Delete ${medicine.name}`}
                          className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                          onClick={() => setDeleteTarget(medicine)}
                        >
                          <Trash2 />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}

        {!loading && !loadError && filteredMedicines.length > 0 && totalPages > 1 && (
          <div className="mt-4 flex items-center justify-between gap-4">
            <p className="text-sm text-muted-foreground">
              Page {currentPage} of {totalPages}
            </p>
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={currentPage === 1}
                onClick={() => setCurrentPage((prev) => Math.max(1, prev - 1))}
              >
                <ChevronLeft />
                Previous
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={currentPage === totalPages}
                onClick={() => setCurrentPage((prev) => Math.min(totalPages, prev + 1))}
              >
                Next
                <ChevronRight />
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
