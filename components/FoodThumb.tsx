import { foodIcon, safeImage } from "@/lib/foodImage";

/** A food's picture: its own photo, the product photo, or an icon from its name. */
export default function FoodThumb({ name, image, size = 40 }: { name: string; image?: string; size?: number }) {
  const src = safeImage(image);
  return (
    <span className="fthumb" style={{ width: size, height: size, fontSize: Math.round(size * 0.55) }} aria-hidden="true">
      {src ? <img src={src} alt="" loading="lazy" referrerPolicy="no-referrer" onError={(e) => { e.currentTarget.style.display = "none"; }} /> : null}
      <span className="ficon">{foodIcon(name)}</span>
    </span>
  );
}
