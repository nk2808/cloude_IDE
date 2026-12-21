import React, { useState } from "react";
import { collection, addDoc, serverTimestamp } from "firebase/firestore";
import { db, auth } from "./firebase";

function CreateAssignment() {
  const [title, setTitle] = useState("");
  const [question, setQuestion] = useState("");
  const [language, setLanguage] = useState("Python");
  const [deadline, setDeadline] = useState("");
  const [marks, setMarks] = useState("");

  const createAssignment = async (e) => {
    e.preventDefault();

    if (!auth.currentUser) {
      alert("Please login as a teacher first.");
      return;
    }

    try {
      await addDoc(collection(db, "assignments"), {
        title: title,
        question: question,
        language: language,
        deadline: deadline,
        marks: Number(marks),
        createdBy: auth.currentUser.uid,
        createdAt: serverTimestamp()
      });

      alert("Assignment created successfully!");

      setTitle("");
      setQuestion("");
      setLanguage("Python");
      setDeadline("");
      setMarks("");

    } catch (error) {
      console.error("Error creating assignment:", error);
      alert("Failed to create assignment.");
    }
  };

  return (
    <div style={{ padding: "30px" }}>
      <h1>Create Assignment</h1>

      <form onSubmit={createAssignment}>

        <div>
          <label>Assignment Name</label>
          <br />

          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Enter assignment name"
            required
          />
        </div>

        <br />

        <div>
          <label>Question</label>
          <br />

          <textarea
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="Enter programming question"
            rows="6"
            cols="50"
            required
          />
        </div>

        <br />

        <div>
          <label>Language</label>
          <br />

          <select
            value={language}
            onChange={(e) => setLanguage(e.target.value)}
          >
            <option value="Python">Python</option>
            <option value="C">C</option>
            <option value="C++">C++</option>
            <option value="Java">Java</option>
          </select>
        </div>

        <br />

        <div>
          <label>Deadline</label>
          <br />

          <input
            type="datetime-local"
            value={deadline}
            onChange={(e) => setDeadline(e.target.value)}
            required
          />
        </div>

        <br />

        <div>
          <label>Marks</label>
          <br />

          <input
            type="number"
            value={marks}
            onChange={(e) => setMarks(e.target.value)}
            placeholder="Enter total marks"
            min="1"
            required
          />
        </div>

        <br />

        <button type="submit">
          Create Assignment
        </button>

      </form>
    </div>
  );
}

export default CreateAssignment;