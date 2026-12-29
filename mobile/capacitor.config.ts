import type { CapacitorConfig } from '@capacitor/cli'

const config: CapacitorConfig = {
  appId: 'cn.carcondition.mobile',
  appName: '逸动车况',
  webDir: 'dist',
  backgroundColor: '#0b0e14',
  loggingBehavior: 'none',
  android: { webContentsDebuggingEnabled: false },
  plugins: { SystemBars: { style: 'DARK', initialViewportFitValueHint: 'cover' } },
}

export default config
