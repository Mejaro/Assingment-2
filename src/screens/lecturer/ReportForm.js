import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '../../context/AuthContext';
import { getCoursesByLecturer, getEnrollmentsByCourse, submitReport } from '../../firebase/firestore';
import { Badge, Btn, Card, HeroBanner, Input, ProgressBar, ScreenHeader } from '../../components/UI';
import { COLORS, PALETTE } from '../../utils/theme';

export default function ReportForm() {
  const { user, profile } = useAuth();
  const col = COLORS.lecturer;
  const today = new Date().toISOString().slice(0, 10);

  const [courses, setCourses] = useState([]);
  const [courseId, setCourseId] = useState('');
  const [week, setWeek] = useState('');
  const [date, setDate] = useState(today);
  const [venue, setVenue] = useState('');
  const [time, setTime] = useState('');
  const [topic, setTopic] = useState('');
  const [outcomes, setOutcomes] = useState('');
  const [recommendations, setRecommendations] = useState('');
  const [actualStudents, setActualStudents] = useState('');
  const [registeredCount, setRegisteredCount] = useState('0');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const assigned = await getCoursesByLecturer(user.uid);
        setCourses(assigned);
        if (assigned[0]) {
          setCourseId(assigned[0].id);
          setVenue(assigned[0].venue || '');
          setTime(assigned[0].scheduledTime || '');
        }
      } catch (error) {
        console.error(error);
      } finally {
        setLoading(false);
      }
    })();
  }, [user]);

  const selectedCourse = useMemo(() => courses.find((course) => course.id === courseId), [courseId, courses]);

  useEffect(() => {
    if (!selectedCourse) {
      setRegisteredCount('0');
      return;
    }

    setVenue(selectedCourse.venue || '');
    setTime(selectedCourse.scheduledTime || '');

    getEnrollmentsByCourse(selectedCourse.id)
      .then((rows) => setRegisteredCount(String(rows.length || selectedCourse.registeredCount || 0)))
      .catch(() => setRegisteredCount(String(selectedCourse.registeredCount || 0)));
  }, [selectedCourse]);

  const completion = [
    week,
    date,
    venue,
    time,
    topic,
    outcomes,
    recommendations,
    actualStudents,
  ].filter((item) => String(item).trim()).length;
  const completionPct = Math.round((completion / 8) * 100);

  const handleSubmit = async () => {
    if (!selectedCourse) {
      Alert.alert('No assignment yet', 'You need an assigned module before submitting a report.');
      return;
    }

    if (!week || !date || !time || !topic || !outcomes || !actualStudents) {
      Alert.alert('Incomplete report', 'Fill in the week, date, time, topic, learning outcomes, and actual attendance.');
      return;
    }

    setSubmitting(true);
    try {
      await submitReport({
        faculty: selectedCourse.faculty,
        className: selectedCourse.className || '',
        week,
        date,
        courseName: selectedCourse.name,
        courseCode: selectedCourse.code,
        courseId: selectedCourse.id,
        program: selectedCourse.program,
        lecturerId: user.uid,
        lecturerName: profile?.name || '',
        actualStudents: Number(actualStudents),
        registeredStudents: Number(registeredCount) || 0,
        venue,
        scheduledTime: time,
        topic,
        learningOutcomes: outcomes,
        recommendations,
      });

      setSaved(true);
      setWeek('');
      setTopic('');
      setOutcomes('');
      setRecommendations('');
      setActualStudents('');
      setTimeout(() => setSaved(false), 3000);
    } catch (error) {
      Alert.alert('Report submission failed', error.message);
    } finally {
      setSubmitting(false);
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
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <HeroBanner
            role="lecturer"
            badge="Report form"
            title="Structured lecture report"
            subtitle="This report now follows the faculty, class, week, topic, attendance, and recommendation structure you requested."
            rightText={`${completionPct}%`}
          />

          <ScreenHeader
            eyebrow="Reporting"
            title="Lecture report builder"
            subtitle="Use one assigned module at a time and complete the full report before submission."
          />

          {saved ? (
            <View style={styles.successBanner}>
              <Text style={styles.successText}>Lecture report submitted successfully.</Text>
            </View>
          ) : null}

          {courses.length === 0 ? (
            <Card brutal>
              <Text style={styles.emptyText}>
                You do not have an assigned module yet. Wait for a Program Leader or Principal Lecturer to assign one before reporting.
              </Text>
            </Card>
          ) : (
            <>
              <Card brutal>
                <Text style={styles.sectionTitle}>Completion</Text>
                <ProgressBar value={completionPct} color={col.primary} label="Report completion" />
                <View style={styles.metaRow}>
                  <Badge label={selectedCourse?.code || 'No course'} color={col.dark} bg={col.light} />
                  <Badge label={`${registeredCount} registered`} color={PALETTE.warning} bg={PALETTE.warningBg} />
                </View>
              </Card>

              <Card>
                <Text style={styles.sectionTitle}>Assigned module</Text>
                <View style={styles.coursePickerRow}>
                  {courses.map((course) => (
                    <Pressable
                      key={course.id}
                      onPress={() => setCourseId(course.id)}
                      style={[styles.courseChip, courseId === course.id && { backgroundColor: col.light }]}
                    >
                      <Text style={[styles.courseChipText, courseId === course.id && { color: col.dark }]}>
                        {course.code}
                      </Text>
                    </Pressable>
                  ))}
                </View>

                <Input label="Faculty Name" value={selectedCourse?.faculty || ''} onChangeText={() => {}} editable={false} />
                <Input label="Class Name" value={selectedCourse?.className || ''} onChangeText={() => {}} editable={false} />
                <Input label="Course Name" value={selectedCourse?.name || ''} onChangeText={() => {}} editable={false} />
                <Input label="Course Code" value={selectedCourse?.code || ''} onChangeText={() => {}} editable={false} />
                <Input label="Lecturer's Name" value={profile?.name || ''} onChangeText={() => {}} editable={false} />

                <View style={styles.row}>
                  <View style={styles.rowCol}>
                    <Input label="Week of Reporting" value={week} onChangeText={setWeek} placeholder="e.g. Week 5" />
                  </View>
                  <View style={styles.rowCol}>
                    <Input label="Date of Lecture" value={date} onChangeText={setDate} placeholder="YYYY-MM-DD" />
                  </View>
                </View>

                <View style={styles.row}>
                  <View style={styles.rowCol}>
                    <Input
                      label="Actual Number of Students Present"
                      value={actualStudents}
                      onChangeText={setActualStudents}
                      placeholder="e.g. 42"
                      keyboardType="number-pad"
                    />
                  </View>
                  <View style={styles.rowCol}>
                    <Input
                      label="Total Number of Registered Students"
                      value={registeredCount}
                      onChangeText={() => {}}
                      editable={false}
                    />
                  </View>
                </View>

                <Input label="Venue of the Class" value={venue} onChangeText={setVenue} placeholder="Class venue" />
                <Input label="Scheduled Lecture Time" value={time} onChangeText={setTime} placeholder="e.g. 08:00 - 10:00" />
              </Card>

              <Card>
                <Text style={styles.sectionTitle}>Lecture content</Text>
                <Input label="Topic Taught" value={topic} onChangeText={setTopic} placeholder="Topic taught" />
                <Input
                  label="Learning Outcomes of the Topic"
                  value={outcomes}
                  onChangeText={setOutcomes}
                  multiline
                  placeholder="Summarise what students should understand after the lecture"
                />
                <Input
                  label="Lecturer's Recommendations"
                  value={recommendations}
                  onChangeText={setRecommendations}
                  multiline
                  placeholder="What should be improved, supported, or followed up next?"
                />
              </Card>

              <Btn label="Submit report" onPress={handleSubmit} color={col.primary} loading={submitting} />
            </>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: PALETTE.page },
  content: { padding: 16, paddingBottom: 90 },
  sectionTitle: { fontSize: 16, fontWeight: '900', marginBottom: 12, color: PALETTE.ink },
  row: { flexDirection: 'row', gap: 8 },
  rowCol: { flex: 1 },
  metaRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 8 },
  coursePickerRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 14 },
  courseChip: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderWidth: 2,
    borderColor: PALETTE.line,
    backgroundColor: '#FFFFFF',
  },
  courseChipText: { fontSize: 13, fontWeight: '900', color: PALETTE.slate },
  successBanner: {
    backgroundColor: PALETTE.successBg,
    borderWidth: 2,
    borderColor: PALETTE.line,
    padding: 14,
    marginBottom: 14,
  },
  successText: { color: PALETTE.success, fontWeight: '900', fontSize: 14 },
  emptyText: { fontSize: 14, color: PALETTE.slate, textAlign: 'center', lineHeight: 22 },
});
