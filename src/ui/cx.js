import { twMerge } from 'tailwind-merge'

/** Joins class names; a later class wins over an earlier one of the same kind (w-auto over w-full). */
export const cx = (...classes) => twMerge(classes.filter(Boolean).join(' '))
