import React from "react";
import { Redirect } from "expo-router";
import { useAuth } from "@clerk/expo";
import { LoadingState, Screen } from "@/components/AppUI";

export default function IndexRoute() {
  const { isLoaded, isSignedIn } = useAuth();
  if (!isLoaded) {
    return (
      <Screen bottomSpace={20}>
        <LoadingState />
      </Screen>
    );
  }
  return <Redirect href={isSignedIn ? "/(tabs)" : "/(auth)/sign-in"} />;
}
