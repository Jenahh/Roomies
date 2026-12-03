import SoftChevron from '../components/SoftChevron';
import { useState } from 'react';
import { Image, Platform, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import roomiesLogo from '../../assets/Roomies Logo.png';
import { styles } from '../styles/LoginScreen.styles';
import { demoAccounts, type ResidentUser } from '../data/demoAccount';
import PasswordVisibilityIcon from '../components/auth/PasswordVisibilityIcon';
import { getImageSource } from '../utils/imageSource';

const loginRoles = [
  { id: 'resident', label: 'Resident', name: 'Resident', tint: '#EDF0FF', ink: '#4056DE' },
  { id: 'assistant', label: 'RA', name: 'Resident Assistant', tint: '#EAF6EF', ink: '#315F46' },
  { id: 'property-manager', label: 'Manager', name: 'Property Manager', tint: '#FFF2DC', ink: '#79521E' },
] as const;

type LoginScreenProps = {
  onBack?: () => void;
  onCreateAccount?: () => void;
  onResidentLogin: (user: ResidentUser) => void;
};

export default function LoginScreen({ onBack, onCreateAccount, onResidentLogin }: LoginScreenProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [message, setMessage] = useState('');
  const accountRole = demoAccounts.find(item => item.user.email === email.trim().toLowerCase())?.user.role;
  const theme = loginRoles.find(item => item.id === accountRole) ?? loginRoles[0];
  const expoDevelopment = typeof __DEV__ !== 'undefined' && __DEV__;
  const presentationEnabled = expoDevelopment
    || (Platform.OS === 'web' && typeof __ROOMIES_PRESENTATION__ !== 'undefined' && __ROOMIES_PRESENTATION__);

  async function logIn() {
    const normalizedEmail = email.trim().toLowerCase();
    const account = demoAccounts.find(account => account.user.email === normalizedEmail && account.password === password);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setMessage('Enter a valid email address.');
    } else if (!password) {
      setMessage('Enter your password.');
    } else if (account) {
      // Local demo credentials; replace with backend authentication when available.
      setMessage('');
      onResidentLogin(account.user);
    } else if (presentationEnabled && normalizedEmail === 'temi@gmail.com') {
      try {
        const { logInToPresentation } = await import('../data/presentationDemo');
        const resident = await logInToPresentation(normalizedEmail, password);
        if (resident) {
          setMessage('');
          onResidentLogin(resident);
        } else setMessage('Incorrect email or password.');
      } catch {
        setMessage(expoDevelopment
          ? 'Could not reach presentation login. Restart Expo from the Roomies checkout and reopen the app.'
          : 'Presentation login is unavailable.');
      }
    } else {
      setMessage('Incorrect email or password.');
    }
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.page} keyboardShouldPersistTaps="handled">
        <View style={styles.header}>
          <Pressable onPress={onBack} accessibilityRole="button" accessibilityLabel="Back to welcome" style={({ pressed }) => [styles.backButton, pressed && styles.linkPressed]}>
            <SoftChevron />
          </Pressable>
          <View pointerEvents="none" style={styles.logoCenter}>
            <Image source={getImageSource(roomiesLogo)} style={styles.logo} resizeMode="contain" accessibilityLabel="Roomies logo" />
          </View>
        </View>

        <Text accessibilityRole="header" numberOfLines={1} style={styles.title}>Welcome back.</Text>
        <View style={[styles.form, { backgroundColor: theme.tint }]}>
          <TextInput accessibilityLabel="Email" value={email} onChangeText={setEmail} placeholder="jane.doe@example.edu" placeholderTextColor="#7B7D87" keyboardType="email-address" autoCapitalize="none" autoCorrect={false} autoComplete="email" style={styles.input} />
          <View style={styles.passwordField}>
            <TextInput accessibilityLabel="Password" value={password} onChangeText={setPassword} placeholder="Enter your password" placeholderTextColor="#7B7D87" secureTextEntry={!showPassword} autoCapitalize="none" autoCorrect={false} autoComplete="current-password" onSubmitEditing={logIn} style={styles.passwordInput} />
            <Pressable accessibilityRole="button" accessibilityLabel={showPassword ? 'Hide password' : 'Show password'} accessibilityState={{ expanded: showPassword }} onPress={() => setShowPassword(value => !value)} style={({ pressed }) => [styles.visibilityButton, pressed && styles.linkPressed]}>
              <PasswordVisibilityIcon visible={showPassword} />
            </Pressable>
          </View>

          <Pressable accessibilityRole="button" onPress={() => setMessage('Password reset is not connected yet.')} style={({ pressed }) => [styles.forgotButton, pressed && styles.linkPressed]}>
            <Text style={styles.link}>Forgot password?</Text>
          </Pressable>
          {!!message && <Text accessibilityRole="alert" aria-live="polite" style={styles.message}>{message}</Text>}
          <Pressable accessibilityRole="button" onPress={logIn} style={({ pressed }) => [styles.loginButton, { backgroundColor: theme.ink }, pressed && styles.buttonPressed]}>
            <Text style={styles.loginText}>Log In</Text>
            
          </Pressable>
        </View>

        <View style={styles.createAccount}>
          <Text style={styles.createPrompt}>New to Roomies? </Text>
          <Pressable accessibilityRole="link" onPress={onCreateAccount} style={({ pressed }) => pressed && styles.linkPressed}>
            <Text style={styles.link}>Create Account</Text>
          </Pressable>
        </View>
        <View style={styles.footer}>
          <Text numberOfLines={1} style={styles.footerText}>A private space for roommates.</Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
