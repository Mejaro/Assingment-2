import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Alert, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '../../context/AuthContext';
import {
  addCourse,
  assignLecturerToCourse,
  getAllCourses,
  getAllRatings,
  getAllReports,
  getClassSummary,
  getRatingSummaryByCourse,
  getUsersByRole,
} from '../../firebase/firestore';
import { Btn, Card, HeroBanner, Input, OptionChips, ProgressBar, ScreenHeader, StarRating, StatCard, Badge } from '../../components/UI';
import { CLASS_OPTIONS, getFacultyOptions, getProgramsByFaculty } from '../../data/catalog';
import { COLORS, PALETTE } from '../../utils/theme';

export default function PLDashboard() {
  const { profile, logout } = useAuth();
  const col = COLORS.pl;
  const [courses, setCourses] = useState([]);
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loggingOut, setLoggingOut] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const [allCourses, allReports] = await Promise.all([getAllCourses(), getAllReports()]);
        setCourses(allCourses);
        setReports(allReports);
      } catch (error) {
        console.error(error);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const reviewed = reports.filter((report) => report.feedback).length;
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
          role="pl"
          badge="Principal Lecturer"
          title="Institution overview"
          subtitle="You manage all faculties, so your dashboard spans courses, reports, monitoring, classes, lecturers, and ratings across the whole institution."
          rightText={`${courses.length}`}
        />
        <View style={styles.actionRow}>
          <Btn label="Logout" onPress={handleLogout} color={col.primary} small outline loading={loggingOut} />
        </View>
        <ScreenHeader eyebrow="Overview" title="Principal Lecturer dashboard" subtitle="Global academic quality control across every faculty and stream." />
        {loading ? (
          <ActivityIndicator color={col.primary} style={{ marginTop: 40 }} />
        ) : (
          <>
            <View style={styles.statRow}>
              <StatCard label="Courses" value={courses.length} icon="CR" role="pl" helper="All faculties" />
              <View style={{ width: 10 }} />
              <StatCard label="Reports" value={reports.length} icon="RP" role="pl" helper="Institution-wide submissions" />
            </View>
            <Card brutal>
              <Text style={styles.sectionTitle}>Review status</Text>
              <Text style={styles.bodyText}>
                {reviewed} reports already have Program Leader feedback, while {reports.length - reviewed} still need stream-level review.
              </Text>
            </Card>
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

export function PLCourses() {
  const { user } = useAuth();
  const col = COLORS.pl;
  const [courses, setCourses] = useState([]);
  const [lecturers, setLecturers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [saving, setSaving] = useState(false);
  const facultyOptions = useMemo(() => getFacultyOptions(), []);
  const [faculty, setFaculty] = useState(facultyOptions[0]?.value || '');
  const [program, setProgram] = useState(getProgramsByFaculty(facultyOptions[0]?.value)[0] || '');
  const [className, setClassName] = useState(CLASS_OPTIONS[0]);
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [venue, setVenue] = useState('');
  const [time, setTime] = useState('');
  const [selectedLecturerId, setSelectedLecturerId] = useState('');

  const load = useCallback(async () => {
    try {
      const [allCourses, lecturerUsers] = await Promise.all([getAllCourses(), getUsersByRole('lecturer')]);
      setCourses(allCourses);
      setLecturers(lecturerUsers);
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const switchFaculty = (value) => {
    const programs = getProgramsByFaculty(value);
    setFaculty(value);
    setProgram(programs[0] || '');
  };

  const selectedLecturer = lecturers.find((lecturer) => lecturer.id === selectedLecturerId);

  const handleSave = async () => {
    if (!code.trim() || !name.trim() || !faculty || !program) {
      Alert.alert('Missing course details', 'Enter the module code, name, faculty, and course.');
      return;
    }

    setSaving(true);
    try {
      await addCourse({
        code: code.trim().toUpperCase(),
        name: name.trim(),
        faculty,
        program,
        className,
        venue: venue.trim(),
        scheduledTime: time.trim(),
        lecturerId: selectedLecturer?.id || '',
        lecturerName: selectedLecturer?.name || '',
        addedBy: user.uid,
      });
      setCode('');
      setName('');
      setVenue('');
      setTime('');
      setSelectedLecturerId('');
      await load();
      Alert.alert('Course saved', 'The module was added and can now appear in the right streams.');
    } catch (error) {
      Alert.alert('Unable to save course', error.message);
    } finally {
      setSaving(false);
    }
  };

  const assignCourse = async (courseId, lecturerId) => {
    const lecturer = lecturers.find((item) => item.id === lecturerId);
    if (!lecturer) {
      Alert.alert('Missing lecturer', 'Choose a lecturer first.');
      return;
    }

    try {
      await assignLecturerToCourse(courseId, lecturer);
      await load();
    } catch (error) {
      Alert.alert('Assignment failed', error.message);
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} />}
      >
        <ScreenHeader eyebrow="Courses" title="Add and assign modules" subtitle="Principal Lecturer can add courses and assign lecturer modules across every faculty." />

        <Card brutal>
          <Text style={styles.sectionTitle}>New course</Text>
          <Input label="Module Code" value={code} onChangeText={setCode} placeholder="e.g. CSC401" />
          <Input label="Module Name" value={name} onChangeText={setName} placeholder="Full module title" />
          <Text style={styles.fieldLabel}>Faculty</Text>
          <OptionChips options={facultyOptions} value={faculty} onChange={switchFaculty} />
          <Text style={styles.fieldLabel}>Course</Text>
          <OptionChips options={getProgramsByFaculty(faculty)} value={program} onChange={setProgram} />
          <Text style={styles.fieldLabel}>Class</Text>
          <OptionChips options={CLASS_OPTIONS} value={className} onChange={setClassName} />
          <Input label="Venue" value={venue} onChangeText={setVenue} placeholder="e.g. Lab 4" />
          <Input label="Scheduled Time" value={time} onChangeText={setTime} placeholder="e.g. 10:00 - 12:00" />
          <Text style={styles.fieldLabel}>Assign lecturer now</Text>
          <OptionChips
            options={[{ value: '', label: 'Unassigned' }, ...lecturers.map((lecturer) => ({ value: lecturer.id, label: lecturer.name }))]}
            value={selectedLecturerId}
            onChange={setSelectedLecturerId}
          />
          <Btn label="Save course" onPress={handleSave} color={col.primary} loading={saving} />
        </Card>

        {loading ? (
          <ActivityIndicator color={col.primary} style={{ marginTop: 20 }} />
        ) : courses.length === 0 ? (
          <Text style={styles.empty}>No courses yet. Add the first module above.</Text>
        ) : (
          courses.map((course) => (
            <Card key={course.id}>
              <Text style={styles.title}>{course.name}</Text>
              <Text style={styles.sub}>
                {course.code} | {course.faculty} | {course.program}
              </Text>
              <Text style={styles.bodyText}>
                {course.className || 'Class TBA'} | {course.venue || 'Venue TBA'} | {course.scheduledTime || 'Time TBA'}
              </Text>
              <View style={styles.summaryRow}>
                <Badge label={course.lecturerName || 'Lecturer pending'} color={col.dark} bg={col.light} />
                <Badge label={`${course.registeredCount || 0} registered`} color={PALETTE.warning} bg={PALETTE.warningBg} />
              </View>
              <Text style={[styles.fieldLabel, { marginTop: 12 }]}>Assign lecturer</Text>
              <OptionChips
                options={lecturers.map((lecturer) => ({ value: lecturer.id, label: lecturer.name }))}
                value={course.lecturerId}
                onChange={(value) => assignCourse(course.id, value)}
              />
            </Card>
          ))
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

export function PLReports() {
  const col = COLORS.pl;
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      setReports(await getAllReports());
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} />}
      >
        <ScreenHeader eyebrow="Reports" title="Reports from Program Leaders" subtitle="Institution-wide lecturer reports, including Program Leader feedback where available." />
        {loading ? (
          <ActivityIndicator color={col.primary} style={{ marginTop: 40 }} />
        ) : reports.length === 0 ? (
          <Text style={styles.empty}>No reports submitted yet.</Text>
        ) : (
          reports.map((report) => (
            <Card key={report.id} brutal>
              <Text style={styles.title}>{report.courseName}</Text>
              <Text style={styles.sub}>
                {report.faculty} | {report.className} | {report.week}
              </Text>
              <Text style={styles.bodyText}>Topic: {report.topic || '-'}</Text>
              <Text style={styles.bodyText}>
                Attendance: {report.actualStudents} / {report.registeredStudents}
              </Text>
              <View style={styles.summaryRow}>
                <Badge
                  label={report.feedback ? 'Program Leader feedback attached' : 'Awaiting stream feedback'}
                  color={report.feedback ? PALETTE.success : PALETTE.warning}
                  bg={report.feedback ? PALETTE.successBg : PALETTE.warningBg}
                />
              </View>
            </Card>
          ))
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

export function PLMonitoring() {
  const col = COLORS.pl;
  const [courses, setCourses] = useState([]);
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const [allCourses, allReports] = await Promise.all([getAllCourses(), getAllReports()]);
        setCourses(allCourses);
        setReports(allReports);
      } catch (error) {
        console.error(error);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView contentContainerStyle={styles.content}>
        <ScreenHeader eyebrow="Monitoring" title="Institution monitoring" subtitle="Track coverage across faculties, classes, and reporting activity." />
        {loading ? (
          <ActivityIndicator color={col.primary} style={{ marginTop: 40 }} />
        ) : (
          courses.map((course) => {
            const reportCount = reports.filter((report) => report.courseId === course.id).length;
            const progress = reportCount > 0 ? Math.min(100, 35 + reportCount * 15) : 0;
            return (
              <Card key={course.id}>
                <Text style={styles.title}>{course.code} | {course.name}</Text>
                <Text style={styles.sub}>{course.faculty} | {course.program}</Text>
                <ProgressBar value={progress} color={col.primary} label="Monitoring health" />
              </Card>
            );
          })
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

export function PLClasses() {
  const [classes, setClasses] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const summary = await getClassSummary({ role: 'pl' });
        setClasses(Object.values(summary));
      } catch (error) {
        console.error(error);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView contentContainerStyle={styles.content}>
        <ScreenHeader eyebrow="Classes" title="All classes" subtitle="Classes and linked modules across all faculties." />
        {loading ? (
          <ActivityIndicator color={COLORS.pl.primary} style={{ marginTop: 40 }} />
        ) : classes.length === 0 ? (
          <Text style={styles.empty}>No classes available yet.</Text>
        ) : (
          classes.map((item) => (
            <Card key={item.id} brutal>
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

export function PLLecturers() {
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getAllCourses()
      .then((items) => setCourses(items))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const grouped = useMemo(
    () =>
      courses.reduce((acc, course) => {
        const key = course.lecturerId || '__unassigned__';
        if (!acc[key]) {
          acc[key] = {
            name: course.lecturerName || 'Unassigned',
            modules: [],
          };
        }
        acc[key].modules.push(course);
        return acc;
      }, {}),
    [courses]
  );

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView contentContainerStyle={styles.content}>
        <ScreenHeader eyebrow="Lectures" title="Lecturer assignments" subtitle="See which lecturer is attached to which modules across all faculties." />
        {loading ? (
          <ActivityIndicator color={COLORS.pl.primary} style={{ marginTop: 40 }} />
        ) : Object.keys(grouped).length === 0 ? (
          <Text style={styles.empty}>No lecturer assignments yet.</Text>
        ) : (
          Object.entries(grouped).map(([id, data]) => (
            <Card key={id}>
              <Text style={styles.title}>{data.name}</Text>
              <Text style={styles.bodyText}>{data.modules.map((module) => `${module.code} (${module.faculty})`).join(', ')}</Text>
            </Card>
          ))
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

export function PLRating() {
  const [ratings, setRatings] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getAllRatings()
      .then((items) => setRatings(items.filter((item) => item.targetType === 'module' || item.targetType === 'lecturer')))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const grouped = useMemo(() => Object.values(getRatingSummaryByCourse(ratings)), [ratings]);

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView contentContainerStyle={styles.content}>
        <ScreenHeader eyebrow="Rating" title="Institution ratings" subtitle="Ratings for modules and lecturers across all faculties." />
        {loading ? (
          <ActivityIndicator color={COLORS.pl.primary} style={{ marginTop: 40 }} />
        ) : grouped.length === 0 ? (
          <Text style={styles.empty}>No ratings available yet.</Text>
        ) : (
          grouped.map((item) => {
            const average = (item.total / item.count).toFixed(1);
            return (
              <Card key={item.courseId} brutal>
                <Text style={styles.title}>{item.courseName}</Text>
                <Text style={styles.sub}>{item.lecturerName || 'Lecturer pending'}</Text>
                <StarRating value={Math.round(Number(average))} />
                <Text style={styles.bodyText}>{average}/5 from {item.count} submitted ratings</Text>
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
  sectionTitle: { fontSize: 15, fontWeight: '900', marginBottom: 10, color: PALETTE.ink },
  title: { fontSize: 15, fontWeight: '900', color: PALETTE.ink },
  sub: { fontSize: 12, color: PALETTE.slate, marginTop: 2, lineHeight: 18 },
  bodyText: { fontSize: 13, color: PALETTE.slate, lineHeight: 20, marginTop: 6 },
  fieldLabel: {
    fontSize: 11,
    fontWeight: '900',
    color: PALETTE.slate,
    letterSpacing: 0.8,
    marginBottom: 8,
    textTransform: 'uppercase',
  },
  summaryRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10 },
  empty: { fontSize: 13, color: PALETTE.slate, textAlign: 'center', marginTop: 40, lineHeight: 20 },
});
