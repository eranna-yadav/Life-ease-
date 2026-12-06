/* Cute 3D emoji artwork from Microsoft Fluent Emoji (MIT licence, see public/emoji3d/LICENSE-fluentui-emoji.txt).
 * Images are bundled in public/emoji3d so they work offline and inside the Android app.
 * Data still stores the plain emoji character; anything without 3D art falls back to the normal emoji. */
import { cx } from '../lib/util';

export const EMOJI_3D: Record<string, string> = {
  '🦁': 'lion', '🐼': 'panda', '🦄': 'unicorn', '🐯': 'tiger', '🐸': 'frog', '🐵': 'monkey', '🦊': 'fox', '🐰': 'rabbit', '🚀': 'rocket', '⚽': 'soccer',
  '👵': 'old-woman', '👴': 'old-man', '🧓': 'older-person', '🌸': 'cherry-blossom', '🌻': 'sunflower', '🪷': 'lotus', '🕊️': 'dove', '🕊': 'dove', '🌿': 'herb',
  '👩': 'woman', '👨': 'man', '🧑': 'person', '👩‍⚕️': 'woman-health-worker', '🏡': 'home', '💚': 'green-heart',
  '😊': 'happy', '😢': 'sad', '😟': 'worried', '🥺': 'lonely', '😨': 'scared', '😠': 'angry', '😕': 'confused', '😣': 'stressed',
};

/** Renders the 3D version of an emoji at `size` px. Decorative by default (alt=""); pass `label` when it carries meaning on its own. */
export function Emoji3D({ emoji, size = 48, label, className }: { emoji: string; size?: number; label?: string; className?: string }) {
  const slug = EMOJI_3D[emoji];
  if (!slug) {
    return <span role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true} className={cx('inline-block leading-none', className)} style={{ fontSize: size * 0.85 }}>{emoji}</span>;
  }
  return <img src={`/emoji3d/${slug}.webp`} alt={label || ''} width={size} height={size} draggable={false} loading="lazy" decoding="async" className={cx('inline-block select-none object-contain', className)} style={{ width: size, height: size }} />;
}
