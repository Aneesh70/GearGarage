"use client"

import { useRouter } from "next/navigation"
import { toast } from "sonner"

// Ends the session on the server, then sends the user home with a fresh header.
export function useLogout() {
  const router = useRouter()

  return async function logout() {
    try {
      const response = await fetch("/api/auth/logout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: "{}",
      })
      // 401 means the session already ended (for example it expired): same result for the user.
      if (!response.ok && response.status !== 401) throw new Error("logout failed")
      router.push("/")
      router.refresh()
    } catch {
      toast.error("Could not log out. Please try again.")
    }
  }
}
