/* Device-level controls: screen brightness and phone permissions.
 * In the Android app these use native plugins; in a browser they fall back to what the web allows. */
import { Capacitor } from '@capacitor/core';
import { ScreenBrightness } from '@capacitor-community/screen-brightness';
import { NativeSettings, AndroidSettings, IOSSettings } from 'capacitor-native-settings';
import { SpeechRecognition as NativeSR } from '@capacitor-community/speech-recognition';
import { notificationsSupported, requestNotificationPermission } from './notify';

export const isNative = () => typeof window !== 'undefined' && Capacitor.isNativePlatform();

/* ---------- brightness ---------- */

/** Native app: sets the real screen brightness while LIFE-EASE is open (phone setting restored when following the phone).
 *  Browser: websites cannot change screen brightness, so the app can only dim itself (see BrightnessOverlay). */
export async function applyNativeBrightness(followPhone: boolean, level: number) {
  if (!isNative()) return;
  try {
    await ScreenBrightness.setBrightness({ brightness: followPhone ? -1 : Math.min(1, Math.max(0.05, level)) });
  } catch (e) {
    console.warn('Brightness change not available', e);
  }
}

/* ---------- permissions ---------- */

export type PermState = 'granted' | 'denied' | 'prompt' | 'unsupported' | 'unknown';

async function queryWeb(name: string): Promise<PermState> {
  try {
    const r = await navigator.permissions.query({ name: name as PermissionName });
    return r.state as PermState;
  } catch {
    return 'unknown';
  }
}

export async function microphoneStatus(): Promise<PermState> {
  if (isNative()) {
    try {
      const p = await NativeSR.checkPermissions();
      return (p.speechRecognition === 'prompt-with-rationale' ? 'prompt' : p.speechRecognition) as PermState;
    } catch {
      return 'unknown';
    }
  }
  if (!navigator.mediaDevices?.getUserMedia) return 'unsupported';
  return queryWeb('microphone');
}

export async function requestMicrophone(): Promise<PermState> {
  if (isNative()) {
    try {
      const p = await NativeSR.requestPermissions();
      return p.speechRecognition === 'granted' ? 'granted' : 'denied';
    } catch {
      return 'unknown';
    }
  }
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    stream.getTracks().forEach((t) => t.stop());
    return 'granted';
  } catch {
    return 'denied';
  }
}

export async function notificationStatus(): Promise<PermState> {
  if (!notificationsSupported()) return 'unsupported';
  const p = Notification.permission;
  return p === 'default' ? 'prompt' : (p as PermState);
}

export async function requestNotifications(): Promise<PermState> {
  const r = await requestNotificationPermission();
  return r === 'default' ? 'prompt' : (r as PermState);
}

/** Apps cannot switch a permission off by themselves; this opens the phone's settings page for LIFE-EASE where the user can. */
export async function openPhoneAppSettings(): Promise<boolean> {
  if (!isNative()) return false;
  try {
    await NativeSettings.open({ optionAndroid: AndroidSettings.ApplicationDetails, optionIOS: IOSSettings.App });
    return true;
  } catch {
    return false;
  }
}
