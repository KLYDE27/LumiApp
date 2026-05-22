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

import HomeIcon from '@/assets/icons/Home-icon.svg';
import ChatsIcon from '@/assets/icons/Chat-icon.svg';
import ShareIcon from '@/assets/icons/Share-menu.svg';
import ProfileIcon from '@/assets/icons/Profile-menu.svg';

export default function AdminTabLayout() {
  return (
    <Tabs
      screenOptions={{
        header: () => <LumiHeader />,
        tabBarStyle: {
          backgroundColor: Colors.brand.stallionBlack,
          borderTopWidth: 0,
          height: 85,
          paddingBottom: 8,
          paddingTop: 8,
        },
        tabBarActiveTintColor: Colors.brand.yellow,
        tabBarInactiveTintColor: Colors.brand.creamWhite,
        tabBarLabelStyle: { 
          fontFamily: Fonts.caption, 
          fontSize: 12,
          marginTop: 6 ,         // This creates the gap between the icon and text
        },
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Home', tabBarIcon: ({ color }) => <HomeIcon color={ color } /> }} />
      <Tabs.Screen name="chats" options={{ title: 'Chats', tabBarIcon: ({ color }) => <ChatsIcon color={ color } /> }} />
      <Tabs.Screen name="share" options={{ title: 'Share', tabBarIcon: ({ color }) => <ShareIcon color={ color } /> }} />
      <Tabs.Screen name="profile" options={{ title: 'Profile',tabBarIcon: ({ color }) => <ProfileIcon color={ color } /> }} />

      {/* Sub-pages hidden from tab bar */}
      <Tabs.Screen name="handoffs"          options={{ href: null }} />
      <Tabs.Screen name="pending-approvals" options={{ href: null }} />
      <Tabs.Screen name="common-questions"  options={{ href: null }} />
    </Tabs>
  );
}
