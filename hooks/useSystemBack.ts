import { useEffect } from 'react';
import { BackHandler, Platform } from 'react-native';
import { useRouter } from 'expo-router';

/**
 * Ensures the Android system navigation Back button reliably navigates
 * to the previous screen in the Expo Router stack.
 */
export function useSystemBack(onCustomBack?: () => boolean) {
  const router = useRouter();

  useEffect(() => {
    if (Platform.OS !== 'android') return;

    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      if (onCustomBack && onCustomBack()) {
        return true;
      }
      if (router.canGoBack()) {
        router.back();
        return true;
      }
      return false;
    });

    return () => subscription.remove();
  }, [router, onCustomBack]);
}
