import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { Text, View } from 'react-native';

import { useAuth } from '../context/AuthContext';
import { COLORS, PALETTE } from '../utils/theme';

import LoginScreen from '../screens/LoginScreen';

import StudentDashboard from '../screens/student/StudentDashboard';
import StudentCourses, { StudentAttendance, StudentRating } from '../screens/student/StudentCourses';

import LecturerDashboard from '../screens/lecturer/LecturerDashboard';
import ReportForm from '../screens/lecturer/ReportForm';
import AttendanceMarker, { LecturerMonitoring } from '../screens/lecturer/AttendanceMarker';

import PRLDashboard, {
  PRLReports,
  PRLCourses,
  PRLRating,
  PRLClasses,
  PRLMonitoring,
} from '../screens/prl/PRLDashboard';

import PLDashboard, {
  PLCourses,
  PLReports,
  PLLecturers,
  PLClasses,
  PLRating,
  PLMonitoring,
} from '../screens/pl/PLDashboard';

const Tab = createBottomTabNavigator();
const Stack = createNativeStackNavigator();

const initials = (label) => label.slice(0, 2).toUpperCase();

const tabOptions = (roleColor) => ({
  headerShown: false,
  tabBarActiveTintColor: roleColor.primary,
  tabBarInactiveTintColor: '#7E96B2',
  sceneStyle: {
    backgroundColor: PALETTE.page,
  },
  tabBarStyle: {
    position: 'absolute',
    left: 12,
    right: 12,
    bottom: 12,
    height: 78,
    paddingTop: 10,
    paddingBottom: 12,
    paddingHorizontal: 8,
    borderTopWidth: 0,
    borderRadius: 26,
    backgroundColor: 'rgba(8, 27, 58, 0.96)',
    elevation: 0,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 16 },
    shadowOpacity: 0.28,
    shadowRadius: 24,
  },
  tabBarLabelStyle: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.2,
    marginTop: 2,
  },
});

const icon = (label) => ({ color, focused }) => (
  <View
    style={{
      width: 30,
      height: 30,
      alignItems: 'center',
      justifyContent: 'center',
      borderRadius: 12,
      borderWidth: 1,
      borderColor: focused ? color : 'rgba(255,255,255,0.1)',
      backgroundColor: focused ? `${color}20` : 'rgba(255,255,255,0.02)',
    }}
  >
    <Text style={{ color, fontSize: 10, fontWeight: '900' }}>{initials(label)}</Text>
  </View>
);

function StudentNav() {
  const col = COLORS.student;
  return (
    <Tab.Navigator screenOptions={({ route }) => ({ ...tabOptions(col), tabBarIcon: icon(route.name) })}>
      <Tab.Screen name="Home" component={StudentDashboard} />
      <Tab.Screen name="Modules" component={StudentCourses} />
      <Tab.Screen name="Attend" component={StudentAttendance} />
      <Tab.Screen name="Rating" component={StudentRating} />
    </Tab.Navigator>
  );
}

function LecturerNav() {
  const col = COLORS.lecturer;
  return (
    <Tab.Navigator screenOptions={({ route }) => ({ ...tabOptions(col), tabBarIcon: icon(route.name) })}>
      <Tab.Screen name="Home" component={LecturerDashboard} />
      <Tab.Screen name="Classes" component={AttendanceMarker} />
      <Tab.Screen name="Report" component={ReportForm} />
      <Tab.Screen name="Rating" component={LecturerMonitoring} />
    </Tab.Navigator>
  );
}

function PRLNav() {
  const col = COLORS.prl;
  return (
    <Tab.Navigator screenOptions={({ route }) => ({ ...tabOptions(col), tabBarIcon: icon(route.name) })}>
      <Tab.Screen name="Home" component={PRLDashboard} />
      <Tab.Screen name="Courses" component={PRLCourses} />
      <Tab.Screen name="Reports" component={PRLReports} />
      <Tab.Screen name="Monitor" component={PRLMonitoring} />
      <Tab.Screen name="Classes" component={PRLClasses} />
      <Tab.Screen name="Rating" component={PRLRating} />
    </Tab.Navigator>
  );
}

function PLNav() {
  const col = COLORS.pl;
  return (
    <Tab.Navigator screenOptions={({ route }) => ({ ...tabOptions(col), tabBarIcon: icon(route.name) })}>
      <Tab.Screen name="Home" component={PLDashboard} />
      <Tab.Screen name="Courses" component={PLCourses} />
      <Tab.Screen name="Reports" component={PLReports} />
      <Tab.Screen name="Monitor" component={PLMonitoring} />
      <Tab.Screen name="Classes" component={PLClasses} />
      <Tab.Screen name="Lectures" component={PLLecturers} />
      <Tab.Screen name="Rating" component={PLRating} />
    </Tab.Navigator>
  );
}

export default function AppNavigator() {
  const { user, profile, loading } = useAuth();

  if (loading) {
    return null;
  }

  if (!user || !profile) {
    return (
      <Stack.Navigator screenOptions={{ headerShown: false, contentStyle: { backgroundColor: PALETTE.page } }}>
        <Stack.Screen name="Login" component={LoginScreen} />
      </Stack.Navigator>
    );
  }

  switch (profile.role) {
    case 'student':
      return <StudentNav />;
    case 'lecturer':
      return <LecturerNav />;
    case 'prl':
      return <PRLNav />;
    case 'pl':
      return <PLNav />;
    default:
      return <StudentNav />;
  }
}
