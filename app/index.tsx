import { Redirect } from "expo-router";

// This component will automatically redirect users to the login screen
// when they first open the app. In a real app, you would add logic here
// to check if the user is already authenticated.
export default function StartPage() {
  return <Redirect href="/login" />;
}
