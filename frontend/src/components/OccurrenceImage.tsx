import { assetUrl } from '../api/client'

const PLACEHOLDER = '/placeholder.svg'

export function OccurrenceImage({ src, alt = '', class: cls }: { src: string | null | undefined; alt?: string; class?: string }) {
  return (
    <img
      src={assetUrl(src) ?? PLACEHOLDER}
      alt={alt}
      class={cls}
      onError={(e) => {
        const img = e.currentTarget as HTMLImageElement
        if (!img.src.endsWith(PLACEHOLDER)) img.src = PLACEHOLDER
      }}
    />
  )
}
