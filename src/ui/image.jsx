import { useState } from 'react'
import { MaterialIcon } from '../components/common/MaterialIcon'
import { cx } from './cx'

/**
 * Image with a fixed box: grey placeholder while loading (no layout jump) and a
 * "Không có ảnh" fallback instead of a broken icon. `ratio` is a CSS aspect-ratio.
 */
export function EvidenceImage({ src, alt, ratio = '16 / 9', fit = 'contain', dark = false, className, imgClassName, label = 'Không có ảnh' }) {
  const [state, setState] = useState(src ? 'loading' : 'missing')
  const [current, setCurrent] = useState(src)
  if (src !== current) { setCurrent(src); setState(src ? 'loading' : 'missing') }
  return (
    <div className={cx('relative overflow-hidden rounded-md', dark ? 'bg-slate-900' : 'bg-slate-100', className)} style={{ aspectRatio: ratio }}>
      {state !== 'missing' && state !== 'error' && (
        <img
          src={src}
          alt={alt}
          loading="lazy"
          decoding="async"
          onLoad={() => setState('ready')}
          onError={() => setState('error')}
          className={cx('h-full w-full transition-opacity', fit === 'cover' ? 'object-cover' : 'object-contain', state === 'ready' ? 'opacity-100' : 'opacity-0', imgClassName)}
        />
      )}
      {(state === 'missing' || state === 'error') && (
        <div className={cx('absolute inset-0 flex flex-col items-center justify-center gap-1 text-xs', dark ? 'text-slate-400' : 'text-slate-500')}>
          <MaterialIcon name="image_not_supported" className="text-[16px]" />
          <span>{label}</span>
        </div>
      )}
    </div>
  )
}
