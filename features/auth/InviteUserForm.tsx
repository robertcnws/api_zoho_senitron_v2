"use client"

import { useState } from "react"
import { useForm } from "react-hook-form"
import { z } from "zod"
import { zodResolver } from "@hookform/resolvers/zod"
import { useRouter } from "next/navigation"

const schema = z.object({
  email: z.string().email("Valid email required"),
  isStaff: z.boolean(),
})

type FormValues = z.infer<typeof schema>

export function InviteUserForm() {
  const router = useRouter()
  const [serverError, setServerError] = useState<string | null>(null)
  const [sentTo, setSentTo] = useState<string | null>(null)

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { isStaff: false },
  })

  async function onSubmit(values: FormValues) {
    setServerError(null)
    setSentTo(null)

    const resp = await fetch("/api/admin/invite", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(values),
    })

    const data = await resp.json()

    if (!resp.ok) {
      setServerError(data.error ?? "Failed to send invite")
      return
    }

    setSentTo(data.email)
    reset()
    router.refresh()
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4 max-w-sm">
      <div>
        <label htmlFor="inviteEmail" className="block text-xs font-medium text-gray-700 mb-1">
          Email address
        </label>
        <input
          id="inviteEmail"
          {...register("email")}
          type="email"
          autoComplete="off"
          placeholder="colleague@company.com"
          disabled={isSubmitting}
          className="w-full rounded border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-gray-400 disabled:opacity-50"
        />
        {errors.email && (
          <p className="mt-1 text-xs text-red-600">{errors.email.message}</p>
        )}
      </div>

      <div className="flex items-center gap-2">
        <input
          {...register("isStaff")}
          id="inviteIsStaff"
          type="checkbox"
          disabled={isSubmitting}
          className="h-4 w-4 rounded border-gray-300"
        />
        <label htmlFor="inviteIsStaff" className="text-sm text-gray-700">
          Staff access{" "}
          <span className="text-gray-400 text-xs">(can access admin pages)</span>
        </label>
      </div>

      {serverError && (
        <p className="text-sm text-red-600 bg-red-50 rounded px-3 py-2">{serverError}</p>
      )}
      {sentTo && (
        <p className="text-sm text-green-700 bg-green-50 rounded px-3 py-2">
          Invite sent to <strong>{sentTo}</strong>. They will receive an email to complete their account.
        </p>
      )}

      <button
        type="submit"
        disabled={isSubmitting}
        className="w-full rounded bg-gray-900 px-4 py-2 text-sm font-medium text-white hover:bg-gray-700 disabled:opacity-50 transition-colors"
      >
        {isSubmitting ? "Sending…" : "Send invite"}
      </button>
    </form>
  )
}
