"use client"

import { Minus, Plus, ShoppingCart } from "lucide-react"
import { useRouter } from "next/navigation"
import { useState } from "react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { formatRupees } from "@/lib/format"

type AddToCartProps = {
  productId: number
  stock: number
  price: number
  isLoggedIn: boolean
}

// Quantity stepper (1 up to the stock) and the Add to cart button. On a phone the button also
// appears in a sticky bar with the price. A visitor is sent to log in and brought back here.
// Saving to the cart arrives in step 2.6, so a logged-in shopper only sees a notice for now.
export function AddToCart({ productId, stock, price, isLoggedIn }: AddToCartProps) {
  const router = useRouter()
  const [quantity, setQuantity] = useState(1)
  const soldOut = stock <= 0

  function add() {
    if (!isLoggedIn) {
      router.push(`/login?next=${encodeURIComponent(`/products/${productId}`)}`)
      return
    }
    toast.info("The cart arrives in the next step. Nothing was added yet.")
  }

  const button = (
    <Button type="button" size="lg" className="h-11 w-full sm:w-auto sm:min-w-44" disabled={soldOut} onClick={add}>
      <ShoppingCart className="size-4" aria-hidden="true" />
      {soldOut ? "Out of stock" : "Add to cart"}
    </Button>
  )

  return (
    <>
      <div className="flex flex-wrap items-center gap-4">
        {!soldOut && (
          <div role="group" aria-label="Quantity" className="flex items-center">
            <Button
              type="button"
              variant="outline"
              className="size-11"
              aria-label="Decrease quantity"
              disabled={quantity <= 1}
              onClick={() => setQuantity((value) => Math.max(1, value - 1))}
            >
              <Minus className="size-4" aria-hidden="true" />
            </Button>
            <output aria-live="polite" className="tabular w-12 text-center text-base font-medium">
              {quantity}
            </output>
            <Button
              type="button"
              variant="outline"
              className="size-11"
              aria-label="Increase quantity"
              disabled={quantity >= stock}
              onClick={() => setQuantity((value) => Math.min(stock, value + 1))}
            >
              <Plus className="size-4" aria-hidden="true" />
            </Button>
          </div>
        )}
        <div className="hidden md:block">{button}</div>
      </div>

      <div data-sticky-bar className="fixed inset-x-0 bottom-0 z-30 flex items-center gap-4 border-t border-border bg-surface px-4 py-3 md:hidden">
        <p className="tabular text-lg font-semibold">{formatRupees(price)}</p>
        <div className="flex-1">{button}</div>
      </div>
    </>
  )
}
