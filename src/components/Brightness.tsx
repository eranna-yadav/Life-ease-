import { useEffect } from 'react';
import { useSettings } from '../store/store';
import { applyNativeBrightness, isNative } from '../lib/device';

/** Applies the brightness setting: real screen brightness in the Android app, a dimming layer in browsers. */
export function BrightnessController() {
  const { brightnessFollowPhone, brightness } = useSettings();
  const native = isNative();
  useEffect(() => { void applyNativeBrightness(brightnessFollowPhone, brightness); }, [brightnessFollowPhone, brightness]);
  if (native || brightnessFollowPhone || brightness >= 1) return null;
  return <div aria-hidden className="pointer-events-none fixed inset-0 z-[200] bg-black transition-opacity" style={{ opacity: Math.min(0.75, (1 - brightness) * 0.85) }} />;
}
