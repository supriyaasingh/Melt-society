import { ChocoArt } from "@/components/art/ChocoArt";

/** Real uploaded photo if available, otherwise the on-brand illustration. */
export function ProductVisual({
  image,
  artVariant,
  accentColor,
  name,
  className = "",
  priority = false,
}: {
  image: { url: string; altText: string } | null;
  artVariant: string;
  accentColor: string;
  name: string;
  className?: string;
  priority?: boolean;
}) {
  if (image) {
    return (
      // eslint-disable-next-line @next/next/no-img-element -- uploads are pre-resized WebP served from /media
      <img
        src={image.url}
        alt={image.altText || name}
        className={`h-full w-full object-cover ${className}`}
        loading={priority ? "eager" : "lazy"}
        decoding="async"
      />
    );
  }
  return <ChocoArt variant={artVariant} accent={accentColor} title={name} className={className} />;
}
