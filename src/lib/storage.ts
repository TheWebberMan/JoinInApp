import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";

// Web-appen gemte tokenet i localStorage. På telefonen bruger vi SecureStore
// (iOS Keychain / Android Keystore), så tokenet ligger krypteret.
// SecureStore findes ikke på web, så dér falder vi tilbage til localStorage.
const isWeb = Platform.OS === "web";

export const tokenStorage = {
  get: (key: string) => (isWeb ? Promise.resolve(localStorage.getItem(key)) : SecureStore.getItemAsync(key)),
  set: (key: string, value: string) =>
    isWeb ? Promise.resolve(localStorage.setItem(key, value)) : SecureStore.setItemAsync(key, value),
  remove: (key: string) => (isWeb ? Promise.resolve(localStorage.removeItem(key)) : SecureStore.deleteItemAsync(key)),
};
