"use client"

import { useState } from "react"
import { useWatch, type Control, type UseFormGetValues, type UseFormRegisterReturn, type UseFormSetValue } from "react-hook-form"

import { adminRequest } from "@/components/admin/request"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { cn } from "@/lib/utils"
import { Spinner } from "@/components/shop/skeletons"

type Values = { name: string; category: string; description: string }
type Reply = { description: string | null; message?: string }

type Props<T extends Values> = {
  control: Control<T>
  getValues: UseFormGetValues<T>
  setValue: UseFormSetValue<T>
  field: UseFormRegisterReturn
  error?: string
  className: string
}

// The description box with "Generate with AI" (O-6). The draft only fills the box: nothing is
// saved until the admin submits the form.
export function DescriptionField<T extends Values>({ control, getValues, setValue, field, error, className }: Props<T>) {
  // react-hook-form cannot type field names on a generic form, so narrow to the three used here.
  const form = { get: getValues as unknown as UseFormGetValues<Values>, set: setValue as unknown as UseFormSetValue<Values> }
  const description = useWatch({ control: control as unknown as Control<Values>, name: "description" })
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState("")
  const [replaced, setReplaced] = useState<{ draft: string; previous: string } | null>(null)

  function fill(text: string) {
    form.set("description", text, { shouldDirty: true, shouldValidate: true })
  }

  async function generate() {
    const name = form.get("name").trim()
    if (name.length < 2) {
      setMessage("Enter a name first.")
      return
    }
    const before = form.get("description")
    setBusy(true)
    setMessage("")
    setReplaced(null)
    const result = await adminRequest<Reply>("POST", "/api/admin/ai/describe", { name, category: form.get("category") })
    setBusy(false)
    if (!result.ok) return setMessage(result.message)
    const draft = result.data.description
    if (!draft) return setMessage(result.data.message ?? "")
    // Whatever the admin typed while waiting is kept.
    if (form.get("description") !== before) return setMessage("You changed the description, so the draft was not used.")
    fill(draft)
    if (before.trim()) setReplaced({ draft, previous: before })
    setMessage("Draft added. Check it, then save the product.")
  }

  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor="description">
        Description<span aria-hidden="true"> *</span>
      </Label>
      <textarea
        id="description"
        rows={4}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? "description-error" : undefined}
        className={cn(className, "py-2")}
        {...field}
      />
      {error && (
        <p id="description-error" className="text-sm text-destructive">
          {error}
        </p>
      )}
      <div className="flex flex-wrap items-center gap-3">
        <Button type="button" variant="outline" className="h-11 px-4" disabled={busy} onClick={generate}>
          {busy && <Spinner />}
          {busy ? "Generating..." : "Generate with AI"}
        </Button>
        {replaced && description === replaced.draft && (
          <Button
            type="button"
            variant="ghost"
            className="h-11 px-4"
            onClick={() => {
              fill(replaced.previous)
              setReplaced(null)
              setMessage("Your earlier text is back.")
            }}
          >
            Undo
          </Button>
        )}
      </div>
      <p role="status" className="text-sm text-muted-foreground">
        {message}
      </p>
    </div>
  )
}
