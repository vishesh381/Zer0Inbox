import React, {useEffect} from 'react';
import {Alert, Button, Platform, StatusBar, StyleSheet, Text, useColorScheme, View} from 'react-native';
import {SafeAreaProvider, useSafeAreaInsets} from 'react-native-safe-area-context';
import axios from 'axios';
import Config from 'react-native-config';
import {GoogleSignin} from '@react-native-google-signin/google-signin';

const API = Config.API_URL || (Platform.OS === 'android' ? 'http://10.0.2.2:8080' : 'http://localhost:8080');

function App() {
  const isDarkMode = useColorScheme() === 'dark';

useEffect(() => {
  GoogleSignin.configure({
    webClientId: Config.WEB_CLIENT_ID,
    offlineAccess: true,                 // enables serverAuthCode in the response
    ...(Platform.OS === 'android' ? {    // optional: only if you lost the refresh token on server
      forceCodeForRefreshToken: true
    } : {})
  });
}, []);

  return (
    <SafeAreaProvider>
      <StatusBar barStyle={isDarkMode ? 'light-content' : 'dark-content'} />
      <AppContent />
    </SafeAreaProvider>
  );
}

function AppContent() {
  const insets = useSafeAreaInsets();

  const onSignIn = async () => {
  try {
    await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
    const result = await GoogleSignin.signIn(); // AuthorizationResult

    if (result.type !== 'success') {
      Alert.alert('Sign-in cancelled');
      return; 
    }

    const { serverAuthCode } = result.data; // <-- HERE
    if (!serverAuthCode) {
      Alert.alert('Missing serverAuthCode', 'Ensure WEB_CLIENT_ID and offlineAccess are set.');
      return;
    }

    await axios.post(`${API}/auth/google/exchange`, { serverAuthCode });
    Alert.alert('Linked!', 'Tokens saved on backend. You can now fetch unread.');
  } catch (e: any) {
    Alert.alert('Sign-in failed', e?.message ?? 'Unknown error');
  }
};

  const fetchUnread = async () => {
    try {
      const {data} = await axios.get(`${API}/mail/unread?max=10`);
      const ids = (data || []).map((m: any) => m.id).join(', ');
      Alert.alert('Unread IDs', ids || 'None');
    } catch (e: any) {
      Alert.alert('Fetch failed', e?.message ?? 'Unknown error');
    }
  };

  return (
    <View style={[styles.container, {paddingTop: insets.top, paddingBottom: insets.bottom, paddingHorizontal: 16}]}>
      <Text style={styles.title}>ZeroInbox</Text>
      <Text style={styles.subtitle}>Link your Gmail to continue</Text>
      <View style={{height: 12}} />
      <Button title="Sign in with Google" onPress={onSignIn} />
      <View style={{height: 12}} />
      <Button title="Fetch Unread" onPress={fetchUnread} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {flex: 1, alignItems: 'center', justifyContent: 'center'},
  title: {fontSize: 22, fontWeight: '700'},
  subtitle: {opacity: 0.7, marginTop: 4},
});

export default App;
