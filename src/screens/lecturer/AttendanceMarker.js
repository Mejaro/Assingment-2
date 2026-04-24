import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  getAttendanceByCourse,
  getCoursesByLecturer,
  getEnrollmentsByCourse,
  getRatingsByLecturer,
  getUserProfile,
  markAttendance,
  submitRating,
} from '../../firebase/firestore';
import { useAuth } from '../../context/AuthContext';
import { Badge, Btn, Card, HeroBanner, ProgressBar, ScreenHeader, StarRating } from '../../components/UI';
import { COLORS, PALETTE } from '../../utils/theme';

export default function AttendanceMarker() {
  const { user } = useAuth();
  const col = COLORS.lecturer;
  const [courses, setCourses] = useState([]);
  const [courseId, setCourseId] = useState('');
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadingStudents, setLoadingStudents] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const assigned = await getCoursesByLecturer(user.uid);
        setCourses(assigned);
        if (assigned[0]) {
          setCourseId(assigned[0].id);
        }
      } catch (error) {
        console.error(error);
      } finally {
        setLoading(false);
      }
    })();
  }, [user]);

  useEffect(() => {
    if (!courseId) {
      setStudents([]);
      return;
    }

    setLoadingStudents(true);
    (async () => {
      try {
        const enrollments = await getEnrollmentsByCourse(courseId);
        const profiles = await Promise.all(enrollments.map((item) => getUserProfile(item.studentId)));
        setStudents(
          profiles
            .filter(Boolean)
            .map((profile) => ({
              uid: profile.id,
              name: profile.name,
              present: false,
            }))
        );
      } catch (error) {
        console.error(error);
      } finally {
        setLoadingStudents(false);
      }
    })();
  }, [courseId]);

  const selectedCourse = useMemo(() => courses.find((item) => item.id === courseId), [courseId, courses]);
  const presentCount = students.filter((student) => student.present).length;

  const toggleStudent = (uid) => {
    setStudents((current) =>
      current.map((student) => (student.uid === uid ? { ...student, present: !student.present } : student))
    );
  };

  const saveAttendance = async () => {
    if (!selectedCourse) {
      Alert.alert('No module selected', 'Select an assigned module first.');
      return;
    }

    if (students.length === 0) {
      Alert.alert('No registered students', 'This class has no registered students yet.');
      return;
    }

    setSaving(true);
    try {
      const date = new Date().toISOString().slice(0, 10);
      await markAttendance(
        students.map((student) => ({
          studentId: student.uid,
          courseId,
          courseCode: selectedCourse.code,
          courseName: selectedCourse.name,
          faculty: selectedCourse.faculty,
          program: selectedCourse.program,
          className: selectedCourse.className || '',
          date,
          present: student.present,
          markedBy: user.uid,
          actorRole: 'lecturer',
        }))
      );
      setSaved(true);
      setTimeout(() => setSaved(false), 2500);
    } catch (error) {
      Alert.alert('Attendance save failed', error.message);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.safe} edges={['top']}>
        <ActivityIndicator color={col.primary} style={{ marginTop: 80 }} />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView contentContainerStyle={styles.content}>
        <HeroBanner
          role="lecturer"
          badge="Classes"
          title="Mark class attendance"
          subtitle="Attendance opens only after a module is assigned to your lecturer account."
          rightText={`${courses.length}`}
        />
        <ScreenHeader eyebrow="Attendance" title="Assigned classes" subtitle="Choose one module and capture the session register." />

        {saved ? (
          <View style={styles.successBanner}>
            <Text style={styles.successText}>Attendance saved successfully.</Text>
          </View>
        ) : null}

        <Card brutal>
          <Text style={styles.label}>Select assigned module</Text>
          {courses.length === 0 ? (
            <Text style={styles.empty}>No assigned modules yet. Wait for a Program Leader or Principal Lecturer.</Text>
          ) : (
            <View style={styles.courseRow}>
              {courses.map((course) => (
                <TouchableOpacity
                  key={course.id}
                  onPress={() => setCourseId(course.id)}
                  style={[styles.chip, courseId === course.id && { backgroundColor: col.light }]}
                >
                  <Text style={[styles.chipText, courseId === course.id && { color: col.dark }]}>{course.code}</Text>
                </TouchableOpacity>
              ))}
            </View>
          )}
        </Card>

        {selectedCourse ? (
          <Card>
            <Text style={styles.sectionTitle}>{selectedCourse.name}</Text>
            <Text style={styles.subtle}>
              {selectedCourse.faculty} | {selectedCourse.program}
            </Text>
            <Text style={styles.subtle}>
              {selectedCourse.className || 'Class TBA'} | {selectedCourse.scheduledTime || 'Time TBA'}
            </Text>
            <View style={styles.summaryRow}>
              <Badge label={`${presentCount}/${students.length} present`} color={col.dark} bg={col.light} />
              <Badge label={selectedCourse.venue || 'Venue TBA'} color={PALETTE.warning} bg={PALETTE.warningBg} />
            </View>
          </Card>
        ) : null}

        {loadingStudents ? (
          <ActivityIndicator color={col.primary} style={{ marginTop: 20 }} />
        ) : (
          <Card>
            <View style={styles.headerRow}>
              <Text style={styles.colLabel}>Student</Text>
              <Text style={styles.colLabel}>Present</Text>
            </View>
            {students.length === 0 ? (
              <Text style={styles.empty}>No registered students found for this class yet.</Text>
            ) : (
              students.map((student) => (
                <View key={student.uid} style={styles.studentRow}>
                  <Text style={styles.studentName}>{student.name}</Text>
                  <TouchableOpacity
                    onPress={() => toggleStudent(student.uid)}
                    style={[styles.checkBox, student.present && { backgroundColor: col.primary }]}
                  >
                    <Text style={[styles.checkText, student.present && { color: '#FFFFFF' }]}>
                      {student.present ? 'YES' : 'NO'}
                    </Text>
                  </TouchableOpacity>
                </View>
              ))
            )}
          </Card>
        )}

        <Btn label="Save attendance" onPress={saveAttendance} color={col.primary} loading={saving} />
      </ScrollView>
    </SafeAreaView>
  );
}

