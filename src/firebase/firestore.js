import {
  addDoc,
  collection,
  doc,
  getDoc,
  getDocs,
  increment,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { db } from './config';
const mapDocs = (snap) => snap.docs.map((item) => ({ id: item.id, ...item.data() }));

const matchesManagedScope = (item, profile) => {
  if (!profile) return true;
  if (profile.role === 'pl') return true;
  if (profile.role === 'prl') {
    return (
      (!profile.managedFaculty || item.faculty === profile.managedFaculty) &&
      (!profile.managedCourse || item.program === profile.managedCourse)
    );
  }
  return true;
};

const fetchCollection = async (path) => {
  const snap = await getDocs(collection(db, path));
  return mapDocs(snap);
};

export const getUserProfile = async (uid) => {
  const snap = await getDoc(doc(db, 'users', uid));
  return snap.exists() ? { id: snap.id, ...snap.data() } : null;
};

export const getUsersByRole = async (role) => {
  const q = query(collection(db, 'users'), where('role', '==', role));
  const snap = await getDocs(q);
  return mapDocs(snap);
};

export const getAllCourses = async () => {
  const snap = await getDocs(collection(db, 'courses'));
  const items = mapDocs(snap);
  return items.sort((a, b) => `${a.faculty}${a.program}${a.code}`.localeCompare(`${b.faculty}${b.program}${b.code}`));
};

export const getCoursesByLecturer = async (lecturerId) => {
  const q = query(collection(db, 'courses'), where('lecturerId', '==', lecturerId));
  const snap = await getDocs(q);
  return mapDocs(snap);
};

export const getCoursesForStudent = async (profile) => {
  const all = await getAllCourses();
  return all.filter((course) => course.faculty === profile?.faculty && course.program === profile?.course);
};

export const getCoursesForProgramLeader = async (profile) => {
  const all = await getAllCourses();
  return all.filter((course) => matchesManagedScope(course, profile));
};

export const addCourse = async (data) => {
  const payload = {
    code: data.code,
    name: data.name,
    faculty: data.faculty,
    program: data.program,
    className: data.className || '',
    venue: data.venue || '',
    scheduledTime: data.scheduledTime || '',
    lecturerId: data.lecturerId || '',
    lecturerName: data.lecturerName || '',
    addedBy: data.addedBy || '',
    registeredCount: data.registeredCount || 0,
    createdAt: serverTimestamp(),
  };

  if (data.id) {
    await setDoc(doc(db, 'courses', data.id), payload, { merge: true });
    return data.id;
  }

  const ref = await addDoc(collection(db, 'courses'), payload);
  return ref.id;
};

export const assignLecturerToCourse = async (courseId, lecturer) => {
  await updateDoc(doc(db, 'courses', courseId), {
    lecturerId: lecturer.id,
    lecturerName: lecturer.name,
    updatedAt: serverTimestamp(),
  });
};

export const enrollStudent = async (studentId, courseId) => {
  const existing = query(
    collection(db, 'enrollments'),
    where('studentId', '==', studentId),
    where('courseId', '==', courseId)
  );
  const snap = await getDocs(existing);
  if (!snap.empty) {
    return snap.docs[0].id;
  }

  const ref = await addDoc(collection(db, 'enrollments'), {
    studentId,
    courseId,
    enrolledAt: serverTimestamp(),
  });

  try {
    await updateDoc(doc(db, 'courses', courseId), {
      registeredCount: increment(1),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    console.error('Unable to update registered count:', error);
  }

  return ref.id;
};

export const ensureStudentEnrollments = async (studentId, courses = []) => {
  const current = await getEnrollmentsByStudent(studentId);
  const currentIds = new Set(current.map((item) => item.courseId));

  const pending = courses.filter((course) => !currentIds.has(course.id));
  await Promise.all(pending.map((course) => enrollStudent(studentId, course.id)));
};

export const getEnrollmentsByStudent = async (studentId) => {
  const q = query(collection(db, 'enrollments'), where('studentId', '==', studentId));
  const snap = await getDocs(q);
  return mapDocs(snap);
};

export const getEnrollmentsByCourse = async (courseId) => {
  const q = query(collection(db, 'enrollments'), where('courseId', '==', courseId));
  const snap = await getDocs(q);
  return mapDocs(snap);
};

export const submitReport = async (data) => {
  const ref = await addDoc(collection(db, 'reports'), {
    ...data,
    feedback: data.feedback || '',
    feedbackBy: data.feedbackBy || '',
    submittedAt: serverTimestamp(),
  });
  return ref.id;
};

export const getReportsByLecturer = async (lecturerId) => {
  const q = query(collection(db, 'reports'), where('lecturerId', '==', lecturerId), orderBy('submittedAt', 'desc'));
  const snap = await getDocs(q);
  return mapDocs(snap);
};

export const getAllReports = async () => {
  const q = query(collection(db, 'reports'), orderBy('submittedAt', 'desc'));
  const snap = await getDocs(q);
  return mapDocs(snap);
};

export const getReportsForProgramLeader = async (profile) => {
  const all = await getAllReports();
  return all.filter((report) => matchesManagedScope(report, profile));
};

export const addFeedbackToReport = async (reportId, feedback, feedbackBy = '') => {
  await updateDoc(doc(db, 'reports', reportId), {
    feedback,
    feedbackBy,
    feedbackAt: serverTimestamp(),
  });
};

export const markAttendance = async (records) => {
  await Promise.all(
    records.map((record) =>
      addDoc(collection(db, 'attendance'), {
        ...record,
        markedAt: serverTimestamp(),
      })
    )
  );
};

export const markStudentAttendance = async ({
  studentId,
  course,
  markedBy,
  actorRole = 'student',
}) => {
  return addDoc(collection(db, 'attendance'), {
    studentId,
    courseId: course.id,
    courseCode: course.code,
    courseName: course.name,
    faculty: course.faculty,
    program: course.program,
    className: course.className || '',
    date: new Date().toISOString().slice(0, 10),
    present: true,
    markedBy,
    actorRole,
    markedAt: serverTimestamp(),
  });
};

export const getAttendanceByStudent = async (studentId) => {
  const q = query(collection(db, 'attendance'), where('studentId', '==', studentId));
  const snap = await getDocs(q);
  return mapDocs(snap);
};

export const getAttendanceByCourse = async (courseId) => {
  const q = query(collection(db, 'attendance'), where('courseId', '==', courseId));
  const snap = await getDocs(q);
  return mapDocs(snap);
};

export const submitRating = async (payload) => {
  const source = query(
    collection(db, 'ratings'),
    where('studentId', '==', payload.studentId),
    where('courseId', '==', payload.courseId),
    where('targetType', '==', payload.targetType)
  );
  const existing = await getDocs(source);

  if (!existing.empty) {
    await updateDoc(existing.docs[0].ref, {
      ...payload,
      updatedAt: serverTimestamp(),
    });
    return existing.docs[0].id;
  }

  const ref = await addDoc(collection(db, 'ratings'), {
    ...payload,
    ratedAt: serverTimestamp(),
  });
  return ref.id;
};

export const getRatingsByLecturer = async (lecturerId) => {
  const q = query(collection(db, 'ratings'), where('lecturerId', '==', lecturerId));
  const snap = await getDocs(q);
  return mapDocs(snap);
};

export const getAllRatings = async () => fetchCollection('ratings');

export const getRatingsForProgramLeader = async (profile) => {
  const ratings = await getAllRatings();
  return ratings.filter((rating) => matchesManagedScope(rating, profile));
};

export const getRatingSummaryByCourse = (ratings = []) =>
  ratings.reduce((acc, item) => {
    if (!acc[item.courseId]) {
      acc[item.courseId] = {
        courseId: item.courseId,
        courseName: item.courseName,
        lecturerName: item.lecturerName,
        total: 0,
        count: 0,
      };
    }

    acc[item.courseId].total += Number(item.stars || 0);
    acc[item.courseId].count += 1;
    return acc;
  }, {});

export const getClassSummary = async (profile) => {
  const courses = profile?.role === 'lecturer'
    ? await getCoursesByLecturer(profile.id || '')
    : profile?.role === 'prl'
      ? await getCoursesForProgramLeader(profile)
      : await getAllCourses();

  return courses.reduce((acc, course) => {
    const key = `${course.faculty}|${course.program}|${course.className || 'General'}`;
    if (!acc[key]) {
      acc[key] = {
        id: key,
        faculty: course.faculty,
        program: course.program,
        className: course.className || 'General',
        modules: [],
      };
    }
    acc[key].modules.push(course);
    return acc;
  }, {});
};
