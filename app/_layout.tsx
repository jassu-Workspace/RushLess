import '../src/web.css'
import { Stack } from 'expo-router'
import { useFonts } from 'expo-font'
import { SafeAreaProvider } from 'react-native-safe-area-context'
export default function Layout() {
  const [loaded, error] = useFonts({
    Space: require('../assets/SpaceGrotesk-Bold.ttf'),
    Lato: require('../assets/Lato-Regular.ttf'),
    Strong: require('../assets/Lato-Bold.ttf'),
  })
  if (!loaded && !error) return null
  return (
    <SafeAreaProvider>
      <Stack screenOptions={{ headerShown: false }} />
    </SafeAreaProvider>
  )
}
