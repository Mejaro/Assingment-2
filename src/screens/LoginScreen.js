import React, { useMemo, useState, useRef, useEffect } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  useWindowDimensions,
  Animated,
  Dimensions,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { BlurView } from 'expo-blur';
import { Btn, Card, DropdownSelect, Input, OptionChips } from '../components/UI';
import { getCourseOptionsForFaculty, getFacultyOptions, ROLE_OPTIONS } from '../data/catalog';
import { useAuth } from '../context/AuthContext';
import { PALETTE } from '../utils/theme';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

export default function LoginScreen() {
  const { width } = useWindowDimensions();
  const wide = width >= 980;
  const { login, register } = useAuth();
  const [tab, setTab] = useState('login');
  const [loading, setLoading] = useState(false);
  
  // Animation values
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(30)).current;
  const glowAnim = useRef(new Animated.Value(0)).current;
  
  // Form states
  const [email, setEmail] = useState('');
  const [pass, setPass] = useState('');
  const [rName, setRName] = useState('');
  const [rEmail, setREmail] = useState('');
  const [rPass, setRPass] = useState('');
  const [rRole, setRRole] = useState('student');
  const facultyOptions = useMemo(() => getFacultyOptions(), []);
  const [faculty, setFaculty] = useState(facultyOptions[0]?.value || '');
  const [course, setCourse] = useState(getCourseOptionsForFaculty(facultyOptions[0]?.value)[0]?.value || '');
  
  // Focus states for inputs
  const [focusedField, setFocusedField] = useState(null);
  
  const courseOptions = useMemo(() => getCourseOptionsForFaculty(faculty), [faculty]);
  const needsFacultyAndCourse = rRole === 'student' || rRole === 'prl';
  
  // Animation loop for glowing effect
  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(glowAnim, {
          toValue: 1,
          duration: 2000,
          useNativeDriver: true,
        }),
        Animated.timing(glowAnim, {
          toValue: 0,
          duration: 2000,
          useNativeDriver: true,
        }),
      ])
    ).start();
    
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 800,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 600,
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  const switchFaculty = (nextFaculty) => {
    const options = getCourseOptionsForFaculty(nextFaculty);
    setFaculty(nextFaculty);
    setCourse(options[0]?.value || '');
  };

  const switchRole = (nextRole) => {
    setRRole(nextRole);
    if (!faculty && facultyOptions[0]?.value) {
      switchFaculty(facultyOptions[0].value);
    }
  };

  const doLogin = async () => {
    if (!email.trim() || !pass) {
      Alert.alert('Missing details', 'Please enter your email and password to continue.');
      return;
    }
    
    if (!email.includes('@')) {
      Alert.alert('Invalid email', 'Please enter a valid email address.');
      return;
    }

    setLoading(true);
    try {
      await login(email.trim(), pass);
    } catch (error) {
      Alert.alert('Login Failed', error.message || 'Unable to sign in. Please check your credentials.');
    } finally {
      setLoading(false);
    }
  };

  const doRegister = async () => {
    if (!rName.trim() || !rEmail.trim() || !rPass) {
      Alert.alert('Missing Information', 'Please fill in all required fields to create your account.');
      return;
    }
    
    if (rPass.length < 6) {
      Alert.alert('Weak Password', 'Password must be at least 6 characters long.');
      return;
    }

    if (needsFacultyAndCourse && (!faculty || !course)) {
      Alert.alert('Academic Information Required', 'Please select your faculty and course to complete registration.');
      return;
    }

    setLoading(true);
    try {
      await register({
        email: rEmail.trim(),
        password: rPass,
        name: rName,
        role: rRole,
        faculty: rRole === 'student' ? faculty : '',
        course: rRole === 'student' ? course : '',
        managedFaculty: rRole === 'prl' ? faculty : '',
        managedCourse: rRole === 'prl' ? course : '',
      });
    } catch (error) {
      Alert.alert('Registration Failed', error.message || 'Unable to create account. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <LinearGradient
      colors={['#0a0e27', '#1a1f3a', '#0d1128']}
      style={styles.gradient}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
    >
      <SafeAreaView style={styles.safe}>
        <KeyboardAvoidingView 
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'} 
          style={{ flex: 1 }}
          keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 20}
        >
          <ScrollView 
            contentContainerStyle={styles.container} 
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            <Animated.View 
              style={[
                styles.shell, 
                wide && styles.shellWide,
                {
                  opacity: fadeAnim,
                  transform: [{ translateY: slideAnim }]
                }
              ]}
            >
              {/* Hero Section */}
              <View style={[styles.heroWrap, wide && styles.heroWrapWide]}>
                <LinearGradient
                  colors={['rgba(31,200,180,0.15)', 'rgba(31,200,180,0.05)', 'transparent']}
                  style={styles.heroGradient}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                >
                  <View style={styles.heroContent}>
                    <View style={styles.badgeContainer}>
                      <LinearGradient
                        colors={['#1fc8b4', '#0d9e8c']}
                        style={styles.badgeGradient}
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 1 }}
                      >
                        <Text style={styles.heroTag}>LUCT QUALITY REPORTING</Text>
                      </LinearGradient>
                    </View>
                    
                    <Text style={[styles.heroTitle, wide && styles.heroTitleWide]}>
                      Academic Excellence
                    </Text>
                    <Text style={[styles.heroTitle, wide && styles.heroTitleWide, styles.heroTitleAccent]}>
                      Reimagined
                    </Text>
                    
                    <Text style={styles.heroText}>
                      Join a community of educators and students committed to quality education and continuous improvement.
                    </Text>
                    
                    <View style={styles.statsContainer}>
                      <View style={styles.statItem}>
                        <Text style={styles.statNumber}>500+</Text>
                        <Text style={styles.statLabel}>Courses</Text>
                      </View>
                      <View style={styles.statDivider} />
                      <View style={styles.statItem}>
                        <Text style={styles.statNumber}>10K+</Text>
                        <Text style={styles.statLabel}>Students</Text>
                      </View>
                      <View style={styles.statDivider} />
                      <View style={styles.statItem}>
                        <Text style={styles.statNumber}>98%</Text>
                        <Text style={styles.statLabel}>Satisfaction</Text>
                      </View>
                    </View>
                  </View>
                </LinearGradient>
              </View>

              {/* Form Section */}
              <View style={[styles.formWrap, wide && styles.formWrapWide]}>
                <BlurView intensity={20} tint="dark" style={styles.formContainer}>
                  <View style={styles.tabBar}>
                    {['login', 'register'].map((item) => (
                      <TouchableOpacity
                        key={item}
                        onPress={() => setTab(item)}
                        style={[styles.tabBtn, tab === item && styles.tabBtnActive]}
                        activeOpacity={0.7}
                      >
                        <LinearGradient
                          colors={tab === item ? ['#1fc8b4', '#0d9e8c'] : ['transparent', 'transparent']}
                          style={styles.tabGradient}
                          start={{ x: 0, y: 0 }}
                          end={{ x: 1, y: 1 }}
                        >
                          <Text style={[styles.tabLabel, tab === item && styles.tabLabelActive]}>
                            {item === 'login' ? 'Sign In' : 'Create Account'}
                          </Text>
                        </LinearGradient>
                      </TouchableOpacity>
                    ))}
                  </View>

                  <View style={styles.formPanel}>
                    <Text style={styles.formHeaderText}>
                      {tab === 'login' ? 'Welcome Back' : 'Get Started'}
                    </Text>
                    <Text style={styles.formSubText}>
                      {tab === 'login' 
                        ? 'Sign in to access your dashboard and continue your academic journey' 
                        : 'Create an account to unlock all features and join our community'}
                    </Text>

                    {tab === 'login' ? (
                      <View style={styles.inputGroup}>
                        <Input
                          label="Email Address"
                          value={email}
                          onChangeText={setEmail}
                          placeholder="your@email.com"
                          keyboardType="email-address"
                          onFocus={() => setFocusedField('email')}
                          onBlur={() => setFocusedField(null)}
                          containerStyle={[
                            styles.inputWrapper,
                            focusedField === 'email' && styles.inputFocused
                          ]}
                        />
                        <Input
                          label="Password"
                          value={pass}
                          onChangeText={setPass}
                          placeholder="Enter your password"
                          secureTextEntry
                          onFocus={() => setFocusedField('password')}
                          onBlur={() => setFocusedField(null)}
                          containerStyle={[
                            styles.inputWrapper,
                            focusedField === 'password' && styles.inputFocused
                          ]}
                        />
                        
                        <View style={styles.helperRow}>
                          <TouchableOpacity style={styles.checkboxContainer}>
                            <View style={styles.checkbox} />
                            <Text style={styles.helperText}>Remember me</Text>
                          </TouchableOpacity>
                          <TouchableOpacity>
                            <Text style={[styles.helperText, styles.forgotLink]}>Forgot Password?</Text>
                          </TouchableOpacity>
                        </View>
                        
                        <Btn 
                          label={loading ? <ActivityIndicator color="#fff" /> : "Sign In"}
                          onPress={doLogin} 
                          gradientColors={['#1fc8b4', '#0d9e8c']}
                          loading={loading} 
                          style={styles.loginBtn}
                        />
                      </View>
                    ) : (
                      <View style={styles.inputGroup}>
                        <Input
                          label="Full Name"
                          value={rName}
                          onChangeText={setRName}
                          placeholder="Bahlakoana Mejaro"
                          onFocus={() => setFocusedField('name')}
                          onBlur={() => setFocusedField(null)}
                          containerStyle={[
                            styles.inputWrapper,
                            focusedField === 'name' && styles.inputFocused
                          ]}
                        />
                        <Input
                          label="Email Address"
                          value={rEmail}
                          onChangeText={setREmail}
                          placeholder="your@email.com"
                          keyboardType="email-address"
                          onFocus={() => setFocusedField('regEmail')}
                          onBlur={() => setFocusedField(null)}
                          containerStyle={[
                            styles.inputWrapper,
                            focusedField === 'regEmail' && styles.inputFocused
                          ]}
                        />
                        <Input
                          label="Password"
                          value={rPass}
                          onChangeText={setRPass}
                          placeholder="Create a strong password"
                          secureTextEntry
                          onFocus={() => setFocusedField('regPassword')}
                          onBlur={() => setFocusedField(null)}
                          containerStyle={[
                            styles.inputWrapper,
                            focusedField === 'regPassword' && styles.inputFocused
                          ]}
                        />

                        <Text style={styles.sectionLabel}>Select Your Role</Text>
                        <OptionChips 
                          options={ROLE_OPTIONS} 
                          value={rRole} 
                          onChange={switchRole}
                          chipStyle={styles.roleChip}
                          activeChipStyle={styles.activeRoleChip}
                        />

                        {needsFacultyAndCourse ? (
                          <View style={styles.academicFields}>
                            <DropdownSelect
                              label={rRole === 'student' ? 'Faculty' : 'Faculty to Monitor'}
                              value={faculty}
                              options={facultyOptions}
                              placeholder="Select faculty"
                              onChange={switchFaculty}
                              containerStyle={styles.dropdown}
                            />
                            <DropdownSelect
                              label={rRole === 'student' ? 'Course' : 'Course Stream'}
                              value={course}
                              options={courseOptions}
                              placeholder="Select course"
                              onChange={setCourse}
                              containerStyle={styles.dropdown}
                            />
                          </View>
                        ) : (
                          <View style={styles.roleHint}>
                            <Text style={styles.roleHintText}>
                              {rRole === 'lecturer'
                                ? '📚 Lecturers have access to all courses and modules they teach.'
                                : '🎓 Principal Lecturers manage academic quality across all faculties.'}
                            </Text>
                          </View>
                        )}

                        <Btn 
                          label={loading ? <ActivityIndicator color="#fff" /> : "Create Account"}
                          onPress={doRegister} 
                          gradientColors={['#1fc8b4', '#0d9e8c']}
                          loading={loading} 
                          style={styles.registerBtn}
                        />
                      </View>
                    )}
                  </View>
                </BlurView>
              </View>
            </Animated.View>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  gradient: {
    flex: 1,
  },
  safe: {
    flex: 1,
  },
  container: {
    flexGrow: 1,
    padding: 20,
    justifyContent: 'center',
    minHeight: '100%',
  },
  shell: {
    width: '100%',
    maxWidth: 1280,
    alignSelf: 'center',
  },
  shellWide: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 40,
  },
  heroWrap: {
    marginBottom: 24,
  },
  heroWrapWide: {
    flex: 1.2,
    marginBottom: 0,
  },
  heroGradient: {
    borderRadius: 40,
    overflow: 'hidden',
    padding: 32,
    borderWidth: 1,
    borderColor: 'rgba(31,200,180,0.2)',
  },
  heroContent: {
    gap: 16,
  },
  badgeContainer: {
    alignSelf: 'flex-start',
    borderRadius: 30,
    overflow: 'hidden',
  },
  badgeGradient: {
    paddingHorizontal: 16,
    paddingVertical: 6,
  },
  heroTag: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1.5,
    color: '#fff',
    textTransform: 'uppercase',
  },
  heroTitle: {
    fontSize: 44,
    fontWeight: '800',
    color: '#fff',
    lineHeight: 52,
  },
  heroTitleWide: {
    fontSize: 52,
    lineHeight: 60,
  },
  heroTitleAccent: {
    color: '#1fc8b4',
    marginTop: -8,
  },
  heroText: {
    fontSize: 15,
    lineHeight: 24,
    color: 'rgba(255,255,255,0.7)',
    marginTop: 8,
    maxWidth: '80%',
  },
  statsContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 24,
    gap: 20,
  },
  statItem: {
    alignItems: 'center',
  },
  statNumber: {
    fontSize: 28,
    fontWeight: '800',
    color: '#1fc8b4',
  },
  statLabel: {
    fontSize: 12,
    color: 'rgba(255,255,255,0.6)',
    marginTop: 4,
  },
  statDivider: {
    width: 1,
    height: 30,
    backgroundColor: 'rgba(255,255,255,0.2)',
  },
  formWrap: {
    width: '100%',
  },
  formWrapWide: {
    width: 500,
  },
  formContainer: {
    borderRadius: 32,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(31,200,180,0.3)',
  },
  tabBar: {
    flexDirection: 'row',
    padding: 8,
    gap: 8,
    backgroundColor: 'rgba(0,0,0,0.3)',
  },
  tabBtn: {
    flex: 1,
    borderRadius: 24,
    overflow: 'hidden',
  },
  tabGradient: {
    paddingVertical: 12,
    alignItems: 'center',
  },
  tabBtnActive: {
    shadowColor: '#1fc8b4',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 5,
  },
  tabLabel: {
    color: 'rgba(255,255,255,0.6)',
    fontSize: 15,
    fontWeight: '600',
  },
  tabLabelActive: {
    color: '#fff',
    fontWeight: '700',
  },
  formPanel: {
    padding: 32,
  },
  formHeaderText: {
    color: '#fff',
    fontSize: 28,
    fontWeight: '800',
    marginBottom: 8,
  },
  formSubText: {
    color: 'rgba(255,255,255,0.6)',
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 28,
  },
  inputGroup: {
    gap: 16,
  },
  inputWrapper: {
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.05)',
  },
  inputFocused: {
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderWidth: 1,
    borderColor: '#1fc8b4',
  },
  helperRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 4,
    marginBottom: 8,
  },
  checkboxContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  checkbox: {
    width: 18,
    height: 18,
    borderRadius: 4,
    borderWidth: 2,
    borderColor: 'rgba(31,200,180,0.5)',
    backgroundColor: 'transparent',
  },
  helperText: {
    color: 'rgba(255,255,255,0.5)',
    fontSize: 13,
  },
  forgotLink: {
    color: '#1fc8b4',
  },
  loginBtn: {
    marginTop: 8,
    borderRadius: 12,
  },
  registerBtn: {
    marginTop: 8,
    borderRadius: 12,
  },
  sectionLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: '#fff',
    marginTop: 8,
    marginBottom: 12,
  },
  roleChip: {
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderRadius: 20,
  },
  activeRoleChip: {
    backgroundColor: '#1fc8b4',
  },
  academicFields: {
    gap: 12,
  },
  dropdown: {
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderRadius: 12,
  },
  roleHint: {
    backgroundColor: 'rgba(31,200,180,0.1)',
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(31,200,180,0.2)',
    marginVertical: 8,
  },
  roleHintText: {
    fontSize: 13,
    color: 'rgba(255,255,255,0.7)',
    lineHeight: 20,
  },
});
