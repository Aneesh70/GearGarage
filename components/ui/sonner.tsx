"use client"

import { Toaster as Sonner, type ToasterProps } from "sonner"
import { CircleCheckIcon, InfoIcon, TriangleAlertIcon, OctagonXIcon, Loader2Icon } from "lucide-react"

// GearGarage is dark only, so the theme is fixed (the generated version used next-themes).
const Toaster = ({ ...props }: ToasterProps) => {
  return (
    <Sonner
      theme="dark"
      position="bottom-right"
      duration={4000}
      closeButton
      className="toaster group"
      icons={{
        success: (
          <CircleCheckIcon className="size-4" aria-hidden="true" />
        ),
        info: (
          <InfoIcon className="size-4" aria-hidden="true" />
        ),
        warning: (
          <TriangleAlertIcon className="size-4" aria-hidden="true" />
        ),
        error: (
          <OctagonXIcon className="size-4" aria-hidden="true" />
        ),
        loading: (
          <Loader2Icon className="size-4 animate-spin" aria-hidden="true" />
        ),
      }}
      style={
        {
          "--normal-bg": "var(--popover)",
          "--normal-text": "var(--popover-foreground)",
          "--normal-border": "var(--border)",
          "--border-radius": "var(--radius)",
        } as React.CSSProperties
      }
      toastOptions={{
        classNames: {
          toast: "cn-toast",
        },
      }}
      {...props}
    />
  )
}

export { Toaster }
