/** Công tắc gạt cho lựa chọn Bật/Tắt, Có/Không. Đổi `className` nếu mini app muốn kiểu riêng. */
export function Switch({ checked, onChange, label, className = 'switch' }: {
  checked: boolean
  onChange: (checked: boolean) => void
  /** Tên cho trình đọc màn hình, khi quanh công tắc không có thẻ label. */
  label?: string
  className?: string
}) {
  return <input type="checkbox" role="switch" aria-label={label} checked={checked} className={className} onChange={(e) => onChange(e.target.checked)} />
}
