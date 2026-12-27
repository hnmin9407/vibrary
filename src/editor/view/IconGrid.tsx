import { ICONS } from './icons'

export const IconGrid = ({ value, pick }: { value?: string; pick: (name: string) => void }) => (
  <div className="icons">
    {Object.entries(ICONS).map(([name, Icon]) => (
      <button key={name} aria-label={name} aria-pressed={name === value} onClick={() => pick(name)}>
        <Icon size={20} />
      </button>
    ))}
  </div>
)
