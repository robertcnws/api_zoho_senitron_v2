import { ManualSyncButton } from "./ManualSyncButton"

type Props = {
  firstName: string
  lastName: string
  isRunning: boolean
  lastSyncTime: string | null
}

/**
 * Dashboard greeting header.
 * Matches old WelcomeTypography: "Hi [Name], Welcome back" + sync button + last update.
 */
export function DashboardHeader({ firstName, lastName, isRunning, lastSyncTime }: Props) {
  const name = [firstName, lastName].filter(Boolean).join(" ") || "there"

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-900 mb-2">
        Hi {name}, Welcome back 👋
      </h1>
      <ManualSyncButton isRunning={isRunning} lastSyncTime={lastSyncTime} />
    </div>
  )
}
