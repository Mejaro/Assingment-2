import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Alert, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  ensureStudentEnrollments,
  getAttendanceByStudent,
  getCoursesForStudent,
  markStudentAttendance,
  submitRating,
} from '../../firebase/firestore';
import { useAuth } from '../../context/AuthContext';
import { Badge, Btn, Card, HeroBanner, ProgressBar, ScreenHeader, StarRating } from '../../components/UI';
import { COLORS, PALETTE } from '../../utils/theme';

export default function StudentCourses() {
  const { user, profile } = useAuth();
  const col = COLORS.student;
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      const matched = await getCoursesForStudent(profile);
      await ensureStudentEnrollments(user.uid, matched);
      setCourses(matched);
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
          role="student"
          badge="Modules"
          title="Stream modules"
          subtitle="These modules are filtered from your faculty and course registration."
          rightText={`${courses.length}`}
        />
        <ScreenHeader
          eyebrow="Modules"
          title="My academic stream"
          subtitle="Students only see modules that belong to their own faculty and course."
        />

        {loading ? (
          <ActivityIndicator color={col.primary} style={{ marginTop: 40 }} />
        ) : courses.length === 0 ? (
          <Text style={styles.empty}>No modules are available for your stream yet.</Text>
        ) : (
          courses.map((course) => (
            <Card key={course.id} brutal>
              <Text style={styles.name}>{course.name}</Text>
              <Text style={styles.sub}>
                {course.code} | {course.faculty}
              </Text>
              <Text style={styles.meta}>
                {course.program} | {course.className || 'Class TBA'} | {course.scheduledTime || 'Time TBA'}
              </Text>
              <View style={styles.summaryRow}>
                <Badge label={course.lecturerName || 'Lecturer pending'} color={col.dark} bg={col.light} />
                <Badge label={course.venue || 'Venue TBA'} color={PALETTE.warning} bg={PALETTE.warningBg} />
              </View>
            </Card>
          ))
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

export function StudentAttendance() {
  const { user, profile } = useAuth();
  const col = COLORS.student;
  const [courses, setCourses] = useState([]);
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      const [matchedCourses, attendanceRows] = await Promise.all([
        getCoursesForStudent(profile),
        getAttendanceByStudent(user.uid),
      ]);
      await ensureStudentEnrollments(user.uid, matchedCourses);
      setCourses(matchedCourses);
      setRecords(attendanceRows);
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

  const markAttendance = async (course) => {
    setSaving(course.id);
    try {
      await markStudentAttendance({ studentId: user.uid, course, markedBy: user.uid });
      Alert.alert('Attendance marked', `Your attendance for ${course.code} has been captured.`);
      await load();
    } catch (error) {
      Alert.alert('Unable to mark attendance', error.message);
    } finally {
      setSaving('');
    }
  };

  const today = new Date().toISOString().slice(0, 10);
  const todayMarkedIds = new Set(records.filter((item) => item.date === today).map((item) => item.courseId));
  const presentCount = records.filter((item) => item.present).length;
  const pct = records.length ? Math.round((presentCount / records.length) * 100) : 0;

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
          role="student"
          badge="Attendance"
          title="Mark attendance"
          subtitle="Students can mark attendance only for modules already linked to their stream."
          rightText={`${pct}%`}
        />
        <ScreenHeader eyebrow="Attendance" title="Class check-in" subtitle="Mark yourself present for today's lecture." />

        {!loading && records.length > 0 ? (
          <Card>
            <Text style={styles.sectionTitle}>Attendance strength</Text>
            <ProgressBar value={pct} color={col.primary} label="Recorded sessions" />
            <Badge label={`${presentCount} present records`} color={col.dark} bg={col.light} />
          </Card>
        ) : null}

        {loading ? (
          <ActivityIndicator color={col.primary} style={{ marginTop: 40 }} />
        ) : courses.length === 0 ? (
          <Text style={styles.empty}>No modules found for your stream.</Text>
        ) : (
          courses.map((course) => {
            const alreadyMarked = todayMarkedIds.has(course.id);
            return (
              <Card key={course.id}>
                <Text style={styles.name}>{course.name}</Text>
                <Text style={styles.sub}>
                  {course.code} | {course.className || 'Class TBA'} | {course.scheduledTime || 'Time TBA'}
                </Text>
                <View style={styles.courseFooter}>
                  <Badge
                    label={alreadyMarked ? 'Marked today' : 'Ready for check-in'}
                    color={alreadyMarked ? PALETTE.success : col.dark}
                    bg={alreadyMarked ? PALETTE.successBg : col.light}
                  />
                  <Btn
                    label={alreadyMarked ? 'Done' : 'Mark present'}
                    onPress={() => markAttendance(course)}
                    color={col.primary}
                    small
                    disabled={alreadyMarked}
                    loading={saving === course.id}
                  />
                </View>
              </Card>
            );
          })
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

export function StudentRating() {
  const { user, profile } = useAuth();
  const col = COLORS.student;
  const [courses, setCourses] = useState([]);
  const [moduleRatings, setModuleRatings] = useState({});
  const [lecturerRatings, setLecturerRatings] = useState({});
  const [submitted, setSubmitted] = useState({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState('');

  useEffect(() => {
    (async () => {
      try {
        const matched = await getCoursesForStudent(profile);
        await ensureStudentEnrollments(user.uid, matched);
        setCourses(matched);
      } catch (error) {
        console.error(error);
      } finally {
        setLoading(false);
      }
    })();
  }, [profile, user]);

  const submitBothRatings = async (course) => {
    const moduleScore = moduleRatings[course.id];
    const lecturerScore = lecturerRatings[course.id];

    if (!moduleScore || !lecturerScore) {
      Alert.alert('Incomplete rating', 'Rate both the module and the lecturer before submitting.');
      return;
    }

    setSaving(course.id);
    try {
      await submitRating({
        studentId: user.uid,
        lecturerId: course.lecturerId || '',
        lecturerName: course.lecturerName || 'Lecturer',
        courseId: course.id,
        courseName: course.name,
        faculty: course.faculty,
        program: course.program,
        className: course.className || '',
        stars: moduleScore,
        targetType: 'module',
      });
      await submitRating({
        studentId: user.uid,
        lecturerId: course.lecturerId || '',
        lecturerName: course.lecturerName || 'Lecturer',
        courseId: course.id,
        courseName: course.name,
        faculty: course.faculty,
        program: course.program,
        className: course.className || '',
        stars: lecturerScore,
        targetType: 'lecturer',
      });
      setSubmitted((current) => ({ ...current, [course.id]: true }));
    } catch (error) {
      Alert.alert('Unable to submit rating', error.message);
    } finally {
      setSaving('');
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView contentContainerStyle={styles.content}>
        <HeroBanner
          role="student"
          badge="Ratings"
          title="Rate module and lecturer"
          subtitle="Every module in your stream can receive feedback on both content quality and lecture delivery."
          rightText={`${courses.length}`}
        />
        <ScreenHeader eyebrow="Feedback" title="Student ratings" subtitle="Submit separate ratings for the module and the lecture." />

        {loading ? (
          <ActivityIndicator color={col.primary} style={{ marginTop: 40 }} />
        ) : courses.length === 0 ? (
          <Text style={styles.empty}>No modules available to rate yet.</Text>
        ) : (
          courses.map((course) => (
            <Card key={course.id} brutal>
              <Text style={styles.name}>{course.name}</Text>
              <Text style={styles.sub}>
                {course.code} | {course.lecturerName || 'Lecturer pending'}
              </Text>

              <Text style={styles.ratingLabel}>Rate module quality</Text>
              <StarRating value={moduleRatings[course.id] || 0} onChange={(value) => setModuleRatings((state) => ({ ...state, [course.id]: value }))} />

              <Text style={styles.ratingLabel}>Rate lecture delivery</Text>
              <StarRating value={lecturerRatings[course.id] || 0} onChange={(value) => setLecturerRatings((state) => ({ ...state, [course.id]: value }))} />

              <View style={styles.courseFooter}>
                {submitted[course.id] ? (
                  <Badge label="Ratings submitted" color={PALETTE.success} bg={PALETTE.successBg} />
                ) : (
                  <Btn
                    label="Submit ratings"
                    onPress={() => submitBothRatings(course)}
                    color={col.primary}
                    small
                    loading={saving === course.id}
                  />
                )}
              </View>
            </Card>
          ))
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: PALETTE.page },
  content: { padding: 16, paddingBottom: 90 },
  sectionTitle: { fontSize: 16, fontWeight: '900', marginBottom: 12, color: PALETTE.ink },
  summaryRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 8 },
  courseFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 14,
    gap: 10,
  },
  name: { fontSize: 15, fontWeight: '900', color: PALETTE.ink },
  sub: { fontSize: 12, color: PALETTE.slate, marginTop: 4 },
  meta: { fontSize: 12, color: PALETTE.slate, marginTop: 8, lineHeight: 18 },
  empty: { fontSize: 13, color: PALETTE.slate, textAlign: 'center', marginTop: 40, lineHeight: 20 },
  ratingLabel: {
    marginTop: 14,
    marginBottom: 8,
    fontSize: 12,
    fontWeight: '800',
    color: PALETTE.slate,
    textTransform: 'uppercase',
  },
});
