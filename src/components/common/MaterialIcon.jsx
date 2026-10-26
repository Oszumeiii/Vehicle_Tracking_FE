import React from 'react'

/**
 * Reusable Material Symbols Outlined Icon component
 * @param {string} name - The icon name in Material Symbols
 * @param {string} className - Additional CSS classes (e.g. text-[18px], text-primary)
 * @param {object} props - Additional props
 */
export function MaterialIcon({ name, className = '', ...props }) {
  return (
    <span
      className={`material-symbols-outlined select-none inline-flex items-center justify-center leading-none ${className}`}
      data-icon={name}
      aria-hidden="true"
      {...props}
    >
      {name}
    </span>
  )
}

export default MaterialIcon
