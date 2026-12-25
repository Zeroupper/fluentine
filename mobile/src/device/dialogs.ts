import { Alert, Platform, ToastAndroid } from "react-native";

export const toast = (message: string) =>
  Platform.OS === "android" ? ToastAndroid.show(message, ToastAndroid.LONG) : Alert.alert(message);
