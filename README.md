# LUCT Reporting App — React Native (Expo)

## Department: Faculty of Information Communication Technology
## Course: BSc Degree in Software Engineering with Multimedia
## Semester: 2 | Assignment 2

---

## Tech Stack
- **Frontend:** React Native (Expo)
- **Backend:** Node.js (Firebase Functions)
- **Database:** Firebase Firestore
- **Auth:** Firebase Authentication
- **Notifications:** Firebase Cloud Messaging

---

## Project Structure

```
luct-app/
├── App.js                          # Root entry point
├── app.json                        # Expo config
├── package.json
├── babel.config.js
└── src/
    ├── firebase/
    │   ├── config.js               # Firebase init (add your keys here)
    │   └── firestore.js            # All Firestore helpers
    ├── context/
    │   └── AuthContext.js          # Auth state + register/login/logout
    ├── navigation/
    │   └── AppNavigator.js         # Role-based tab navigation
    ├── components/
    │   └── UI.js                   # Shared components (Card, Input, Btn, etc.)
    ├── utils/
    │   └── theme.js                # Colors, spacing, fonts
    └── screens/
        ├── LoginScreen.js          # Login + Register (role picker)
        ├── student/
        │   ├── StudentDashboard.js
        │   └── StudentCourses.js   # Also exports Attendance & Rating
        ├── lecturer/
        │   ├── LecturerDashboard.js
        │   ├── ReportForm.js       # Full lecture reporting form
        │   └── AttendanceMarker.js # Also exports LecturerMonitoring
        ├── prl/
        │   └── PRLDashboard.js     # Also exports Reports, Courses, Rating
        └── pl/
            └── PLDashboard.js      # Also exports Courses, Reports, Lecturers
```

---

## Getting Started

### 1. Install dependencies
```bash
npm install
```

### 2. Configure Firebase
Open `src/firebase/config.js` and replace the placeholder values with your
Firebase project credentials:

```js
const firebaseConfig = {
  apiKey:            "YOUR_API_KEY",
  authDomain:        "YOUR_PROJECT_ID.firebaseapp.com",
  projectId:         "YOUR_PROJECT_ID",
  storageBucket:     "YOUR_PROJECT_ID.appspot.com",
  messagingSenderId: "YOUR_SENDER_ID",
  appId:             "YOUR_APP_ID",
};
```

Get these from: **Firebase Console → Project Settings → Your Apps → SDK setup & configuration**

### 3. Set up Firestore Collections
Create the following collections in Firestore:

| Collection    | Fields |
|---------------|--------|
| `users`       | name, email, role, faculty, createdAt |
| `courses`     | code, name, lecturerId, registeredCount |
| `enrollments` | studentId, courseId, enrolledAt |
| `reports`     | courseId, courseCode, courseName, week, date, lecturerId, lecturerName, faculty, venue, scheduledTime, topic, learningOutcomes, recommendations, actualStudents, registeredStudents, feedback, submittedAt |
| `attendance`  | studentId, courseId, date, present, markedBy, markedAt |
| `ratings`     | studentId, lecturerId, courseId, stars, ratedAt |

### 4. Run the app
```bash
# Start Expo dev server
npm start

# Run on Android
npm run android

# Run on iOS
npm run ios
```

---

## User Roles & Screens

### Student
| Screen | Description |
|--------|-------------|
| Dashboard | Enrolled courses, notifications |
| Courses | View enrolled modules |
| Attendance | Personal attendance record |
| Rating | Rate lecturers (1–5 stars) |

### Lecturer
| Screen | Description |
|--------|-------------|
| Dashboard | My classes overview |
| Submit Report | Full lecture reporting form (all required fields) |
| Student Attendance | Mark students present/absent per class |
| Monitoring | Attendance %, personal rating |

### Principal Lecturer (PRL)
| Screen | Description |
|--------|-------------|
| Dashboard | Stream overview |
| Reports | View all reports, add feedback |
| Courses | View all courses under stream |
| Rating | View lecturer ratings |

### Program Leader (PL)
| Screen | Description |
|--------|-------------|
| Dashboard | Programme overview |
| Courses | Add courses, assign lecturers |
| Reports | View PRL-reviewed reports |
| Lecturers | Manage lecturer assignments |

---

## Report Form Fields (Lecturer)
The `ReportForm.js` screen captures all required fields:
- Faculty Name (auto from profile)
- Class Name / Course (dropdown)
- Week of Reporting
- Date of Lecture
- Course Name & Code (auto)
- Lecturer's Name (auto from profile)
- Actual Number of Students Present
- Total Registered Students (**auto-filled from Firestore enrollments**)
- Venue of the Class
- Scheduled Lecture Time
- Topic Taught
- Learning Outcomes of the Topic
- Lecturer's Recommendations

---

## Enrollment → Auto-fill Flow
1. Student registers → selects course → `enrollments` document created in Firestore
2. `registeredCount` on the course document is incremented automatically
3. When Lecturer opens the Report Form and selects a course, the registered count is fetched and auto-filled — lecturer never types it manually

---

## Firestore Security Rules (recommended)
```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /users/{uid} {
      allow read, write: if request.auth.uid == uid;
    }
    match /courses/{id} {
      allow read: if request.auth != null;
      allow write: if get(/databases/$(database)/documents/users/$(request.auth.uid)).data.role in ['pl','prl'];
    }
    match /reports/{id} {
      allow read: if request.auth != null;
      allow create: if get(/databases/$(database)/documents/users/$(request.auth.uid)).data.role == 'lecturer';
      allow update: if get(/databases/$(database)/documents/users/$(request.auth.uid)).data.role in ['prl','pl'];
    }
    match /enrollments/{id} {
      allow read, create: if request.auth != null;
    }
    match /attendance/{id} {
      allow read: if request.auth != null;
      allow create: if get(/databases/$(database)/documents/users/$(request.auth.uid)).data.role == 'lecturer';
    }
    match /ratings/{id} {
      allow read: if request.auth != null;
      allow create: if get(/databases/$(database)/documents/users/$(request.auth.uid)).data.role == 'student';
    }
  }
}
```

---

## Notes
- All mock data in screens can be replaced with live Firestore calls using helpers in `src/firebase/firestore.js`
- Cloud Messaging line in `config.js` is commented out — uncomment on a physical device build
- The app uses Expo managed workflow for easy development and testing
