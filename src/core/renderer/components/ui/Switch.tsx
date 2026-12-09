/** Toggle switch for On/Off, Yes/No choices. Change `className` if the mini app wants its own style. */
export function Switch({ checked, onChange, label, className = 'switch' }: {
  checked: boolean
  onChange: (checked: boolean) => void
  /** Name for screen readers, when there is no label tag around the switch. */
  label?: string
  className?: string
}) {
  return <input type="checkbox" role="switch" aria-label={label} checked={checked} className={className} onChange={(e) => onChange(e.target.checked)} />
}
