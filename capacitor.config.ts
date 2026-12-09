import type { CapacitorConfig } from '@capacitor/cli'

const config: CapacitorConfig = {
  appId: 'com.yesiltapinak.td',
  appName: 'Yeşim Tapınak Geçidi',
  webDir: 'dist',
  server: {
    androidScheme: 'https'
  },
  android: {
    backgroundColor: '#091311',
    allowMixedContent: false
  },
  ios: {
    backgroundColor: '#091311',
    contentInset: 'always'
  },
  plugins: {
    SplashScreen: {
      launchShowDuration: 600,
      backgroundColor: '#091311',
      showSpinner: false
    }
  }
}

export default config
