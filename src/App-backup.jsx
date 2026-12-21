import { useState } from "react";

import {
  signInWithEmailAndPassword,
  signOut,
} from "firebase/auth";

import {
  doc,
  getDoc,
  collection,
  addDoc,
  getDocs,
  updateDoc,
  serverTimestamp,
} from "firebase/firestore";

import Editor from "@monaco-editor/react";

import { auth, db } from "./firebase";

import "./App.css";

function App() {
  // ==================================================
  // LOGIN
  // ==================================================

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [message, setMessage] = useState("");

  const [userRole, setUserRole] = useState("");
  const [userName, setUserName] = useState("");

  const [loggedIn, setLoggedIn] = useState(false);

  // ==================================================
  // CREATE ASSIGNMENT
  // ==================================================

  const [showCreateAssignment, setShowCreateAssignment] =
    useState(false);

  const [title, setTitle] = useState("");
  const [question, setQuestion] = useState("");
  const [language, setLanguage] = useState("Python");
  const [deadline, setDeadline] = useState("");
  const [marks, setMarks] = useState("");

  // ==================================================
  // ASSIGNMENTS
  // ==================================================

  const [showAssignments, setShowAssignments] =
    useState(false);

  const [assignments, setAssignments] = useState([]);

  const [loadingAssignments, setLoadingAssignments] =
    useState(false);

  // ==================================================
  // EDITOR
  // ==================================================

  const [selectedAssignment, setSelectedAssignment] =
    useState(null);

  const [showEditor, setShowEditor] =
    useState(false);

  const [code, setCode] = useState("");

  // NEW: PROGRAM INPUT
  const [input, setInput] = useState("");

  const [output, setOutput] = useState("");

  const [runningCode, setRunningCode] =
    useState(false);

  const [submittingCode, setSubmittingCode] =
    useState(false);

  // ==================================================
  // MY SUBMISSIONS
  // ==================================================

  const [showMySubmissions, setShowMySubmissions] =
    useState(false);

  const [mySubmissions, setMySubmissions] =
    useState([]);

  const [loadingSubmissions, setLoadingSubmissions] =
    useState(false);

  // ==================================================
  // TEACHER SUBMISSIONS
  // ==================================================

  const [showTeacherSubmissions, setShowTeacherSubmissions] =
    useState(false);

  const [teacherSubmissions, setTeacherSubmissions] =
    useState([]);

  const [loadingTeacherSubmissions, setLoadingTeacherSubmissions] =
    useState(false);

  // ==================================================
  // DEFAULT CODE
  // ==================================================

  const getDefaultCode = (lang) => {
    if (lang === "Python") {
      return `# Write your Python code here
print("Hello World")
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

  // ==================================================
  // LOGIN
  // ==================================================

  const handleLogin = async (e) => {
    e.preventDefault();

    setMessage("Logging in...");

    try {
      const userCredential =
        await signInWithEmailAndPassword(
          auth,
          email,
          password
        );

      const user = userCredential.user;

      const userDocRef =
        doc(db, "users", user.uid);

      const userDoc =
        await getDoc(userDocRef);

      if (!userDoc.exists()) {
        setMessage(
          "User profile was not found in Firestore."
        );

        await signOut(auth);

        return;
      }

      const userData = userDoc.data();

      setUserName(userData.name || "");
      setUserRole(userData.role || "");

      setLoggedIn(true);

      setMessage("");
    } catch (error) {
      console.error("Login error:", error);

      setMessage(
        error.code + ": " + error.message
      );
    }
  };

  // ==================================================
  // LOGOUT
  // ==================================================

  const handleLogout = async () => {
    await signOut(auth);

    setLoggedIn(false);

    setUserRole("");
    setUserName("");

    setEmail("");
    setPassword("");

    setMessage("");

    setShowCreateAssignment(false);
    setShowAssignments(false);
    setShowEditor(false);
    setShowMySubmissions(false);
    setShowTeacherSubmissions(false);

    setAssignments([]);
    setMySubmissions([]);
    setTeacherSubmissions([]);

    setSelectedAssignment(null);

    setCode("");
    setInput("");
    setOutput("");
  };

  // ==================================================
  // CREATE ASSIGNMENT
  // ==================================================

  const handleCreateAssignment = async (e) => {
    e.preventDefault();

    if (!auth.currentUser) {
      alert("Please login as a teacher first.");
      return;
    }

    try {
      await addDoc(
        collection(db, "assignments"),
        {
          title,
          question,
          language,
          deadline,
          marks: Number(marks),

          createdBy:
            auth.currentUser.uid,

          createdAt:
            serverTimestamp(),
        }
      );

      alert(
        "Assignment created successfully!"
      );

      setTitle("");
      setQuestion("");
      setLanguage("Python");
      setDeadline("");
      setMarks("");

      setShowCreateAssignment(false);
    } catch (error) {
      console.error(error);

      alert(
        "Failed to create assignment: " +
        error.message
      );
    }
  };

  // ==================================================
  // LOAD ASSIGNMENTS
  // ==================================================

  const loadAssignments = async () => {
    setLoadingAssignments(true);

    try {
      const snapshot =
        await getDocs(
          collection(db, "assignments")
        );

      const list = [];

      snapshot.forEach((item) => {
        list.push({
          id: item.id,
          ...item.data(),
        });
      });

      setAssignments(list);
      setShowAssignments(true);
    } catch (error) {
      console.error(error);

      alert(
        "Failed to load assignments: " +
        error.message
      );
    } finally {
      setLoadingAssignments(false);
    }
  };

  // ==================================================
  // OPEN ASSIGNMENT
  // ==================================================

  const openAssignment = (assignment) => {
    setSelectedAssignment(assignment);

    setCode(
      getDefaultCode(
        assignment.language
      )
    );

    setInput("");
    setOutput("");

    setShowAssignments(false);
    setShowEditor(true);
  };

  // ==================================================
  // RUN CODE
  // ==================================================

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
      const response =
        await fetch(
          "http://localhost:5000/run",
          {
            method: "POST",

            headers: {
              "Content-Type":
                "application/json",
            },

            body: JSON.stringify({
              language:
                selectedAssignment.language,

              code: code,

              // IMPORTANT
              input: input,
            }),
          }
        );

      const data =
        await response.json();

      if (!response.ok) {
        setOutput(
          data.error ||
          "Execution failed."
        );

        return;
      }

      setOutput(
        data.output || "No output"
      );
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

  // ==================================================
  // SUBMIT ASSIGNMENT
  // ==================================================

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
      alert(
        "Please write your code before submitting."
      );
      return;
    }

    setSubmittingCode(true);

    try {
      await addDoc(
        collection(db, "submissions"),
        {
          studentId:
            auth.currentUser.uid,

          studentName:
            userName,

          assignmentId:
            selectedAssignment.id,

          assignmentTitle:
            selectedAssignment.title,

          code,

          input,

          output:
            output || "No output",

          submittedAt:
            serverTimestamp(),

          status:
            "Submitted",
        }
      );

      alert(
        "Assignment submitted successfully!"
      );

      setShowEditor(false);
      setSelectedAssignment(null);

      setCode("");
      setInput("");
      setOutput("");
    } catch (error) {
      console.error(error);

      alert(
        "Failed to submit assignment: " +
        error.message
      );
    } finally {
      setSubmittingCode(false);
    }
  };

  // ==================================================
  // MY SUBMISSIONS
  // ==================================================

  const loadMySubmissions = async () => {
    if (!auth.currentUser) return;

    setLoadingSubmissions(true);

    try {
      const snapshot =
        await getDocs(
          collection(db, "submissions")
        );

      const list = [];

      snapshot.forEach((item) => {
        const data = item.data();

        if (
          data.studentId ===
          auth.currentUser.uid
        ) {
          list.push({
            id: item.id,
            ...data,
          });
        }
      });

      setMySubmissions(list);
      setShowMySubmissions(true);
    } catch (error) {
      console.error(error);

      alert(
        "Failed to load submissions: " +
        error.message
      );
    } finally {
      setLoadingSubmissions(false);
    }
  };

  // ==================================================
  // TEACHER SUBMISSIONS
  // ==================================================

  const loadTeacherSubmissions =
    async () => {
      setLoadingTeacherSubmissions(true);

      try {
        const snapshot =
          await getDocs(
            collection(db, "submissions")
          );

        const list = [];

        snapshot.forEach((item) => {
          list.push({
            id: item.id,
            ...item.data(),
          });
        });

        setTeacherSubmissions(list);

        setShowTeacherSubmissions(true);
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

  // ==================================================
  // SAVE EVALUATION
  // ==================================================

  const saveEvaluation = async (
    submissionId,
    marks,
    feedback
  ) => {
    try {
      await updateDoc(
        doc(
          db,
          "submissions",
          submissionId
        ),
        {
          marks: Number(marks),
          feedback,
          evaluatedAt:
            serverTimestamp(),
        }
      );

      alert(
        "Evaluation saved successfully!"
      );

      loadTeacherSubmissions();
    } catch (error) {
      console.error(error);

      alert(
        "Failed to save evaluation: " +
        error.message
      );
    }
  };

  // ==================================================
  // CREATE ASSIGNMENT PAGE
  // ==================================================

  if (
    loggedIn &&
    userRole === "teacher" &&
    showCreateAssignment
  ) {
    return (
      <div className="dashboard">
        <h1>Create Assignment</h1>

        <form
          onSubmit={
            handleCreateAssignment
          }
        >
          <input
            type="text"
            placeholder="Assignment Name"
            value={title}
            onChange={(e) =>
              setTitle(e.target.value)
            }
            required
          />

          <br />
          <br />

          <textarea
            placeholder="Question"
            value={question}
            onChange={(e) =>
              setQuestion(e.target.value)
            }
            rows="6"
            required
          />

          <br />
          <br />

          <select
            value={language}
            onChange={(e) =>
              setLanguage(e.target.value)
            }
          >
            <option>Python</option>
            <option>C</option>
            <option>C++</option>
            <option>Java</option>
          </select>

          <br />
          <br />

          <input
            type="datetime-local"
            value={deadline}
            onChange={(e) =>
              setDeadline(e.target.value)
            }
            required
          />

          <br />
          <br />

          <input
            type="number"
            placeholder="Total Marks"
            value={marks}
            onChange={(e) =>
              setMarks(e.target.value)
            }
            min="1"
            required
          />

          <br />
          <br />

          <button type="submit">
            Create Assignment
          </button>

          <button
            type="button"
            onClick={() =>
              setShowCreateAssignment(false)
            }
          >
            Back to Dashboard
          </button>
        </form>

        <br />

        <button onClick={handleLogout}>
          Logout
        </button>
      </div>
    );
  }

  // ==================================================
  // TEACHER SUBMISSIONS
  // ==================================================

  if (
    loggedIn &&
    userRole === "teacher" &&
    showTeacherSubmissions
  ) {
    return (
      <div className="dashboard">
        <h1>Student Submissions</h1>

        {loadingTeacherSubmissions && (
          <p>Loading submissions...</p>
        )}

        {teacherSubmissions.map(
          (submission) => (
            <TeacherSubmissionCard
              key={submission.id}
              submission={submission}
              onSave={saveEvaluation}
            />
          )
        )}

        <button
          onClick={() =>
            setShowTeacherSubmissions(false)
          }
        >
          Back to Dashboard
        </button>

        <button onClick={handleLogout}>
          Logout
        </button>
      </div>
    );
  }

  // ==================================================
  // TEACHER DASHBOARD
  // ==================================================

  if (
    loggedIn &&
    userRole === "teacher"
  ) {
    return (
      <div className="dashboard">
        <h1>Teacher Dashboard</h1>

        <h2>
          Hello, {userName}
        </h2>

        <div className="dashboard-card">
          <h3>Teacher Tools</h3>

          <button
            onClick={() =>
              setShowCreateAssignment(true)
            }
          >
            Create Assignment
          </button>

          <button
            onClick={
              loadTeacherSubmissions
            }
          >
            View Submissions
          </button>
        </div>

        <button onClick={handleLogout}>
          Logout
        </button>
      </div>
    );
  }

  // ==================================================
  // STUDENT EDITOR
  // ==================================================

  if (
    loggedIn &&
    userRole === "student" &&
    showEditor &&
    selectedAssignment
  ) {
    const editorLanguage =
      selectedAssignment.language ===
      "Python"
        ? "python"
        : selectedAssignment.language ===
          "Java"
        ? "java"
        : selectedAssignment.language ===
          "C++"
        ? "cpp"
        : "c";

    return (
      <div className="dashboard">
        <h1>
          {selectedAssignment.title}
        </h1>

        <div className="dashboard-card">
          <h3>Question</h3>

          <p>
            {selectedAssignment.question}
          </p>

          <p>
            <strong>Language:</strong>{" "}
            {selectedAssignment.language}
          </p>

          <p>
            <strong>Marks:</strong>{" "}
            {selectedAssignment.marks}
          </p>

          <p>
            <strong>Deadline:</strong>{" "}
            {selectedAssignment.deadline}
          </p>
        </div>

        <h2>Code Editor</h2>

        <div
          style={{
            border: "1px solid #444",
            marginBottom: "20px",
          }}
        >
          <Editor
            height="400px"
            language={editorLanguage}
            theme="vs-dark"
            value={code}
            onChange={(value) =>
              setCode(value || "")
            }
            options={{
              minimap: {
                enabled: false,
              },
              fontSize: 16,
              automaticLayout: true,
            }}
          />
        </div>

        {/* ==================================================
            INPUT BOX
        ================================================== */}

        <h2>Input</h2>

        <p>
          Enter the input that your program
          should receive.
        </p>

        <textarea
          value={input}
          onChange={(e) =>
            setInput(e.target.value)
          }
          placeholder={
            selectedAssignment.language ===
            "C++"
              ? "Example: 10 20"
              : "Example: 10 20"
          }
          rows="5"
          style={{
            width: "100%",
            maxWidth: "800px",
            padding: "12px",
            fontFamily:
              "monospace",
            fontSize: "15px",
            marginBottom: "20px",
          }}
        />

        <br />

        <button
          onClick={handleRunCode}
          disabled={runningCode}
        >
          {runningCode
            ? "Running..."
            : "Run Code"}
        </button>

        <button
          onClick={
            handleSubmitAssignment
          }
          disabled={submittingCode}
        >
          {submittingCode
            ? "Submitting..."
            : "Submit Assignment"}
        </button>

        <h2>Output</h2>

        <pre
          style={{
            background: "#111",
            color: "#fff",
            padding: "15px",
            minHeight: "100px",
            whiteSpace:
              "pre-wrap",
            maxWidth: "800px",
          }}
        >
          {output || "No output yet."}
        </pre>

        <button
          onClick={() => {
            setShowEditor(false);
            setSelectedAssignment(null);
            setCode("");
            setInput("");
            setOutput("");
            setShowAssignments(true);
          }}
        >
          Back to Assignments
        </button>

        <button onClick={handleLogout}>
          Logout
        </button>
      </div>
    );
  }

  // ==================================================
  // STUDENT ASSIGNMENTS
  // ==================================================

  if (
    loggedIn &&
    userRole === "student" &&
    showAssignments
  ) {
    return (
      <div className="dashboard">
        <h1>Available Assignments</h1>

        {loadingAssignments && (
          <p>Loading assignments...</p>
        )}

        {!loadingAssignments &&
          assignments.length === 0 && (
            <p>
              No assignments available.
            </p>
          )}

        {assignments.map(
          (assignment) => (
            <div
              className="dashboard-card"
              key={assignment.id}
            >
              <h2>
                {assignment.title}
              </h2>

              <p>
                <strong>
                  Question:
                </strong>
              </p>

              <p>
                {assignment.question}
              </p>

              <p>
                <strong>
                  Language:
                </strong>{" "}
                {assignment.language}
              </p>

              <p>
                <strong>
                  Marks:
                </strong>{" "}
                {assignment.marks}
              </p>

              <p>
                <strong>
                  Deadline:
                </strong>{" "}
                {assignment.deadline}
              </p>

              <button
                onClick={() =>
                  openAssignment(
                    assignment
                  )
                }
              >
                Open Assignment
              </button>
            </div>
          )
        )}

        <button
          onClick={() =>
            setShowAssignments(false)
          }
        >
          Back to Dashboard
        </button>

        <button onClick={handleLogout}>
          Logout
        </button>
      </div>
    );
  }

  // ==================================================
  // MY SUBMISSIONS
  // ==================================================

  if (
    loggedIn &&
    userRole === "student" &&
    showMySubmissions
  ) {
    return (
      <div className="dashboard">
        <h1>My Submissions</h1>

        {loadingSubmissions && (
          <p>Loading submissions...</p>
        )}

        {!loadingSubmissions &&
          mySubmissions.length === 0 && (
            <p>
              No submissions found.
            </p>
          )}

        {mySubmissions.map(
          (submission) => {
            let submittedDate =
              "Unknown";

            if (
              submission.submittedAt
            ) {
              submittedDate =
                submission.submittedAt
                  .toDate()
                  .toLocaleString();
            }

            return (
              <div
                className="dashboard-card"
                key={submission.id}
              >
                <h2>
                  {submission.assignmentTitle}
                </h2>

                <p>
                  <strong>
                    Student:
                  </strong>{" "}
                  {submission.studentName}
                </p>

                <p>
                  <strong>
                    Status:
                  </strong>{" "}
                  {submission.status}
                </p>

                <p>
                  <strong>
                    Submitted:
                  </strong>{" "}
                  {submittedDate}
                </p>

                <p>
                  <strong>
                    Assignment ID:
                  </strong>{" "}
                  {submission.assignmentId}
                </p>

                <h3>
                  Submitted Code
                </h3>

                <pre
                  style={{
                    background: "#111",
                    color: "#fff",
                    padding: "15px",
                    whiteSpace:
                      "pre-wrap",
                  }}
                >
                  {submission.code}
                </pre>

                <h3>Input</h3>

                <pre
                  style={{
                    background: "#111",
                    color: "#fff",
                    padding: "15px",
                    whiteSpace:
                      "pre-wrap",
                  }}
                >
                  {submission.input ||
                    "No input"}
                </pre>

                <h3>Output</h3>

                <pre
                  style={{
                    background: "#111",
                    color: "#fff",
                    padding: "15px",
                    whiteSpace:
                      "pre-wrap",
                  }}
                >
                  {submission.output}
                </pre>

                <h3>
                  Teacher Evaluation
                </h3>

                <p>
                  <strong>
                    Marks:
                  </strong>{" "}
                  {submission.marks ??
                    "Not evaluated"}
                </p>

                <p>
                  <strong>
                    Feedback:
                  </strong>{" "}
                  {submission.feedback ??
                    "No feedback yet"}
                </p>
              </div>
            );
          }
        )}

        <button
          onClick={() =>
            setShowMySubmissions(false)
          }
        >
          Back to Dashboard
        </button>

        <button onClick={handleLogout}>
          Logout
        </button>
      </div>
    );
  }

  // ==================================================
  // STUDENT DASHBOARD
  // ==================================================

  if (
    loggedIn &&
    userRole === "student"
  ) {
    return (
      <div className="dashboard">
        <h1>Student Dashboard</h1>

        <h2>
          Hello, {userName}
        </h2>

        <p>
          Welcome to your Cloud IDE
          student dashboard.
        </p>

        <div className="dashboard-card">
          <h3>Student Tools</h3>

          <button
            onClick={loadAssignments}
          >
            View Assignments
          </button>

          <button
            onClick={
              loadMySubmissions
            }
          >
            My Submissions
          </button>

          <button>
            My Performance
          </button>
        </div>

        <button onClick={handleLogout}>
          Logout
        </button>
      </div>
    );
  }

  // ==================================================
  // LOGIN
  // ==================================================

  return (
    <div className="login-page">
      <div className="login-box">
        <h1>Cloud IDE</h1>

        <h2>Login</h2>

        <form onSubmit={handleLogin}>
          <input
            type="email"
            placeholder="Email"
            value={email}
            onChange={(e) =>
              setEmail(e.target.value)
            }
            required
          />

          <input
            type="password"
            placeholder="Password"
            value={password}
            onChange={(e) =>
              setPassword(e.target.value)
            }
            required
          />

          <button type="submit">
            Login
          </button>
        </form>

        {message && (
          <p>{message}</p>
        )}
      </div>
    </div>
  );
}

// ==================================================
// TEACHER SUBMISSION CARD
// ==================================================

function TeacherSubmissionCard({
  submission,
  onSave,
}) {
  const [marks, setMarks] =
    useState(
      submission.marks ?? ""
    );

  const [feedback, setFeedback] =
    useState(
      submission.feedback ?? ""
    );

  let submittedDate =
    "Unknown";

  if (submission.submittedAt) {
    submittedDate =
      submission.submittedAt
        .toDate()
        .toLocaleString();
  }

  return (
    <div className="dashboard-card">
      <h2>
        {submission.assignmentTitle}
      </h2>

      <p>
        <strong>
          Student:
        </strong>{" "}
        {submission.studentName}
      </p>

      <p>
        <strong>
          Status:
        </strong>{" "}
        {submission.status}
      </p>

      <p>
        <strong>
          Submitted:
        </strong>{" "}
        {submittedDate}
      </p>

      <p>
        <strong>
          Assignment ID:
        </strong>{" "}
        {submission.assignmentId}
      </p>

      <h3>
        Submitted Code
      </h3>

      <pre
        style={{
          background: "#111",
          color: "#fff",
          padding: "15px",
          whiteSpace:
            "pre-wrap",
        }}
      >
        {submission.code}
      </pre>

      <h3>Input</h3>

      <pre
        style={{
          background: "#111",
          color: "#fff",
          padding: "15px",
          whiteSpace:
            "pre-wrap",
        }}
      >
        {submission.input ||
          "No input"}
      </pre>

      <h3>Output</h3>

      <pre
        style={{
          background: "#111",
          color: "#fff",
          padding: "15px",
          whiteSpace:
            "pre-wrap",
        }}
      >
        {submission.output}
      </pre>

      <hr />

      <h3>
        Teacher Evaluation
      </h3>

      <label>
        Marks
      </label>

      <br />

      <input
        type="number"
        value={marks}
        onChange={(e) =>
          setMarks(e.target.value)
        }
        min="0"
      />

      <br />
      <br />

      <label>
        Feedback
      </label>

      <br />

      <textarea
        rows="4"
        value={feedback}
        onChange={(e) =>
          setFeedback(e.target.value)
        }
      />

      <br />
      <br />

      <button
        onClick={() =>
          onSave(
            submission.id,
            marks,
            feedback
          )
        }
      >
        Save Evaluation
      </button>

      <p>
        <strong>
          Current Marks:
        </strong>{" "}
        {submission.marks ??
          "Not evaluated"}
      </p>

      <p>
        <strong>
          Current Feedback:
        </strong>{" "}
        {submission.feedback ??
          "No feedback yet"}
      </p>
    </div>
  );
}

export default App;