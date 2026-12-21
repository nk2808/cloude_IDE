import { useState } from "react";

import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
} from "firebase/auth";

import {
  doc,
  getDoc,
  setDoc,
  collection,
  addDoc,
  getDocs,
  updateDoc,
  serverTimestamp,
} from "firebase/firestore";

import Editor from "@monaco-editor/react";

import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from "recharts";

import { auth, db } from "./firebase";

import "./App.css";

function App() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [showSignup, setShowSignup] = useState(false);
  const [signupName, setSignupName] = useState("");
  const [signupEmail, setSignupEmail] = useState("");
  const [signupPassword, setSignupPassword] = useState("");
  const [signupRole, setSignupRole] = useState("student");

  const [message, setMessage] = useState("");

  const [userRole, setUserRole] = useState("");
  const [userName, setUserName] = useState("");
  const [loggedIn, setLoggedIn] = useState(false);

  const [showCreateAssignment, setShowCreateAssignment] = useState(false);
  const [title, setTitle] = useState("");
  const [question, setQuestion] = useState("");
  const [language, setLanguage] = useState("Python");
  const [deadline, setDeadline] = useState("");
  const [marks, setMarks] = useState("");

  const [assignments, setAssignments] = useState([]);
  const [loadingAssignments, setLoadingAssignments] = useState(false);
  const [showAssignments, setShowAssignments] = useState(false);

  const [selectedAssignment, setSelectedAssignment] = useState(null);
  const [showEditor, setShowEditor] = useState(false);
  const [code, setCode] = useState("");
  const [input, setInput] = useState("");
  const [output, setOutput] = useState("");
  const [runningCode, setRunningCode] = useState(false);
  const [submittingCode, setSubmittingCode] = useState(false);

  const [showMySubmissions, setShowMySubmissions] = useState(false);
  const [mySubmissions, setMySubmissions] = useState([]);
  const [loadingSubmissions, setLoadingSubmissions] = useState(false);

  const [showTeacherSubmissions, setShowTeacherSubmissions] =
    useState(false);
  const [teacherSubmissions, setTeacherSubmissions] = useState([]);
  const [loadingTeacherSubmissions, setLoadingTeacherSubmissions] =
    useState(false);
  const [selectedStudent, setSelectedStudent] = useState(null);

  const [showPerformance, setShowPerformance] = useState(false);
  const [performanceData, setPerformanceData] = useState([]);
  const [loadingPerformance, setLoadingPerformance] = useState(false);

  const getDefaultCode = (lang) => {
    if (lang === "Python") {
      return `# Write your Python code here

a, b = map(int, input().split())

print(a + b)
`;
    }

    if (lang === "C") {
      return `#include <stdio.h>

int main() {
    int a, b;

    scanf("%d %d", &a, &b);

    printf("%d", a + b);

    return 0;
}
`;
    }

    if (lang === "C++") {
      return `#include <iostream>
using namespace std;

int main() {
    int a, b;

    cin >> a >> b;

    cout << a + b;

    return 0;
}
`;
    }

    if (lang === "Java") {
      return `import java.util.Scanner;

public class Main {
    public static void main(String[] args) {

        Scanner sc = new Scanner(System.in);

        int a = sc.nextInt();
        int b = sc.nextInt();

        System.out.println(a + b);
    }
}
`;
    }

    return "";
  };

  const handleLogin = async (e) => {
    e.preventDefault();

    if (!email.trim() || !password) {
      setMessage("Please enter your email and password.");
      return;
    }

    setMessage("Logging in...");

    try {
      const userCredential = await signInWithEmailAndPassword(
        auth,
        email.trim(),
        password
      );

      const user = userCredential.user;

      const userDocRef = doc(db, "users", user.uid);
      const userDoc = await getDoc(userDocRef);

      if (!userDoc.exists()) {
        setMessage("User profile was not found in Firestore.");
        await signOut(auth);
        return;
      }

      const userData = userDoc.data();

      setUserName(userData.name || "");
      setUserRole(userData.role || "student");
      setLoggedIn(true);
      setMessage("");
    } catch (error) {
      console.error("Login error:", error);

      if (error.code === "auth/invalid-credential") {
        setMessage("Invalid email or password.");
      } else if (error.code === "auth/user-not-found") {
        setMessage("No account was found with this email.");
      } else if (error.code === "auth/wrong-password") {
        setMessage("Incorrect password.");
      } else if (error.code === "auth/invalid-email") {
        setMessage("Please enter a valid email address.");
      } else {
        setMessage(error.code + ": " + error.message);
      }
    }
  };

  const handleSignup = async (e) => {
    e.preventDefault();

    if (!signupName.trim()) {
      setMessage("Please enter your full name.");
      return;
    }

    if (!signupEmail.trim()) {
      setMessage("Please enter your email address.");
      return;
    }

    if (signupPassword.length < 6) {
      setMessage("Password must be at least 6 characters.");
      return;
    }

    setMessage("Creating account...");

    let createdUser = null;

    try {
      const userCredential = await createUserWithEmailAndPassword(
        auth,
        signupEmail.trim(),
        signupPassword
      );

      createdUser = userCredential.user;

      await setDoc(doc(db, "users", createdUser.uid), {
        name: signupName.trim(),
        email: signupEmail.trim(),
        role: signupRole,
        createdAt: serverTimestamp(),
      });

      setUserName(signupName.trim());
      setUserRole(signupRole);
      setLoggedIn(true);

      setShowSignup(false);

      setSignupName("");
      setSignupEmail("");
      setSignupPassword("");
      setSignupRole("student");

      setMessage("");
    } catch (error) {
      console.error("Signup error:", error);

      if (createdUser) {
        try {
          await signOut(auth);
        } catch (signOutError) {
          console.error("Sign out error:", signOutError);
        }
      }

      if (error.code === "auth/email-already-in-use") {
        setMessage("This email is already registered.");
      } else if (error.code === "auth/invalid-email") {
        setMessage("Please enter a valid email address.");
      } else if (error.code === "auth/weak-password") {
        setMessage("Password must be at least 6 characters.");
      } else {
        setMessage(error.code + ": " + error.message);
      }
    }
  };

  const handleLogout = async () => {
    try {
      await signOut(auth);
    } catch (error) {
      console.error("Logout error:", error);
    }

    setLoggedIn(false);
    setUserRole("");
    setUserName("");

    setEmail("");
    setPassword("");

    setShowSignup(false);
    setSignupName("");
    setSignupEmail("");
    setSignupPassword("");
    setSignupRole("student");

    setMessage("");

    setShowCreateAssignment(false);
    setShowAssignments(false);
    setShowEditor(false);
    setShowMySubmissions(false);
    setShowTeacherSubmissions(false);
    setShowPerformance(false);

    setAssignments([]);
    setMySubmissions([]);
    setTeacherSubmissions([]);
    setPerformanceData([]);

    setSelectedStudent(null);
    setSelectedAssignment(null);

    setCode("");
    setInput("");
    setOutput("");
  };

  const handleCreateAssignment = async (e) => {
    e.preventDefault();

    if (!auth.currentUser) {
      alert("Please login as a teacher first.");
      return;
    }

    if (userRole !== "teacher") {
      alert("Only teachers can create assignments.");
      return;
    }

    if (!title.trim() || !question.trim()) {
      alert("Please enter assignment title and question.");
      return;
    }

    try {
      await addDoc(collection(db, "assignments"), {
        title: title.trim(),
        question: question.trim(),
        language,
        deadline,
        marks: Number(marks || 0),
        createdBy: auth.currentUser.uid,
        createdAt: serverTimestamp(),
      });

      alert("Assignment created successfully!");

      setTitle("");
      setQuestion("");
      setLanguage("Python");
      setDeadline("");
      setMarks("");
      setShowCreateAssignment(false);
    } catch (error) {
      console.error(error);
      alert("Failed to create assignment: " + error.message);
    }
  };

  const loadAssignments = async () => {
    setLoadingAssignments(true);

    try {
      const snapshot = await getDocs(collection(db, "assignments"));

      const list = [];

      snapshot.forEach((item) => {
        list.push({
          id: item.id,
          ...item.data(),
        });
      });

      list.sort((a, b) => {
        const aTime = a.createdAt?.toMillis
          ? a.createdAt.toMillis()
          : 0;

        const bTime = b.createdAt?.toMillis
          ? b.createdAt.toMillis()
          : 0;

        return bTime - aTime;
      });

      setAssignments(list);
      setShowAssignments(true);

      setShowCreateAssignment(false);
      setShowMySubmissions(false);
      setShowTeacherSubmissions(false);
      setShowPerformance(false);
      setShowEditor(false);
    } catch (error) {
      console.error(error);
      alert("Failed to load assignments: " + error.message);
    } finally {
      setLoadingAssignments(false);
    }
  };

  const openAssignment = (assignment) => {
    setSelectedAssignment(assignment);
    setCode(getDefaultCode(assignment.language));
    setInput("");
    setOutput("");

    setShowAssignments(false);
    setShowEditor(true);
    setShowMySubmissions(false);
    setShowPerformance(false);
  };

  const handleRunCode = async () => {
    if (!selectedAssignment) {
      alert("Please select an assignment.");
      return;
    }

    if (!code.trim()) {
      alert("Please write some code first.");
      return;
    }

    setRunningCode(true);
    setOutput("Running code...");

    try {
      const response = await fetch("https://cloude-ide.onrender.com/", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          language: selectedAssignment.language,
          code,
          input,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        setOutput(data.error || "Execution failed.");
        return;
      }

      setOutput(data.output || "No output");
    } catch (error) {
      console.error(error);

      setOutput(
        "Could not connect to execution server.\n\n" +
          "Make sure server.js is running on port 5000."
      );
    } finally {
      setRunningCode(false);
    }
  };

  const handleSubmitAssignment = async () => {
    if (!auth.currentUser) {
      alert("Please login first.");
      return;
    }

    if (!selectedAssignment) {
      alert("No assignment selected.");
      return;
    }

    if (!code.trim()) {
      alert("Please write your code before submitting.");
      return;
    }

    setSubmittingCode(true);

    try {
      await addDoc(collection(db, "submissions"), {
        studentId: auth.currentUser.uid,
        studentName: userName,
        assignmentId: selectedAssignment.id,
        assignmentTitle: selectedAssignment.title,
        assignmentMarks: Number(selectedAssignment.marks || 0),
        code,
        input,
        output: output || "No output",
        submittedAt: serverTimestamp(),
        status: "Submitted",
      });

      alert("Assignment submitted successfully!");

      setShowEditor(false);
      setSelectedAssignment(null);
      setCode("");
      setInput("");
      setOutput("");
    } catch (error) {
      console.error(error);
      alert("Failed to submit assignment: " + error.message);
    } finally {
      setSubmittingCode(false);
    }
  };

  const loadMySubmissions = async () => {
    if (!auth.currentUser) {
      return;
    }

    setLoadingSubmissions(true);

    try {
      const snapshot = await getDocs(collection(db, "submissions"));

      const list = [];

      snapshot.forEach((item) => {
        const data = item.data();

        if (data.studentId === auth.currentUser.uid) {
          list.push({
            id: item.id,
            ...data,
          });
        }
      });

      list.sort((a, b) => {
        const aTime = a.submittedAt?.toMillis
          ? a.submittedAt.toMillis()
          : 0;

        const bTime = b.submittedAt?.toMillis
          ? b.submittedAt.toMillis()
          : 0;

        return bTime - aTime;
      });

      setMySubmissions(list);
      setShowMySubmissions(true);

      setShowAssignments(false);
      setShowEditor(false);
      setShowPerformance(false);
    } catch (error) {
      console.error(error);
      alert("Failed to load submissions: " + error.message);
    } finally {
      setLoadingSubmissions(false);
    }
  };

  const loadPerformance = async () => {
    if (!auth.currentUser) {
      return;
    }

    setLoadingPerformance(true);

    try {
      const [assignmentSnapshot, submissionSnapshot] =
        await Promise.all([
          getDocs(collection(db, "assignments")),
          getDocs(collection(db, "submissions")),
        ]);

      const assignmentMap = {};

      assignmentSnapshot.forEach((item) => {
        assignmentMap[item.id] = {
          id: item.id,
          ...item.data(),
        };
      });

      const attempted = [];

      submissionSnapshot.forEach((item) => {
        const data = item.data();

        if (data.studentId !== auth.currentUser.uid) {
          return;
        }

        const assignment = assignmentMap[data.assignmentId];

        if (!assignment) {
          return;
        }

        const totalMarks = Number(
          assignment.marks ?? data.assignmentMarks ?? 0
        );

        const evaluated =
          data.marks !== undefined &&
          data.marks !== null &&
          data.marks !== "";

        const obtainedMarks = evaluated
          ? Number(data.marks)
          : null;

        attempted.push({
          id: item.id,
          assignmentId: data.assignmentId,
          title:
            assignment.title ||
            data.assignmentTitle ||
            "Assignment",
          totalMarks,
          obtainedMarks,
          evaluated,
          percentage:
            evaluated && totalMarks > 0
              ? Number(
                  (
                    (obtainedMarks / totalMarks) *
                    100
                  ).toFixed(2)
                )
              : null,
          submittedAt: data.submittedAt || null,
        });
      });

      const latestMap = {};

      attempted.forEach((item) => {
        const existing = latestMap[item.assignmentId];

        if (!existing) {
          latestMap[item.assignmentId] = item;
          return;
        }

        const existingTime =
          existing.submittedAt?.toMillis
            ? existing.submittedAt.toMillis()
            : 0;

        const currentTime =
          item.submittedAt?.toMillis
            ? item.submittedAt.toMillis()
            : 0;

        if (currentTime >= existingTime) {
          latestMap[item.assignmentId] = item;
        }
      });

      const finalPerformance = Object.values(latestMap);

      finalPerformance.sort((a, b) =>
        a.title.localeCompare(b.title)
      );

      setPerformanceData(finalPerformance);
      setShowPerformance(true);

      setShowAssignments(false);
      setShowEditor(false);
      setShowMySubmissions(false);
    } catch (error) {
      console.error(error);
      alert("Failed to load performance: " + error.message);
    } finally {
      setLoadingPerformance(false);
    }
  };

  const loadTeacherSubmissions = async () => {
    setLoadingTeacherSubmissions(true);

    try {
      const snapshot = await getDocs(
        collection(db, "submissions")
      );

      const list = [];

      snapshot.forEach((item) => {
        const data = item.data();

        list.push({
          id: item.id,
          ...data,
        });
      });

      list.sort((a, b) =>
        (a.studentName || "Unknown Student")
          .toLowerCase()
          .localeCompare(
            (
              b.studentName ||
              "Unknown Student"
            ).toLowerCase()
          )
      );

      setTeacherSubmissions(list);
      setSelectedStudent(null);
      setShowTeacherSubmissions(true);

      setShowAssignments(false);
      setShowCreateAssignment(false);
      setShowEditor(false);
      setShowMySubmissions(false);
      setShowPerformance(false);
    } catch (error) {
      console.error(error);
      alert(
        "Failed to load submissions: " +
          error.message
      );
    } finally {
      setLoadingTeacherSubmissions(false);
    }
  };

  const studentList = [];
  const studentMap = {};

  teacherSubmissions.forEach((submission) => {
    const studentId =
      submission.studentId ||
      submission.studentName ||
      "unknown";

    if (!studentMap[studentId]) {
      studentMap[studentId] = {
        id: studentId,
        name:
          submission.studentName ||
          "Unknown Student",
        submissions: 0,
      };

      studentList.push(studentMap[studentId]);
    }

    studentMap[studentId].submissions += 1;
  });

  studentList.sort((a, b) =>
    a.name
      .toLowerCase()
      .localeCompare(b.name.toLowerCase())
  );

  const openStudentSubmissions = (student) => {
    setSelectedStudent(student);

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  };

  const reloadTeacherSubmissionsForStudent = async (
    studentToKeep
  ) => {
    setLoadingTeacherSubmissions(true);

    try {
      const snapshot = await getDocs(
        collection(db, "submissions")
      );

      const list = [];

      snapshot.forEach((item) => {
        list.push({
          id: item.id,
          ...item.data(),
        });
      });

      list.sort((a, b) =>
        (a.studentName || "Unknown Student")
          .toLowerCase()
          .localeCompare(
            (
              b.studentName ||
              "Unknown Student"
            ).toLowerCase()
          )
      );

      setTeacherSubmissions(list);

      if (studentToKeep) {
        const updatedStudent = list.find(
          (submission) =>
            (submission.studentId ||
              submission.studentName ||
              "unknown") ===
            studentToKeep.id
        );

        setSelectedStudent(
          updatedStudent
            ? {
                id: studentToKeep.id,
                name:
                  updatedStudent.studentName ||
                  studentToKeep.name,
                submissions: list.filter(
                  (submission) =>
                    (submission.studentId ||
                      submission.studentName ||
                      "unknown") ===
                    studentToKeep.id
                ).length,
              }
            : studentToKeep
        );
      }
    } catch (error) {
      console.error(error);
      alert(
        "Failed to refresh submissions: " +
          error.message
      );
    } finally {
      setLoadingTeacherSubmissions(false);
    }
  };

  const saveEvaluation = async (
    submissionId,
    marksValue,
    feedback
  ) => {
    try {
      if (
        marksValue === "" ||
        marksValue === null ||
        marksValue === undefined
      ) {
        alert("Please enter marks.");
        return;
      }

      await updateDoc(
        doc(db, "submissions", submissionId),
        {
          marks: Number(marksValue),
          feedback,
          evaluatedAt: serverTimestamp(),
        }
      );

      alert("Evaluation saved successfully!");

      await reloadTeacherSubmissionsForStudent(
        selectedStudent
      );
    } catch (error) {
      console.error(error);
      alert(
        "Failed to save evaluation: " +
          error.message
      );
    }
  };

  const attemptedCount = performanceData.length;

  const evaluatedAssignments =
    performanceData.filter(
      (item) => item.evaluated
    );

  const totalMarks = performanceData.reduce(
    (sum, item) =>
      sum + Number(item.totalMarks || 0),
    0
  );

  const obtainedMarks =
    evaluatedAssignments.reduce(
      (sum, item) =>
        sum + Number(item.obtainedMarks || 0),
      0
    );

  const averageMarks =
    evaluatedAssignments.length > 0
      ? obtainedMarks /
        evaluatedAssignments.length
      : 0;

  const overallPercentage =
    evaluatedAssignments.length > 0
      ? (() => {
          const evaluatedTotal =
            evaluatedAssignments.reduce(
              (sum, item) =>
                sum +
                Number(item.totalMarks || 0),
              0
            );

          return evaluatedTotal > 0
            ? (
                (obtainedMarks /
                  evaluatedTotal) *
                100
              ).toFixed(2)
            : "0.00";
        })()
      : "0.00";

  const graphData = performanceData.map(
    (item) => ({
      name:
        item.title.length > 16
          ? item.title.substring(0, 16) + "..."
          : item.title,
      marks: item.evaluated
        ? Number(item.obtainedMarks)
        : 0,
      total: Number(item.totalMarks || 0),
    })
  );

  const formatDate = (value) => {
    if (!value) {
      return "Not available";
    }

    try {
      if (value?.toDate) {
        return value.toDate().toLocaleString();
      }

      return new Date(value).toLocaleString();
    } catch {
      return "Not available";
    }
  };

  const getInitial = (name) => {
    return (
      name?.trim()?.charAt(0)?.toUpperCase() ||
      "U"
    );
  };

  if (!loggedIn) {
    return (
      <div className="login-page">
        <div className="login-background-shape shape-one" />
        <div className="login-background-shape shape-two" />

        <div className="login-container">
          <div className="login-brand">
            <div className="login-logo">
              {"</>"}
            </div>

            <h1>Cloud IDE</h1>

            <p>
              Learn, code, submit and track your
              performance.
            </p>
          </div>

          <div className="login-box">
            {!showSignup ? (
              <>
                <div className="login-header">
                  <span className="eyebrow">
                    WELCOME BACK
                  </span>

                  <h2>Sign in</h2>

                  <p>
                    Login to continue to your
                    dashboard.
                  </p>
                </div>

                <form onSubmit={handleLogin}>
                  <div className="form-group">
                    <label>Email address</label>

                    <input
                      type="email"
                      value={email}
                      onChange={(e) =>
                        setEmail(e.target.value)
                      }
                      placeholder="Enter your email"
                      autoComplete="email"
                    />
                  </div>

                  <div className="form-group">
                    <label>Password</label>

                    <input
                      type="password"
                      value={password}
                      onChange={(e) =>
                        setPassword(e.target.value)
                      }
                      placeholder="Enter your password"
                      autoComplete="current-password"
                    />
                  </div>

                  <button
                    type="submit"
                    className="login-button"
                  >
                    <span>→</span>
                    Login
                  </button>
                </form>

                {message && (
                  <div className="login-message">
                    {message}
                  </div>
                )}

                <div className="login-footer">
                  <span>
                    Don't have an account?
                  </span>

                  <button
                    type="button"
                    onClick={() => {
                      setShowSignup(true);
                      setMessage("");
                    }}
                    style={{
                      background: "transparent",
                      color: "#6366f1",
                      fontWeight: 800,
                      cursor: "pointer",
                    }}
                  >
                    Sign up
                  </button>
                </div>
              </>
            ) : (
              <>
                <div className="login-header">
                  <span className="eyebrow">
                    CREATE ACCOUNT
                  </span>

                  <h2>Sign up</h2>

                  <p>
                    Create your Cloud IDE account.
                  </p>
                </div>

                <form onSubmit={handleSignup}>
                  <div className="form-group">
                    <label>Full name</label>

                    <input
                      type="text"
                      value={signupName}
                      onChange={(e) =>
                        setSignupName(e.target.value)
                      }
                      placeholder="Enter your full name"
                      autoComplete="name"
                    />
                  </div>

                  <div className="form-group">
                    <label>Email address</label>

                    <input
                      type="email"
                      value={signupEmail}
                      onChange={(e) =>
                        setSignupEmail(e.target.value)
                      }
                      placeholder="Enter your email"
                      autoComplete="email"
                    />
                  </div>

                  <div className="form-group">
                    <label>Password</label>

                    <input
                      type="password"
                      value={signupPassword}
                      onChange={(e) =>
                        setSignupPassword(
                          e.target.value
                        )
                      }
                      placeholder="Minimum 6 characters"
                      autoComplete="new-password"
                    />
                  </div>

                  <div className="form-group">
                    <label>Account type</label>

                    <select
                      value={signupRole}
                      onChange={(e) =>
                        setSignupRole(e.target.value)
                      }
                    >
                      <option value="student">
                        Student
                      </option>

                      <option value="teacher">
                        Teacher
                      </option>
                    </select>
                  </div>

                  <p className="signup-role-hint">
                    Choose the account type you need
                    for Cloud IDE.
                  </p>

                  <button
                    type="submit"
                    className="login-button"
                  >
                    <span>+</span>
                    Create account
                  </button>
                </form>

                {message && (
                  <div className="login-message">
                    {message}
                  </div>
                )}

                <div className="login-footer">
                  <span>
                    Already have an account?
                  </span>

                  <button
                    type="button"
                    onClick={() => {
                      setShowSignup(false);
                      setMessage("");
                    }}
                    style={{
                      background: "transparent",
                      color: "#6366f1",
                      fontWeight: 800,
                      cursor: "pointer",
                    }}
                  >
                    Login
                  </button>
                </div>
              </>
            )}
          </div>

          <div className="login-footer">
            <span>Cloud IDE</span>
            <span>•</span>
            <span>Student & Teacher Platform</span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="brand">
          <div className="brand-icon">
            {"</>"}
          </div>

          <div>
            <strong>Cloud IDE</strong>
            <span>
              LEARN • CODE • PERFORM
            </span>
          </div>
        </div>

        <div className="topbar-user">
          <div className="avatar">
            {getInitial(userName)}
          </div>

          <div className="topbar-user-info">
            <strong>{userName}</strong>
            <span>
              {userRole === "teacher"
                ? "Teacher"
                : "Student"}
            </span>
          </div>

          <button
            className="logout-button"
            onClick={handleLogout}
          >
            Logout
          </button>
        </div>
      </header>

      <main className="page-container">
        {userRole === "teacher" ? (
          <>
            {showCreateAssignment ? (
              <>
                <div className="page-heading">
                  <div>
                    <span className="eyebrow">
                      TEACHER
                    </span>

                    <h1>
                      Create Assignment
                    </h1>

                    <p>
                      Create a coding problem for
                      your students.
                    </p>
                  </div>

                  <button
                    className="secondary-button"
                    onClick={() =>
                      setShowCreateAssignment(
                        false
                      )
                    }
                  >
                    ← Back
                  </button>
                </div>

                <form
                  className="form-card"
                  onSubmit={
                    handleCreateAssignment
                  }
                >
                  <div className="form-group">
                    <label>
                      Assignment title
                    </label>

                    <input
                      type="text"
                      value={title}
                      onChange={(e) =>
                        setTitle(e.target.value)
                      }
                      placeholder="e.g. Add Two Numbers"
                    />
                  </div>

                  <div className="form-group">
                    <label>
                      Question
                    </label>

                    <textarea
                      value={question}
                      onChange={(e) =>
                        setQuestion(
                          e.target.value
                        )
                      }
                      placeholder="Write the coding question..."
                    />
                  </div>

                  <div className="form-row">
                    <div className="form-group">
                      <label>Language</label>

                      <select
                        value={language}
                        onChange={(e) =>
                          setLanguage(
                            e.target.value
                          )
                        }
                      >
                        <option value="Python">
                          Python
                        </option>

                        <option value="C">
                          C
                        </option>

                        <option value="C++">
                          C++
                        </option>

                        <option value="Java">
                          Java
                        </option>
                      </select>
                    </div>

                    <div className="form-group">
                      <label>Marks</label>

                      <input
                        type="number"
                        min="0"
                        value={marks}
                        onChange={(e) =>
                          setMarks(e.target.value)
                        }
                        placeholder="10"
                      />
                    </div>
                  </div>

                  <div className="form-group">
                    <label>
                      Deadline
                    </label>

                    <input
                      type="datetime-local"
                      value={deadline}
                      onChange={(e) =>
                        setDeadline(
                          e.target.value
                        )
                      }
                    />
                  </div>

                  <div className="button-row">
                    <button
                      type="submit"
                      className="primary-button"
                    >
                      Create Assignment
                    </button>

                    <button
                      type="button"
                      className="secondary-button"
                      onClick={() =>
                        setShowCreateAssignment(
                          false
                        )
                      }
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              </>
            ) : showTeacherSubmissions ? (
              <>
                <div className="page-heading">
                  <div>
                    <span className="eyebrow">
                      TEACHER
                    </span>

                    <h1>
                      Student Submissions
                    </h1>

                    <p>
                      Select a student to view
                      submitted assignments and
                      evaluate their work.
                    </p>
                  </div>

                  <button
                    className="secondary-button"
                    onClick={() => {
                      setShowTeacherSubmissions(
                        false
                      );
                      setSelectedStudent(null);
                    }}
                  >
                    ← Dashboard
                  </button>
                </div>

                {!selectedStudent ? (
                  <>
                    {loadingTeacherSubmissions ? (
                      <div className="loading-card">
                        Loading student
                        submissions...
                      </div>
                    ) : studentList.length === 0 ? (
                      <div className="empty-card">
                        <div className="empty-icon">
                          📭
                        </div>

                        <h3>
                          No submissions yet
                        </h3>

                        <p>
                          Students have not
                          submitted assignments
                          yet.
                        </p>
                      </div>
                    ) : (
                      <div className="student-list">
                        {studentList.map(
                          (student) => (
                            <button
                              key={student.id}
                              className="student-selection-card"
                              onClick={() =>
                                openStudentSubmissions(
                                  student
                                )
                              }
                            >
                              <div className="student-selection-avatar">
                                {getInitial(
                                  student.name
                                )}
                              </div>

                              <div className="student-selection-info">
                                <h2>
                                  {student.name}
                                </h2>

                                <p>
                                  {student.submissions}{" "}
                                  submission
                                  {student.submissions !==
                                  1
                                    ? "s"
                                    : ""}
                                </p>
                              </div>

                              <div className="student-selection-arrow">
                                →
                              </div>
                            </button>
                          )
                        )}
                      </div>
                    )}
                  </>
                ) : (
                  <>
                    <button
                      className="back-link"
                      onClick={() =>
                        setSelectedStudent(null)
                      }
                    >
                      ← Back to students
                    </button>

                    <div className="student-detail-header">
                      <div className="student-detail-avatar">
                        {getInitial(
                          selectedStudent.name
                        )}
                      </div>

                      <div>
                        <h1>
                          {selectedStudent.name}
                        </h1>

                        <p>
                          {selectedStudent.submissions}{" "}
                          submission
                          {selectedStudent.submissions !==
                          1
                            ? "s"
                            : ""}
                        </p>
                      </div>
                    </div>

                    <div className="submission-list">
                      {teacherSubmissions
                        .filter(
                          (submission) =>
                            (submission.studentId ||
                              submission.studentName ||
                              "unknown") ===
                            selectedStudent.id
                        )
                        .map((submission) => (
                          <TeacherSubmissionCard
                            key={submission.id}
                            submission={submission}
                            saveEvaluation={
                              saveEvaluation
                            }
                            formatDate={
                              formatDate
                            }
                          />
                        ))}
                    </div>
                  </>
                )}
              </>
            ) : showAssignments ? (
              <>
                <div className="page-heading">
                  <div>
                    <span className="eyebrow">
                      TEACHER
                    </span>

                    <h1>
                      All Assignments
                    </h1>

                    <p>
                      View assignments currently
                      available in Cloud IDE.
                    </p>
                  </div>

                  <button
                    className="secondary-button"
                    onClick={() =>
                      setShowAssignments(false)
                    }
                  >
                    ← Dashboard
                  </button>
                </div>

                {loadingAssignments ? (
                  <div className="loading-card">
                    Loading assignments...
                  </div>
                ) : assignments.length === 0 ? (
                  <div className="empty-card">
                    <div className="empty-icon">
                      📝
                    </div>

                    <h3>
                      No assignments
                    </h3>

                    <p>
                      Create your first
                      assignment.
                    </p>
                  </div>
                ) : (
                  <div className="assignment-grid">
                    {assignments.map(
                      (assignment) => (
                        <AssignmentCard
                          key={assignment.id}
                          assignment={assignment}
                          showOpenButton={false}
                        />
                      )
                    )}
                  </div>
                )}
              </>
            ) : (
              <>
                <div className="hero-card teacher-hero">
                  <div>
                    <span className="eyebrow">
                      TEACHER DASHBOARD
                    </span>

                    <h1>
                      Welcome, {userName}
                    </h1>

                    <p>
                      Create coding assignments,
                      monitor student submissions
                      and evaluate performance from
                      one place.
                    </p>

                    <div className="button-row">
                      <button
                        className="primary-button"
                        onClick={() =>
                          setShowCreateAssignment(
                            true
                          )
                        }
                      >
                        + Create Assignment
                      </button>

                      <button
                        className="secondary-button"
                        onClick={
                          loadAssignments
                        }
                      >
                        View Assignments
                      </button>
                    </div>
                  </div>

                  <div className="hero-code">
                    {"</>"}
                  </div>
                </div>

                <div className="section-title">
                  <h2>
                    Teacher Tools
                  </h2>

                  <span>
                    Manage your classroom
                  </span>
                </div>

                <div className="tool-grid">
                  <ToolCard
                    icon="+"
                    title="Create Assignment"
                    description="Create a new programming task for students."
                    onClick={() =>
                      setShowCreateAssignment(
                        true
                      )
                    }
                  />

                  <ToolCard
                    icon="≡"
                    title="View Assignments"
                    description="View all coding assignments in the system."
                    onClick={
                      loadAssignments
                    }
                  />

                  <ToolCard
                    icon="✓"
                    title="Student Submissions"
                    description="Review and evaluate submitted student work."
                    onClick={
                      loadTeacherSubmissions
                    }
                  />
                </div>
              </>
            )}
          </>
        ) : showEditor ? (
          <>
            <div className="editor-heading">
              <div>
                <span className="eyebrow">
                  CODING ASSIGNMENT
                </span>

                <h1>
                  {selectedAssignment?.title}
                </h1>

                <p>
                  {selectedAssignment?.question}
                </p>
              </div>

              <div className="marks-badge">
                <strong>
                  {selectedAssignment?.marks ||
                    0}
                </strong>

                <span>MARKS</span>
              </div>
            </div>

            <div className="assignment-meta">
              <span>
                Language:{" "}
                <strong>
                  {selectedAssignment?.language}
                </strong>
              </span>

              <span>
                Deadline:{" "}
                <strong>
                  {selectedAssignment?.deadline
                    ? new Date(
                        selectedAssignment.deadline
                      ).toLocaleString()
                    : "No deadline"}
                </strong>
              </span>
            </div>

            <div className="editor-card">
              <div className="editor-toolbar">
                <span>
                  {selectedAssignment?.language ||
                    "Code"}
                </span>

                <span className="editor-status">
                  ● Ready
                </span>
              </div>

              <Editor
                height="500px"
                language={
                  selectedAssignment?.language ===
                  "C++"
                    ? "cpp"
                    : (
                          selectedAssignment?.language ||
                          "plaintext"
                        ).toLowerCase()
                }
                theme="vs-dark"
                value={code}
                onChange={(value) =>
                  setCode(value || "")
                }
                options={{
                  minimap: {
                    enabled: false,
                  },
                  fontSize: 14,
                  automaticLayout: true,
                  padding: {
                    top: 15,
                  },
                  scrollBeyondLastLine: false,
                }}
              />
            </div>

            <div className="input-output-grid">
              <div className="io-card">
                <div className="io-header">
                  <h3>
                    Input
                  </h3>

                  <span>stdin</span>
                </div>

                <p>
                  Enter input for your program.
                </p>

                <textarea
                  rows="8"
                  value={input}
                  onChange={(e) =>
                    setInput(e.target.value)
                  }
                  placeholder="Example: 5 7"
                />
              </div>

              <div className="io-card">
                <div className="io-header">
                  <h3>
                    Output
                  </h3>

                  <span>stdout</span>
                </div>

                <p>
                  Program output will appear here.
                </p>

                <pre className="output-box">
                  {output ||
                    "Output will appear here..."}
                </pre>
              </div>
            </div>

            <div className="editor-actions">
              <button
                className="primary-button"
                onClick={handleRunCode}
                disabled={runningCode}
              >
                {runningCode
                  ? "Running..."
                  : "▶ Run Code"}
              </button>

              <button
                className="success-button"
                onClick={
                  handleSubmitAssignment
                }
                disabled={submittingCode}
              >
                {submittingCode
                  ? "Submitting..."
                  : "✓ Submit Assignment"}
              </button>

              <button
                className="secondary-button"
                onClick={() => {
                  setShowEditor(false);
                  setSelectedAssignment(null);
                  setCode("");
                  setInput("");
                  setOutput("");
                }}
              >
                ← Back
              </button>
            </div>
          </>
        ) : showMySubmissions ? (
          <>
            <div className="page-heading">
              <div>
                <span className="eyebrow">
                  STUDENT
                </span>

                <h1>
                  My Submissions
                </h1>

                <p>
                  Review your previously submitted
                  coding assignments.
                </p>
              </div>

              <button
                className="secondary-button"
                onClick={() =>
                  setShowMySubmissions(false)
                }
              >
                ← Dashboard
              </button>
            </div>

            {loadingSubmissions ? (
              <div className="loading-card">
                Loading submissions...
              </div>
            ) : mySubmissions.length === 0 ? (
              <div className="empty-card">
                <div className="empty-icon">
                  📭
                </div>

                <h3>
                  No submissions yet
                </h3>

                <p>
                  Submit an assignment to see it
                  here.
                </p>
              </div>
            ) : (
              <div className="submission-list">
                {mySubmissions.map(
                  (submission) => (
                    <StudentSubmissionCard
                      key={submission.id}
                      submission={submission}
                      formatDate={formatDate}
                    />
                  )
                )}
              </div>
            )}
          </>
        ) : showPerformance ? (
          <>
            <div className="page-heading">
              <div>
                <span className="eyebrow">
                  STUDENT
                </span>

                <h1>
                  Performance
                </h1>

                <p>
                  Track your assignment progress
                  and evaluated marks.
                </p>
              </div>

              <button
                className="secondary-button"
                onClick={() =>
                  setShowPerformance(false)
                }
              >
                ← Dashboard
              </button>
            </div>

            {loadingPerformance ? (
              <div className="loading-card">
                Loading performance...
              </div>
            ) : (
              <>
                <div className="stats-grid">
                  <StatCard
                    icon="📝"
                    label="Attempted"
                    value={attemptedCount}
                    note="Assignments"
                  />

                  <StatCard
                    icon="✓"
                    label="Evaluated"
                    value={
                      evaluatedAssignments.length
                    }
                    note="Submissions"
                  />

                  <StatCard
                    icon="★"
                    label="Average Marks"
                    value={averageMarks.toFixed(
                      2
                    )}
                    note="Per evaluated assignment"
                  />

                  <StatCard
                    icon="%"
                    label="Overall"
                    value={`${overallPercentage}%`}
                    note={`${obtainedMarks} / ${
                      evaluatedAssignments.reduce(
                        (sum, item) =>
                          sum +
                          Number(
                            item.totalMarks ||
                              0
                          ),
                        0
                      )
                    } marks`}
                  />
                </div>

                {performanceData.length === 0 ? (
                  <div className="empty-card">
                    <div className="empty-icon">
                      📊
                    </div>

                    <h3>
                      No performance data
                    </h3>

                    <p>
                      Submit an assignment to
                      start tracking your
                      performance.
                    </p>
                  </div>
                ) : (
                  <>
                    <div className="performance-card">
                      <div className="section-title">
                        <h2>
                          Marks Overview
                        </h2>

                        <span>
                          Evaluated assignments
                        </span>
                      </div>

                      <div className="chart-container">
                        <ResponsiveContainer
                          width="100%"
                          height="100%"
                        >
                          <BarChart
                            data={graphData}
                            margin={{
                              top: 20,
                              right: 20,
                              left: 0,
                              bottom: 50,
                            }}
                          >
                            <CartesianGrid strokeDasharray="3 3" />

                            <XAxis
                              dataKey="name"
                              angle={-25}
                              textAnchor="end"
                              interval={0}
                            />

                            <YAxis />

                            <Tooltip />

                            <Bar
                              dataKey="marks"
                              name="Obtained"
                            />

                            <Bar
                              dataKey="total"
                              name="Total"
                            />
                          </BarChart>
                        </ResponsiveContainer>
                      </div>
                    </div>

                    <div className="performance-card">
                      <div className="section-title">
                        <h2>
                          Assignment Details
                        </h2>

                        <span>
                          Latest submission per
                          assignment
                        </span>
                      </div>

                      <div className="performance-table-wrapper">
                        <table className="performance-table">
                          <thead>
                            <tr>
                              <th>
                                Assignment
                              </th>

                              <th>
                                Marks
                              </th>

                              <th>
                                Percentage
                              </th>

                              <th>
                                Status
                              </th>
                            </tr>
                          </thead>

                          <tbody>
                            {performanceData.map(
                              (item) => (
                                <tr
                                  key={item.id}
                                >
                                  <td>
                                    {item.title}
                                  </td>

                                  <td>
                                    {item.evaluated
                                      ? `${item.obtainedMarks} / ${item.totalMarks}`
                                      : `- / ${item.totalMarks}`}
                                  </td>

                                  <td>
                                    {item.evaluated
                                      ? `${item.percentage}%`
                                      : "-"}
                                  </td>

                                  <td>
                                    <span
                                      className={`evaluation-badge ${
                                        item.evaluated
                                          ? "evaluated"
                                          : "pending"
                                      }`}
                                    >
                                      {item.evaluated
                                        ? "Evaluated"
                                        : "Pending"}
                                    </span>
                                  </td>
                                </tr>
                              )
                            )}
                          </tbody>
                        </table>
                      </div>

                      <div className="performance-note">
                        Total marks available across
                        all attempted assignments:{" "}
                        <strong>
                          {totalMarks}
                        </strong>
                        .
                      </div>
                    </div>
                  </>
                )}
              </>
            )}
          </>
        ) : showAssignments ? (
          <>
            <div className="page-heading">
              <div>
                <span className="eyebrow">
                  STUDENT
                </span>

                <h1>
                  Assignments
                </h1>

                <p>
                  Choose an assignment and start
                  coding.
                </p>
              </div>

              <button
                className="secondary-button"
                onClick={() =>
                  setShowAssignments(false)
                }
              >
                ← Dashboard
              </button>
            </div>

            {loadingAssignments ? (
              <div className="loading-card">
                Loading assignments...
              </div>
            ) : assignments.length === 0 ? (
              <div className="empty-card">
                <div className="empty-icon">
                  📝
                </div>

                <h3>
                  No assignments available
                </h3>

                <p>
                  Your teacher has not created
                  any assignments yet.
                </p>
              </div>
            ) : (
              <div className="assignment-grid">
                {assignments.map(
                  (assignment) => (
                    <AssignmentCard
                      key={assignment.id}
                      assignment={assignment}
                      showOpenButton
                      onOpen={() =>
                        openAssignment(
                          assignment
                        )
                      }
                    />
                  )
                )}
              </div>
            )}
          </>
        ) : (
          <>
            <div className="hero-card student-hero">
              <div>
                <span className="eyebrow student-dashboard-title">
                  STUDENT DASHBOARD
                </span>

                <h1>
                  Welcome, {userName}
                </h1>

                <p>
                  Practice programming, complete
                  assignments and monitor your
                  learning progress.
                </p>

                <div className="button-row">
                  <button
                    className="primary-button"
                    onClick={
                      loadAssignments
                    }
                  >
                    View Assignments
                  </button>

                  <button
                    className="secondary-button"
                    onClick={
                      loadMySubmissions
                    }
                  >
                    My Submissions
                  </button>

                  <button
                    className="secondary-button"
                    onClick={
                      loadPerformance
                    }
                  >
                    Performance
                  </button>
                </div>
              </div>

              <div className="hero-code">
                {"</>"}
              </div>
            </div>

            <div className="section-title">
              <h2>
                Student Tools
              </h2>

              <span>
                Keep learning and improving
              </span>
            </div>

            <div className="tool-grid">
              <ToolCard
                icon="⌘"
                title="Assignments"
                description="Open coding assignments and solve them in the editor."
                onClick={
                  loadAssignments
                }
              />

              <ToolCard
                icon="✓"
                title="My Submissions"
                description="Review your submitted assignments and teacher feedback."
                onClick={
                  loadMySubmissions
                }
              />

              <ToolCard
                icon="↗"
                title="Performance"
                description="View marks, percentages and your progress."
                onClick={
                  loadPerformance
                }
              />
            </div>
          </>
        )}
      </main>
    </div>
  );
}