export function LecturerMonitoring() {
  const { user } = useAuth();
  const col = COLORS.lecturer;
  const [courses, setCourses] = useState([]);
  const [ratings, setRatings] = useState([]);
  const [courseRatings, setCourseRatings] = useState({});
  const [classRatings, setClassRatings] = useState({});
  const [saving, setSaving] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const [assignedCourses, studentRatings] = await Promise.all([
          getCoursesByLecturer(user.uid),
          getRatingsByLecturer(user.uid),
        ]);
        setCourses(assignedCourses);
        setRatings(studentRatings);
      } catch (error) {
        console.error(error);
      } finally {
        setLoading(false);
      }
    })();
  }, [user]);

  const submitLecturerRating = async (course) => {
    const courseScore = courseRatings[course.id];
    const classScore = classRatings[course.id];

    if (!courseScore || !classScore) {
      Alert.alert('Incomplete rating', 'Rate both the course flow and the class environment.');
      return;
    }

    setSaving(course.id);
    try {
      await submitRating({
        studentId: `lecturer-${user.uid}`,
        lecturerId: user.uid,
        lecturerName: course.lecturerName || '',
        courseId: course.id,
        courseName: course.name,
        faculty: course.faculty,
        program: course.program,
        className: course.className || '',
        stars: courseScore,
        targetType: 'lecturer-course-review',
      });
      await submitRating({
        studentId: `lecturer-class-${user.uid}`,
        lecturerId: user.uid,
        lecturerName: course.lecturerName || '',
        courseId: course.id,
        courseName: course.name,
        faculty: course.faculty,
        program: course.program,
        className: course.className || '',
        stars: classScore,
        targetType: 'lecturer-class-review',
      });
      Alert.alert('Saved', `Your course and class ratings for ${course.code} have been saved.`);
    } catch (error) {
      Alert.alert('Save failed', error.message);
    } finally {
      setSaving('');
    }
  };

  const lecturerRatings = ratings.filter((item) => item.targetType === 'lecturer');
  const average = lecturerRatings.length
    ? (lecturerRatings.reduce((sum, item) => sum + Number(item.stars || 0), 0) / lecturerRatings.length).toFixed(1)
    : null;

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView contentContainerStyle={styles.content}>
        <HeroBanner
          role="lecturer"
          badge="Rating"
          title="Rate course and class"
          subtitle="Lecturers can review the course flow and the classroom conditions for every assigned module."
          rightText={average || '0'}
        />
        <ScreenHeader eyebrow="Ratings" title="Teaching reflection" subtitle="Student ratings and lecturer reflections live together here." />

        {loading ? (
          <ActivityIndicator color={col.primary} style={{ marginTop: 40 }} />
        ) : (
          <>
            <Card brutal>
              <Text style={styles.sectionTitle}>Student view of your delivery</Text>
              {average ? (
                <>
                  <StarRating value={Math.round(Number(average))} />
                  <Text style={styles.subtle}>
                    Average lecture rating: {average}/5 from {lecturerRatings.length} student responses
                  </Text>
                </>
              ) : (
                <Text style={styles.empty}>No student lecture ratings yet.</Text>
              )}
            </Card>

            {courses.length === 0 ? (
              <Card>
                <Text style={styles.empty}>No assigned modules yet, so rating forms are not active.</Text>
              </Card>
            ) : (
              courses.map((course) => (
                <Card key={course.id}>
                  <Text style={styles.sectionTitle}>{course.name}</Text>
                  <Text style={styles.subtle}>
                    {course.code} | {course.className || 'Class TBA'}
                  </Text>

                  <Text style={styles.ratingLabel}>Rate the course flow</Text>
                  <StarRating
                    value={courseRatings[course.id] || 0}
                    onChange={(value) => setCourseRatings((current) => ({ ...current, [course.id]: value }))}
                  />

                  <Text style={styles.ratingLabel}>Rate the class environment</Text>
                  <StarRating
                    value={classRatings[course.id] || 0}
                    onChange={(value) => setClassRatings((current) => ({ ...current, [course.id]: value }))}
                  />

                  <View style={{ marginTop: 14 }}>
                    <Btn
                      label="Save lecturer reflection"
                      onPress={() => submitLecturerRating(course)}
                      color={col.primary}
                      small
                      loading={saving === course.id}
                    />
                  </View>
                </Card>
              ))
            )}
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: PALETTE.page },
  content: { padding: 16, paddingBottom: 90 },
  label: {
    fontSize: 11,
    fontWeight: '900',
    color: PALETTE.slate,
    letterSpacing: 0.8,
    marginBottom: 8,
    textTransform: 'uppercase',
  },
  courseRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderWidth: 2,
    borderColor: PALETTE.line,
    backgroundColor: '#FFFFFF',
  },
  chipText: { fontSize: 13, fontWeight: '900', color: PALETTE.slate },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
    paddingBottom: 6,
    borderBottomWidth: 1,
    borderBottomColor: '#D6E0E8',
  },
  colLabel: { fontSize: 11, fontWeight: '900', color: PALETTE.slate, textTransform: 'uppercase', letterSpacing: 0.6 },
  studentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#D6E0E8',
  },
  studentName: { fontSize: 14, fontWeight: '700', color: PALETTE.ink },
  checkBox: {
    minWidth: 56,
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderWidth: 2,
    borderColor: PALETTE.line,
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
  },
  checkText: { fontSize: 11, fontWeight: '900', color: PALETTE.ink },
  successBanner: { backgroundColor: PALETTE.successBg, borderWidth: 2, borderColor: PALETTE.line, padding: 12, marginBottom: 14 },
  successText: { color: PALETTE.success, fontWeight: '900', fontSize: 14 },
  sectionTitle: { fontSize: 15, fontWeight: '900', marginBottom: 10, color: PALETTE.ink },
  subtle: { fontSize: 12, color: PALETTE.slate, lineHeight: 18, marginTop: 2 },
  empty: { fontSize: 13, color: PALETTE.slate, textAlign: 'center', marginTop: 10, lineHeight: 20 },
  summaryRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10 },
  ratingLabel: {
    marginTop: 14,
    marginBottom: 8,
    fontSize: 12,
    fontWeight: '900',
    color: PALETTE.slate,
    textTransform: 'uppercase',
  },
});
