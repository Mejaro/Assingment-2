import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Alert, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '../../context/AuthContext';
import {
  addFeedbackToReport,
  getAllRatings,
  getClassSummary,
  getCoursesForProgramLeader,
  getRatingSummaryByCourse,
  getReportsForProgramLeader,
} from '../../firebase/firestore';
import { Badge, Btn, Card, HeroBanner, Input, ProgressBar, ScreenHeader, StarRating, StatCard } from '../../components/UI';
import { COLORS, PALETTE } from '../../utils/theme';

export default function PRLDashboard() {
  const { profile, logout } = useAuth();
  const col = COLORS.prl;
  const [courses, setCourses] = useState([]);
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loggingOut, setLoggingOut] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const [streamCourses, streamReports] = await Promise.all([
          getCoursesForProgramLeader(profile),
          getReportsForProgramLeader(profile),
        ]);
        setCourses(streamCourses);
        setReports(streamReports);
      } catch (error) {
        console.error(error);
      } finally {
        setLoading(false);
      }
    })();
  }, [profile]);

  const pending = reports.filter((report) => !report.feedback).length;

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
      <ScrollView contentContainerStyle={styles.content}>
        <HeroBanner
          role="prl"
          badge="Program Leader"
          title="Stream leadership"
          subtitle={`You are monitoring ${profile?.managedFaculty || 'your faculty'} / ${profile?.managedCourse || 'your course'} and can only see courses, classes, reports, ratings, and monitoring inside that stream.`}
          rightText={`${courses.length}`}
        />
        <View style={styles.actionRow}>
          <Btn label="Logout" onPress={handleLogout} color={col.primary} small outline loading={loggingOut} />
        </View>
        <ScreenHeader eyebrow="Scope" title="Program Leader dashboard" subtitle="Courses, reports, monitoring, rating, and classes for one selected stream." />

        {loading ? (
          <ActivityIndicator color={col.primary} style={{ marginTop: 40 }} />
        ) : (
          <>
            <View style={styles.statRow}>
              <StatCard label="Courses" value={courses.length} icon="CR" role="prl" helper="Modules in your stream" />
              <View style={{ width: 10 }} />
              <StatCard label="Reports" value={reports.length} icon="RP" role="prl" helper="Lecturer reports received" />
            </View>
            <Card brutal>
              <Text style={styles.sectionTitle}>Feedback queue</Text>
              <Text style={styles.bodyText}>
                Add feedback to lecturer reports so the Principal Lecturer sees reviewed, contextualised submissions from your stream.
              </Text>
              <View style={styles.summaryRow}>
                <Badge label={`${pending} awaiting feedback`} color={PALETTE.warning} bg={PALETTE.warningBg} />
                <Badge label={`${reports.length - pending} reviewed`} color={PALETTE.success} bg={PALETTE.successBg} />
              </View>
            </Card>
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

export function PRLReports() {
  const { profile } = useAuth();
  const col = COLORS.prl;
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selected, setSelected] = useState(null);
  const [feedback, setFeedback] = useState('');
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    try {
      setReports(await getReportsForProgramLeader(profile));
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [profile]);

  useEffect(() => {
    load();
  }, [load]);

  const submitFeedback = async (id) => {
    if (!feedback.trim()) {
      Alert.alert('Missing feedback', 'Enter feedback before saving.');
      return;
    }

    setSaving(true);
    try {
      await addFeedbackToReport(id, feedback.trim(), profile?.name || 'Program Leader');
      setReports((current) => current.map((item) => (item.id === id ? { ...item, feedback } : item)));
      setFeedback('');
      setSelected(null);
    } catch (error) {
      Alert.alert('Unable to save feedback', error.message);
    } finally {
      setSaving(false);
    }
  };

  if (selected) {
    const report = reports.find((item) => item.id === selected);

    return (
      <SafeAreaView style={styles.safe} edges={['top']}>
        <ScrollView contentContainerStyle={styles.content}>
          <Btn label="Back to reports" onPress={() => setSelected(null)} color={col.primary} small outline />
          <View style={{ height: 12 }} />
          <Card brutal>
            <Text style={styles.title}>{report.courseName}</Text>
            <Text style={styles.sub}>{report.courseCode} | {report.week} | {report.date}</Text>

            {[
              ['Faculty Name', report.faculty],
              ['Class Name', report.className],
              ['Course Name', report.courseName],
              ['Course Code', report.courseCode],
              ['Lecturer Name', report.lecturerName],
              ['Actual Students Present', `${report.actualStudents}`],
              ['Registered Students', `${report.registeredStudents}`],
              ['Venue of the Class', report.venue],
              ['Scheduled Lecture Time', report.scheduledTime],
              ['Topic Taught', report.topic],
            ].map(([label, value]) => (
              <View key={label} style={styles.detailRow}>
                <Text style={styles.detailKey}>{label}</Text>
                <Text style={styles.detailVal}>{value || '-'}</Text>
              </View>
            ))}

            <Text style={styles.sectionTitle}>Learning Outcomes of the Topic</Text>
            <View style={styles.textBox}>
              <Text style={styles.bodyText}>{report.learningOutcomes || '-'}</Text>
            </View>

            <Text style={styles.sectionTitle}>Lecturer's Recommendations</Text>
            <View style={styles.textBox}>
              <Text style={styles.bodyText}>{report.recommendations || '-'}</Text>
            </View>

            {report.feedback ? (
              <View style={[styles.textBox, { backgroundColor: col.light }]}>
                <Text style={styles.sectionTitle}>Program Leader feedback</Text>
                <Text style={styles.bodyText}>{report.feedback}</Text>
              </View>
            ) : (
              <>
                <Input
                  label="Add feedback"
                  value={feedback}
                  onChangeText={setFeedback}
                  multiline
                  placeholder="Add feedback for the lecturer report"
                />
                <Btn label="Save feedback" onPress={() => submitFeedback(report.id)} color={col.primary} loading={saving} />
              </>
            )}
          </Card>
        </ScrollView>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} />}
      >
        <ScreenHeader eyebrow="Reports" title="Lecturer reports" subtitle="Review lecturer reports and add feedback within your stream." />
        {loading ? (
          <ActivityIndicator color={col.primary} style={{ marginTop: 40 }} />
        ) : reports.length === 0 ? (
          <Text style={styles.empty}>No lecturer reports in your stream yet.</Text>
        ) : (
          reports.map((report) => (
            <Card key={report.id}>
              <Text style={styles.title}>{report.courseName}</Text>
              <Text style={styles.sub}>
                {report.courseCode} | {report.week} | {report.lecturerName}
              </Text>
              <Text style={styles.bodyText}>Topic: {report.topic || '-'}</Text>
              <View style={styles.summaryRow}>
                <Badge
                  label={report.feedback ? 'Feedback added' : 'Needs review'}
                  color={report.feedback ? PALETTE.success : PALETTE.warning}
                  bg={report.feedback ? PALETTE.successBg : PALETTE.warningBg}
                />
                <Btn label="Open report" onPress={() => setSelected(report.id)} color={col.primary} small outline />
              </View>
            </Card>
          ))
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

export function PRLCourses() {
  const { profile } = useAuth();
  const col = COLORS.prl;
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      setCourses(await getCoursesForProgramLeader(profile));
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [profile]);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} />}
      >
        <ScreenHeader eyebrow="Courses" title="Courses in my stream" subtitle="View all courses and lecturers under your selected faculty and course stream." />
        {loading ? (
          <ActivityIndicator color={col.primary} style={{ marginTop: 40 }} />
        ) : courses.length === 0 ? (
          <Text style={styles.empty}>No courses found for your stream yet.</Text>
        ) : (
          courses.map((course) => (
            <Card key={course.id} brutal>
              <Text style={styles.title}>{course.name}</Text>
              <Text style={styles.sub}>
                {course.code} | {course.className || 'Class TBA'}
              </Text>
              <View style={styles.summaryRow}>
                <Badge label={course.lecturerName || 'Lecturer pending'} color={col.dark} bg={col.light} />
                <Badge label={`${course.registeredCount || 0} registered`} color={PALETTE.warning} bg={PALETTE.warningBg} />
              </View>
            </Card>
          ))
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

export function PRLMonitoring() {
  const { profile } = useAuth();
  const col = COLORS.prl;
  const [courses, setCourses] = useState([]);
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const [streamCourses, streamReports] = await Promise.all([
          getCoursesForProgramLeader(profile),
          getReportsForProgramLeader(profile),
        ]);
        setCourses(streamCourses);
        setReports(streamReports);
      } catch (error) {
        console.error(error);
      } finally {
        setLoading(false);
      }
    })();
  }, [profile]);

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView contentContainerStyle={styles.content}>
        <ScreenHeader eyebrow="Monitoring" title="Stream monitoring" subtitle="Track reporting health and class coverage across your monitored stream." />
        {loading ? (
          <ActivityIndicator color={col.primary} style={{ marginTop: 40 }} />
        ) : (
          <>
            <Card brutal>
              <Text style={styles.sectionTitle}>Module coverage</Text>
              {courses.length === 0 ? (
                <Text style={styles.empty}>No modules in your stream yet.</Text>
              ) : (
                courses.map((course) => {
                  const reportCount = reports.filter((report) => report.courseId === course.id).length;
                  const value = reportCount > 0 ? Math.min(100, 40 + reportCount * 20) : 0;
                  return <ProgressBar key={course.id} label={course.code} value={value} color={col.primary} />;
                })
              )}
            </Card>
            <Card>
              <Text style={styles.sectionTitle}>Monitoring note</Text>
              <Text style={styles.bodyText}>
                Use this tab to quickly see which modules are reporting consistently and which ones need follow-up in your faculty/course stream.
              </Text>
            </Card>
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

export function PRLClasses() {
  const { profile } = useAuth();
  const [classes, setClasses] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const summary = await getClassSummary(profile);
        setClasses(Object.values(summary).filter((item) => item.faculty === profile?.managedFaculty && item.program === profile?.managedCourse));
      } catch (error) {
        console.error(error);
      } finally {
        setLoading(false);
      }
    })();
  }, [profile]);

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView contentContainerStyle={styles.content}>
        <ScreenHeader eyebrow="Classes" title="Classes in my stream" subtitle="Class groups and linked modules for the stream you registered to monitor." />
        {loading ? (
          <ActivityIndicator color={COLORS.prl.primary} style={{ marginTop: 40 }} />
        ) : classes.length === 0 ? (
          <Text style={styles.empty}>No classes found in your stream yet.</Text>
        ) : (
          classes.map((item) => (
            <Card key={item.id}>
              <Text style={styles.title}>{item.className}</Text>
              <Text style={styles.sub}>{item.faculty} | {item.program}</Text>
              <Text style={styles.bodyText}>Modules: {item.modules.map((module) => module.code).join(', ')}</Text>
            </Card>
          ))
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

export function PRLRating() {
  const { profile } = useAuth();
  const [ratings, setRatings] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const allRatings = await getAllRatings();
        setRatings(
          allRatings.filter(
            (item) =>
              item.faculty === profile?.managedFaculty &&
              item.program === profile?.managedCourse &&
              (item.targetType === 'module' || item.targetType === 'lecturer')
          )
        );
      } catch (error) {
        console.error(error);
      } finally {
        setLoading(false);
      }
    })();
  }, [profile]);

  const grouped = useMemo(() => Object.values(getRatingSummaryByCourse(ratings)), [ratings]);

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView contentContainerStyle={styles.content}>
        <ScreenHeader eyebrow="Rating" title="Stream ratings" subtitle="Student ratings for modules and lecturers under your monitored stream." />
        {loading ? (
          <ActivityIndicator color={COLORS.prl.primary} style={{ marginTop: 40 }} />
        ) : grouped.length === 0 ? (
          <Text style={styles.empty}>No ratings submitted in your stream yet.</Text>
        ) : (
          grouped.map((item) => {
            const average = (item.total / item.count).toFixed(1);
            return (
              <Card key={item.courseId} brutal>
                <Text style={styles.title}>{item.courseName}</Text>
                <Text style={styles.sub}>{item.lecturerName || 'Lecturer pending'}</Text>
                <View style={{ marginVertical: 6 }}>
                  <StarRating value={Math.round(Number(average))} />
                </View>
                <Text style={styles.bodyText}>{average}/5 from {item.count} rating submissions</Text>
              </Card>
            );
          })
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: PALETTE.page },
  content: { padding: 16, paddingBottom: 90 },
  actionRow: { alignItems: 'flex-end', marginBottom: 16 },
  statRow: { flexDirection: 'row', marginBottom: 12 },
  sectionTitle: { fontSize: 15, fontWeight: '900', marginTop: 10, marginBottom: 8, color: PALETTE.ink },
  title: { fontSize: 15, fontWeight: '900', color: PALETTE.ink },
  sub: { fontSize: 12, color: PALETTE.slate, marginTop: 2, lineHeight: 18 },
  bodyText: { fontSize: 13, color: PALETTE.slate, lineHeight: 20, marginTop: 6 },
  detailRow: { marginBottom: 8 },
  detailKey: { fontSize: 11, color: PALETTE.slate, fontWeight: '900', textTransform: 'uppercase' },
  detailVal: { fontSize: 13, fontWeight: '700', color: PALETTE.ink, marginTop: 2 },
  textBox: { backgroundColor: '#FFFFFF', borderWidth: 2, borderColor: PALETTE.line, padding: 10, marginBottom: 10, marginTop: 6 },
  summaryRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10 },
  empty: { fontSize: 13, color: PALETTE.slate, textAlign: 'center', marginTop: 40, lineHeight: 20 },
});
