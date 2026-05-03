// =============================================================================
// (tabs) LAYOUT — student-only navigation.
// Admin users are redirected to /(admin) by useProtectedRoute in AuthContext.
// =============================================================================

import { Tabs } from 'expo-router';
import React from 'react';
import { Home, MessageSquare, Share2, Repeat, User } from 'lucide-react-native';

import { Colors, Fonts } from '@/constants/theme';
import { LumiHeader } from '@/components/lumi/LumiHeader';

import HomeIcon from '@/assets/icons/Home-icon.svg';
import ChatsIcon from '@/assets/icons/Chat-icon.svg';
import ShareIcon from '@/assets/icons/Share-menu.svg';
import ExchangeIcon from '@/assets/icons/Exchange-menu.svg';
import ProfileIcon from '@/assets/icons/Profile-menu.svg';

export default function StudentTabLayout() {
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
      <Tabs.Screen name="exchange" options={{ title: 'Exchange', tabBarIcon: ({ color }) => <ExchangeIcon color={ color } /> }} />
      <Tabs.Screen name="profile" options={{ title: 'Profile', tabBarIcon: ({ color }) => <ProfileIcon color={ color } /> }} />
    </Tabs>
  );
}
