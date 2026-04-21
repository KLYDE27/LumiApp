// =============================================================================
// (tabs) LAYOUT — student-only navigation.
// Admin users are redirected to /(admin) by useProtectedRoute in AuthContext.
// =============================================================================

import { Tabs } from 'expo-router';
import React from 'react';
import { Home, MessageSquare, Share2, Repeat, User } from 'lucide-react-native';

import { Colors, Fonts } from '@/constants/theme';
import { LumiHeader } from '@/components/lumi/LumiHeader';

export default function StudentTabLayout() {
  return (
    <Tabs
      screenOptions={{
        header: () => <LumiHeader />,
        tabBarStyle: {
          backgroundColor: Colors.brand.stallionBlack,
          borderTopWidth: 0,
          height: 70,
          paddingBottom: 10,
          paddingTop: 6,
        },
        tabBarActiveTintColor: Colors.brand.yellow,
        tabBarInactiveTintColor: Colors.brand.creamWhite,
        tabBarLabelStyle: { fontFamily: Fonts.caption, fontSize: 11 },
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Home', tabBarIcon: ({ color }) => <Home color={color} size={22} /> }} />
      <Tabs.Screen name="chats" options={{ title: 'Chats', tabBarIcon: ({ color }) => <MessageSquare color={color} size={22} /> }} />
      <Tabs.Screen name="share" options={{ title: 'Share', tabBarIcon: ({ color }) => <Share2 color={color} size={22} /> }} />
      <Tabs.Screen name="exchange" options={{ title: 'Exchange', tabBarIcon: ({ color }) => <Repeat color={color} size={22} /> }} />
      <Tabs.Screen name="profile" options={{ title: 'Profile', tabBarIcon: ({ color }) => <User color={color} size={22} /> }} />
    </Tabs>
  );
}
