import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Alert, RefreshControl, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '../../context/AuthContext';
import { ensureStudentEnrollments, getAttendanceByStudent, getCoursesForStudent } from '../../firebase/firestore';
import { Badge, Btn, Card, HeroBanner, NotifItem, ProgressBar, ScreenHeader, StatCard } from '../../components/UI';
import { COLORS, PALETTE } from '../../utils/theme';

export default function StudentDashboard() {
  const { width } = useWindowDimensions();
  const wide = width >= 900;
  const { user, profile, logout } = useAuth();
  const col = COLORS.student;
  const [courses, setCourses] = useState([]);
  const [attendance, setAttendance] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const load = useCallback(async () => {
    try {
      const matchedCourses = await getCoursesForStudent(profile);
      await ensureStudentEnrollments(user.uid, matchedCourses);
      const attendanceRows = await getAttendanceByStudent(user.uid);
      setCourses(matchedCourses);
      setAttendance(attendanceRows);
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [profile, user]);

  useEffect(() => {
    load();
  }, [load]);

  const presentCount = attendance.filter((item) => item.present).length;
  const attendancePct = attendance.length ? Math.round((presentCount / attendance.length) * 100) : 0;
  const firstName = (profile?.name || 'Student').split(' ')[0];

  const handleLogout = async () => {
    try {
      setLoggingOut(true);
      await logout();
    } catch (error) {
      Alert.alert('Logout failed', error.message || 'Please try again.');
    } finally {
      setLoggingOut(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              load();
            }}
          />
        }
      >
        <View style={styles.inner}>
          <HeroBanner
            role="student"
            badge="Student view"
            title={`Hello ${firstName}`}
            subtitle={`Your dashboard is scoped to ${profile?.faculty || 'your faculty'} and ${profile?.course || 'your course'}, so you only see your own academic stream.`}
            rightText={`${courses.length}`}
          />

          <View style={styles.actionRow}>
            <Btn label="Logout" onPress={handleLogout} color={col.primary} small outline loading={loggingOut} />
          </View>

          <ScreenHeader
            eyebrow="Overview"
            title="Your registered modules"
            subtitle="Modules, attendance, and ratings stay aligned to the faculty and course you selected during registration."
          />

          {loading ? (
            <ActivityIndicator color={col.primary} style={{ marginTop: 40 }} />
          ) : (
            <>
              <View style={[styles.statRow, wide && styles.statRowWide]}>
                <StatCard
                  label="Faculty"
                  value={profile?.faculty || 'Not set'}
                  icon="FA"
                  role="student"
                  helper="Registration scope"
                />
                <View style={[styles.statGap, wide && styles.statGapWide]} />
                <StatCard
                  label="Course"
                  value={profile?.course || 'Not set'}
                  icon="CR"
                  role="student"
                  helper="Academic program"
                />
              </View>

              <View style={[styles.grid, wide && styles.gridWide]}>
                <View style={[styles.mainColumn, wide && styles.mainColumnWide]}>
                  <Card brutal>
                    <Text style={styles.sectionTitle}>Attendance pulse</Text>
                    <ProgressBar value={attendancePct} color={col.primary} label="Marked attendance" />
                    <View style={styles.pillRow}>
                      <Badge label={`${presentCount} sessions present`} color={col.dark} bg={col.light} />
                      <Badge label={`${courses.length} modules linked`} color={PALETTE.warning} bg={PALETTE.warningBg} />
                    </View>
                  </Card>

                  <Card>
                    <Text style={styles.sectionTitle}>Available modules for your stream</Text>
                    {courses.length === 0 ? (
                      <Text style={styles.emptyText}>
                        No modules match your registered faculty and course yet. Ask the Principal Lecturer to add modules for your stream.
                      </Text>
                    ) : (
                      courses.map((course) => (
                        <View key={course.id} style={styles.courseRow}>
                          <View style={styles.courseAccent} />
                          <View style={{ flex: 1 }}>
                            <Text style={styles.courseName}>{course.name}</Text>
                            <Text style={styles.courseSub}>
                              {course.code} | {course.className || 'Class TBA'}
                            </Text>
                            <Text style={styles.courseSub}>
                              {course.lecturerName || 'Lecturer pending assignment'} | {course.venue || 'Venue TBA'}
                            </Text>
                          </View>
                          <Badge label="In my stream" color={col.dark} bg={col.light} />
                        </View>
                      ))
                    )}
                  </Card>
                </View>

                <View style={[styles.sideColumn, wide && styles.sideColumnWide]}>
                  <Card>
                    <Text style={styles.sectionTitle}>What you can do</Text>
                    <NotifItem
                      icon="AT"
                      title="Mark attendance"
                      subtitle="Go to the Attend tab and mark yourself present for your modules."
                    />
                    <NotifItem
                      icon="MD"
                      title="Rate the module"
                      subtitle="Leave a score for module quality and lecturer delivery separately."
                    />
                    <NotifItem
                      icon="SC"
                      title="Stay within your stream"
                      subtitle="Only modules tied to your faculty and course can appear in your student space."
                    />
                  </Card>
                </View>
              </View>
            </>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: PALETTE.page },
  content: { paddingBottom: 110 },
  inner: {
    width: '100%',
    maxWidth: 1180,
    alignSelf: 'center',
    paddingHorizontal: 16,
    paddingTop: 16,
  },
  actionRow: { alignItems: 'flex-end', marginBottom: 16 },
  statRow: {
    marginBottom: 16,
  },
  statRowWide: {
    flexDirection: 'row',
    alignItems: 'stretch',
  },
  statGap: {
    height: 10,
    width: 0,
  },
  statGapWide: {
    width: 14,
    height: 0,
  },
  sectionTitle: { fontSize: 16, fontWeight: '900', marginBottom: 12, color: PALETTE.ink },
  pillRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10 },
  grid: {
    gap: 2,
  },
  gridWide: {
    flexDirection: 'row',
    gap: 18,
    alignItems: 'flex-start',
  },
  mainColumn: {},
  mainColumnWide: {
    flex: 1.2,
  },
  sideColumn: {},
  sideColumnWide: {
    width: 330,
  },
  courseRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingVertical: 12,
    gap: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#E1EAF0',
  },
  courseAccent: {
    width: 8,
    alignSelf: 'stretch',
    borderRadius: 999,
    backgroundColor: '#D6EAF5',
  },
  courseName: { fontSize: 14, fontWeight: '800', color: PALETTE.ink },
  courseSub: { fontSize: 12, color: PALETTE.slate, marginTop: 3, lineHeight: 18 },
  emptyText: { fontSize: 13, color: PALETTE.slate, lineHeight: 20 },
});
