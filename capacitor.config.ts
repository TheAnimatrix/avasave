import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.avarnic.avasave',
  appName: 'avasave',
  webDir: 'dist',
  backgroundColor: '#fbfbfd',
  android: {
    adjustMarginsForEdgeToEdge: 'disable',
  },
  plugins: {
    LocalNotifications: {
      smallIcon: 'ic_stat_avasave',
      iconColor: '#141319',
    },
  },
};

export default config;
