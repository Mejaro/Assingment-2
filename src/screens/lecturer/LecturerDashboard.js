import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Alert, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '../../context/AuthContext';
import { getCoursesByLecturer, getReportsByLecturer } from '../../firebase/firestore';
import { Badge, Btn, Card, HeroBanner, NotifItem, ProgressBar, ScreenHeader, StatCard } from '../../components/UI';
import { COLORS, PALETTE } from '../../utils/theme';

export default function LecturerDashboard() {
  const { user, profile, logout } = useAuth();
  const col = COLORS.lecturer;
  const [courses, setCourses] = useState([]);
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const load = useCallback(async () => {
    try {
      const [assignedCourses, submittedReports] = await Promise.all([
        getCoursesByLecturer(user.uid),
        getReportsByLecturer(user.uid),
      ]);
      setCourses(assignedCourses);
      setReports(submittedReports);
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [user]);

  useEffect(() => {
    load();
  }, [load]);

  const firstName = (profile?.name || 'Lecturer').split(' ')[0];
  const reviewedReports = reports.filter((report) => report.feedback).length;
  const reviewRate = reports.length ? Math.round((reviewedReports / reports.length) * 100) : 0;
  const hasAssignments = courses.length > 0;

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
        <HeroBanner
          role="lecturer"
          badge="Lecturer hub"
          title={`Welcome ${firstName}`}
          subtitle="Your attendance, reports, and class ratings unlock only after a Program Leader or Principal Lecturer assigns a module to you."
          rightText={`${courses.length}`}
        />

        <View style={styles.actionRow}>
          <Btn label="Logout" onPress={handleLogout} color={col.primary} small outline loading={loggingOut} />
        </View>

        <ScreenHeader
          eyebrow="Teaching scope"
          title="Assigned module control"
          subtitle="Lecturers stay flexible at registration, then the app activates teaching tools after assignment."
        />

        {loading ? (
          <ActivityIndicator color={col.primary} style={{ marginTop: 40 }} />
        ) : (
          <>
            <View style={styles.statRow}>
              <StatCard
                label="Assigned Modules"
                value={courses.length}
                icon="MD"
                role="lecturer"
                helper="Assigned by PL or PRL"
              />
              <View style={{ width: 10 }} />
              <StatCard
                label="Reports Filed"
                value={reports.length}
                icon="RP"
                role="lecturer"
                helper="Lecture reports submitted"
              />
            </View>

            <Card brutal>
              <Text style={styles.sectionTitle}>Report review progress</Text>
              <ProgressBar value={reviewRate} color={col.primary} label="Reviewed by leadership" />
              <View style={styles.pillRow}>
                <Badge label={`${reviewedReports} reviewed`} color={col.dark} bg={col.light} />
                <Badge
                  label={hasAssignments ? 'Attendance and reports unlocked' : 'Waiting for assignment'}
                  color={hasAssignments ? PALETTE.success : PALETTE.warning}
                  bg={hasAssignments ? PALETTE.successBg : PALETTE.warningBg}
                />
              </View>
            </Card>

            <Card>
              <Text style={styles.sectionTitle}>Assigned classes</Text>
              {!hasAssignments ? (
                <Text style={styles.emptyText}>
                  You do not have any assigned modules yet. Once a Program Leader or Principal Lecturer assigns one, you will be able to mark attendance, submit lecture reports, and rate the class experience.
                </Text>
              ) : (
                courses.map((course) => (
                  <View key={course.id} style={styles.courseRow}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.courseName}>{course.name}</Text>
                      <Text style={styles.courseSub}>
                        {course.code} | {course.faculty} | {course.program}
                      </Text>
                      <Text style={styles.courseSub}>
                        {course.className || 'Class TBA'} | {course.scheduledTime || 'Time TBA'}
                      </Text>
                    </View>
                    <Badge label="Assigned" color={col.dark} bg={col.light} />
                  </View>
                ))
              )}
            </Card>

            <Card>
              <Text style={styles.sectionTitle}>Next actions</Text>
              <NotifItem
                icon="AT"
                title="Mark attendance"
                subtitle="Use the Classes tab to capture attendance after assignment."
              />
              <NotifItem
                icon="RP"
                title="Submit structured reports"
                subtitle="The report form now follows the full faculty, class, topic, and recommendation structure."
              />
              <NotifItem
                icon="RT"
                title="Rate course and class"
                subtitle="Use the Rating tab to score module delivery and classroom conditions."
              />
            </Card>
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: PALETTE.page },
  content: { padding: 16, paddingBottom: 90 },
  actionRow: { alignItems: 'flex-end', marginBottom: 16 },
  statRow: { flexDirection: 'row', marginBottom: 14 },
  sectionTitle: { fontSize: 16, fontWeight: '900', marginBottom: 12, color: PALETTE.ink },
  pillRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10 },
  courseRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#D6E0E8',
  },
  courseName: { fontSize: 14, fontWeight: '800', color: PALETTE.ink },
  courseSub: { fontSize: 12, color: PALETTE.slate, marginTop: 3, lineHeight: 18 },
  emptyText: { fontSize: 13, color: PALETTE.slate, lineHeight: 20 },
});
