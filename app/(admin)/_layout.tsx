// =============================================================================
// (admin) LAYOUT — admin-only navigation
// Home tab shows the dashboard; Share shows the knowledge management hub.
// Exchange is hidden for admins (they don't earn sparks).
// =============================================================================

import { Tabs } from 'expo-router';
import React from 'react';
import { Home, MessageSquare, Share2, User } from 'lucide-react-native';

import { Colors, Fonts } from '@/constants/theme';
import { LumiHeader } from '@/components/lumi/LumiHeader';

export default function AdminTabLayout() {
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
      <Tabs.Screen name="index"   options={{ title: 'Home',   tabBarIcon: ({ color }) => <Home color={color} size={22} /> }} />
      <Tabs.Screen name="chats"   options={{ title: 'Chats',  tabBarIcon: ({ color }) => <MessageSquare color={color} size={22} /> }} />
      <Tabs.Screen name="share"   options={{ title: 'Share',  tabBarIcon: ({ color }) => <Share2 color={color} size={22} /> }} />
      <Tabs.Screen name="profile" options={{ title: 'Profile',tabBarIcon: ({ color }) => <User color={color} size={22} /> }} />

      {/* Sub-pages hidden from tab bar */}
      <Tabs.Screen name="handoffs"          options={{ href: null }} />
      <Tabs.Screen name="pending-approvals" options={{ href: null }} />
      <Tabs.Screen name="common-questions"  options={{ href: null }} />
    </Tabs>
  );
}
