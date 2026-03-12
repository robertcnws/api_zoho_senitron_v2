"use client"

type Tab = {
  key: string
  label: string
  count?: number
}

type Props = {
  tabs: Tab[]
  activeTab: string
  onChange: (key: string) => void
}

export function FilterTabs({ tabs, activeTab, onChange }: Props) {
  return (
    <div className="flex items-center gap-1">
      {tabs.map((tab) => (
        <button
          key={tab.key}
          onClick={() => onChange(tab.key)}
          className={`px-3 py-1.5 rounded-full text-sm font-medium transition-colors ${
            activeTab === tab.key
              ? "bg-blue-600 text-white"
              : "text-gray-600 hover:bg-gray-100"
          }`}
        >
          {tab.label}
          {tab.count !== undefined && (
            <span
              className={`ml-1.5 text-xs ${
                activeTab === tab.key ? "text-blue-100" : "text-gray-400"
              }`}
            >
              {tab.count}
            </span>
          )}
        </button>
      ))}
    </div>
  )
}