function ToolCard({
  icon,
  title,
  description,
  onClick,
}) {
  return (
    <button
      className="tool-card"
      onClick={onClick}
    >
      <div className="tool-icon">
        {icon}
      </div>

      <div className="tool-content">
        <h3>{title}</h3>
        <p>{description}</p>
      </div>

      <div className="tool-arrow">
        →
      </div>
    </button>
  );
}

function AssignmentCard({
  assignment,
  showOpenButton,
  onOpen,
}) {
  return (
    <div className="assignment-card">
      <div className="assignment-card-top">
        <span className="language-badge">
          {assignment.language}
        </span>

        <span className="marks-small">
          {assignment.marks || 0} marks
        </span>
      </div>

      <h2>
        {assignment.title}
      </h2>

      <p className="assignment-question">
        {assignment.question}
      </p>

      <div className="assignment-details">
        <strong>
          Deadline:
        </strong>{" "}
        {assignment.deadline
          ? new Date(
              assignment.deadline
            ).toLocaleString()
          : "No deadline"}
      </div>

      {showOpenButton && (
        <button
          className="primary-button full-button"
          onClick={onOpen}
        >
          Open Assignment →
        </button>
      )}
    </div>
  );
}

function StudentSubmissionCard({
  submission,
  formatDate,
}) {
  return (
    <div className="submission-card">
      <div className="submission-card-header">
        <div>
          <span className="eyebrow">
            SUBMISSION
          </span>

          <h2>
            {submission.assignmentTitle ||
              "Assignment"}
          </h2>
        </div>

        <span className="status-badge">
          {submission.status ||
            "Submitted"}
        </span>
      </div>

      <div className="submission-info-grid">
        <div>
          <span>
            Submitted
          </span>

          <strong>
            {formatDate(
              submission.submittedAt
            )}
          </strong>
        </div>

        <div>
          <span>
            Marks
          </span>

          <strong>
            {submission.marks !==
              undefined &&
            submission.marks !== null
              ? `${submission.marks} / ${
                  submission.assignmentMarks ||
                  0
                }`
              : `Pending / ${
                  submission.assignmentMarks ||
                  0
                }`}
          </strong>
        </div>

        <div>
          <span>
            Evaluation
          </span>

          <strong>
            {submission.marks !==
                undefined &&
            submission.marks !== null
              ? "Evaluated"
              : "Pending"}
          </strong>
        </div>
      </div>

      <div className="code-section">
        <h3>
          Submitted Code
        </h3>

        <pre className="code-preview">
          {submission.code}
        </pre>
      </div>

      <div className="input-output-grid compact">
        <div>
          <h4>
            Input
          </h4>

          <pre className="code-preview">
            {submission.input ||
              "No input"}
          </pre>
        </div>

        <div>
          <h4>
            Output
          </h4>

          <pre className="code-preview">
            {submission.output ||
              "No output"}
          </pre>
        </div>
      </div>

      {submission.feedback && (
        <div className="current-evaluation">
          <strong>
            Teacher Feedback
          </strong>

          <span>
            {submission.feedback}
          </span>
        </div>
      )}
    </div>
  );
}

