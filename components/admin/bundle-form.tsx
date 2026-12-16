"use client"

import { useRouter } from "next/navigation"
import { useId, useState } from "react"
import { toast } from "sonner"

import { adminRequest } from "@/components/admin/request"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { formatRupees } from "@/lib/format"
import { BUNDLE_ITEM_QUANTITY_MAX, BUNDLE_ITEMS_MAX, BUNDLE_ITEMS_MIN } from "@/lib/validation/bundles"
import { Spinner } from "@/components/shop/skeletons"

type Choice = { id: number; name: string; price: number }
type Item = { productId: number; quantity: number }
type Initial = { name: string; price: number; isActive: boolean; items: Item[] }
type Props = { products: Choice[]; bundleId?: number; initial?: Initial }

type Errors = { name?: string; price?: string; items?: string; form?: string }

// New or edit bundle form. The item total and the saving shown here are only a preview from the
// current prices; the server recomputes them and rejects a price that is not below the item total.
export function BundleForm({ products, bundleId, initial }: Props) {
  const router = useRouter()
  const id = useId()
  const [name, setName] = useState(initial?.name ?? "")
  const [price, setPrice] = useState(initial ? String(initial.price) : "")
  const [isActive, setIsActive] = useState(initial?.isActive ?? true)
  const [items, setItems] = useState<Item[]>(initial?.items ?? [])
  const [pick, setPick] = useState("")
  const [pickQuantity, setPickQuantity] = useState("1")
  const [errors, setErrors] = useState<Errors>({})
  const [busy, setBusy] = useState(false)

  const priceOf = new Map(products.map((p) => [p.id, p]))
  const itemTotal = items.reduce((sum, item) => sum + (priceOf.get(item.productId)?.price ?? 0) * item.quantity, 0)
  const priceNumber = Number(price)
  const saving = price.trim() !== "" && Number.isInteger(priceNumber) ? itemTotal - priceNumber : null
  const remaining = products.filter((p) => !items.some((item) => item.productId === p.id))

  function addItem() {
    const productId = Number(pick)
    const quantity = Number(pickQuantity)
    if (!productId) return setErrors((e) => ({ ...e, items: "Choose a product to add" }))
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > BUNDLE_ITEM_QUANTITY_MAX) {
      return setErrors((e) => ({ ...e, items: `Quantity must be 1 to ${BUNDLE_ITEM_QUANTITY_MAX}` }))
    }
    if (items.length >= BUNDLE_ITEMS_MAX) return setErrors((e) => ({ ...e, items: `A bundle can have at most ${BUNDLE_ITEMS_MAX} items` }))
    setItems([...items, { productId, quantity }])
    setPick("")
    setPickQuantity("1")
    setErrors((e) => ({ ...e, items: undefined }))
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault()
    setBusy(true)
    setErrors({})
    const body = { name, price: price.trim() === "" ? undefined : Number(price), isActive, items }
    const result = bundleId
      ? await adminRequest("PATCH", `/api/admin/bundles/${bundleId}`, body)
      : await adminRequest("POST", "/api/admin/bundles", body)
    setBusy(false)
    if (!result.ok) {
      const fields = result.fields
      setErrors({ name: fields.name, price: fields.price, items: fields.items, form: Object.keys(fields).length === 0 ? result.message : undefined })
      return
    }
    toast.success(bundleId ? "Bundle saved" : "Bundle created")
    router.push("/admin/bundles")
    router.refresh()
  }

  const errorId = (field: string) => `${id}-${field}-error`

  return (
    <form onSubmit={submit} noValidate className="flex max-w-2xl flex-col gap-6">
      <div role="alert" aria-live="assertive">
        {errors.form && <p className="rounded-lg border border-destructive/50 bg-destructive/10 p-3 text-sm text-destructive">{errors.form}</p>}
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor={`${id}-name`}>Name *</Label>
        <Input id={`${id}-name`} value={name} onChange={(e) => setName(e.target.value)} className="h-11" aria-invalid={errors.name ? true : undefined} aria-describedby={errors.name ? errorId("name") : undefined} />
        {errors.name && <p id={errorId("name")} className="text-sm text-destructive">{errors.name}</p>}
      </div>

      <fieldset className="flex flex-col gap-3" aria-describedby={errors.items ? errorId("items") : undefined}>
        <legend className="mb-1 text-sm font-medium">
          Items * ({BUNDLE_ITEMS_MIN} to {BUNDLE_ITEMS_MAX} different products)
        </legend>
        {items.length > 0 && (
          <ul className="flex flex-col gap-2">
            {items.map((item) => {
              const product = priceOf.get(item.productId)
              return (
                <li key={item.productId} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-surface p-2 text-sm">
                  <span className="min-w-0 flex-1">
                    <span className="line-clamp-2">{product?.name ?? `Product ${item.productId}`}</span>
                    <span className="tabular text-muted-foreground">
                      {item.quantity} x {formatRupees(product?.price ?? 0)}
                    </span>
                  </span>
                  <Button type="button" variant="outline" className="h-11" onClick={() => setItems(items.filter((i) => i.productId !== item.productId))} aria-label={`Remove ${product?.name ?? "item"}`}>
                    Remove
                  </Button>
                </li>
              )
            })}
          </ul>
        )}
        <div className="flex flex-wrap items-end gap-2">
          <div className="flex min-w-0 flex-1 flex-col gap-1.5">
            <Label htmlFor={`${id}-pick`}>Product</Label>
            <select
              id={`${id}-pick`}
              value={pick}
              onChange={(e) => setPick(e.target.value)}
              className="h-11 w-full min-w-0 rounded-lg border border-input bg-transparent px-2 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30"
            >
              <option value="">Choose a product</option>
              {remaining.map((p) => (
                <option key={p.id} value={p.id} className="bg-surface">
                  {p.name} ({formatRupees(p.price)})
                </option>
              ))}
            </select>
          </div>
          <div className="flex w-20 flex-col gap-1.5">
            <Label htmlFor={`${id}-qty`}>Qty</Label>
            <Input id={`${id}-qty`} type="number" min={1} max={BUNDLE_ITEM_QUANTITY_MAX} value={pickQuantity} onChange={(e) => setPickQuantity(e.target.value)} className="h-11" />
          </div>
          <Button type="button" variant="outline" className="h-11" onClick={addItem}>
            Add item
          </Button>
        </div>
        {errors.items && <p id={errorId("items")} className="text-sm text-destructive">{errors.items}</p>}
        <p className="tabular text-sm" aria-live="polite">
          Item total: <strong>{formatRupees(itemTotal)}</strong>
        </p>
      </fieldset>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor={`${id}-price`}>Bundle price (Rs) *</Label>
        <Input
          id={`${id}-price`}
          inputMode="numeric"
          value={price}
          onChange={(e) => setPrice(e.target.value)}
          className="h-11 sm:max-w-48"
          aria-invalid={errors.price ? true : undefined}
          aria-describedby={[errors.price ? errorId("price") : null, `${id}-saving`].filter(Boolean).join(" ")}
        />
        <p id={`${id}-saving`} className="tabular text-sm text-muted-foreground" aria-live="polite">
          {saving === null ? "Enter the price to see the saving." : saving > 0 ? `Saving: ${formatRupees(saving)}` : "The price must be lower than the item total."}
        </p>
        {errors.price && <p id={errorId("price")} className="text-sm text-destructive">{errors.price}</p>}
      </div>

      <label className="flex min-h-11 cursor-pointer items-center gap-3 text-sm">
        <input type="checkbox" checked={isActive} onChange={(e) => setIsActive(e.target.checked)} className="size-4 accent-primary" />
        Visible in the store
      </label>

      <div className="flex gap-3">
        <Button type="submit" className="h-11 px-6" disabled={busy}>
          {busy && <Spinner />}
          {busy ? "Saving..." : "Save bundle"}
        </Button>
        <Button type="button" variant="outline" className="h-11" onClick={() => router.push("/admin/bundles")}>
          Cancel
        </Button>
      </div>
    </form>
  )
}
