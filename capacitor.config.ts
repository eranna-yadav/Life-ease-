import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.lifeease.app',
  appName: 'LIFE-EASE',
  webDir: 'dist',
  android: { allowMixedContent: false },
};

export default config;