function TeacherSubmissionCard({
  submission,
  saveEvaluation,
  formatDate,
}) {
  const [marks, setMarks] = useState(
    submission.marks ?? ""
  );

  const [feedback, setFeedback] = useState(
    submission.feedback || ""
  );

  return (
    <div className="submission-card">
      <div className="submission-card-header">
        <div>
          <span className="eyebrow">
            STUDENT SUBMISSION
          </span>

          <h2>
            {submission.assignmentTitle ||
              "Assignment"}
          </h2>
        </div>

        <span className="status-badge">
          {submission.marks !==
              undefined &&
          submission.marks !== null
            ? "Evaluated"
            : "Pending"}
        </span>
      </div>

      <div className="submission-info-grid">
        <div>
          <span>
            Student
          </span>

          <strong>
            {submission.studentName ||
              "Unknown Student"}
          </strong>
        </div>

        <div>
          <span>
            Submitted
          </span>

          <strong>
            {formatDate(
              submission.submittedAt
            )}
          </strong>
        </div>

        <div>
          <span>
            Maximum Marks
          </span>

          <strong>
            {submission.assignmentMarks ||
              0}
          </strong>
        </div>
      </div>

      <div className="code-section">
        <h3>
          Submitted Code
        </h3>

        <pre className="code-preview">
          {submission.code ||
            "No code submitted"}
        </pre>
      </div>

      <div className="input-output-grid compact">
        <div>
          <h4>
            Input
          </h4>

          <pre className="code-preview">
            {submission.input ||
              "No input"}
          </pre>
        </div>

        <div>
          <h4>
            Output
          </h4>

          <pre className="code-preview">
            {submission.output ||
              "No output"}
          </pre>
        </div>
      </div>

      <div className="evaluation-section">
        <h3>
          Evaluate Submission
        </h3>

        <div className="form-row">
          <div className="form-group">
            <label>
              Marks
            </label>

            <input
              type="number"
              min="0"
              max={
                submission.assignmentMarks ||
                undefined
              }
              value={marks}
              onChange={(e) =>
                setMarks(e.target.value)
              }
              placeholder="Enter marks"
            />
          </div>

          <div className="form-group">
            <label>
              Feedback
            </label>

            <input
              type="text"
              value={feedback}
              onChange={(e) =>
                setFeedback(e.target.value)
              }
              placeholder="Optional feedback"
            />
          </div>
        </div>

        <button
          className="success-button"
          onClick={() =>
            saveEvaluation(
              submission.id,
              marks,
              feedback
            )
          }
        >
          Save Evaluation
        </button>

        {submission.marks !==
            undefined &&
          submission.marks !== null && (
            <div className="current-evaluation">
              <strong>
                Current Evaluation
              </strong>

              <span>
                Marks:{" "}
                {submission.marks} /{" "}
                {submission.assignmentMarks ||
                  0}
              </span>

              {submission.feedback && (
                <span>
                  Feedback:{" "}
                  {submission.feedback}
                </span>
              )}
            </div>
          )}
      </div>
    </div>
  );
}

function StatCard({
  icon,
  label,
  value,
  note,
}) {
  return (
    <div className="stat-card">
      <div className="stat-icon">
        {icon}
      </div>

      <div className="stat-content">
        <span>
          {label}
        </span>

        <strong>
          {value}
        </strong>

        <small>
          {note}
        </small>
      </div>
    </div>
  );
}

export default App;
