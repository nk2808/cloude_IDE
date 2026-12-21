const express = require("express");
const cors = require("cors");
const fs = require("fs");
const path = require("path");
const { execFile } = require("child_process");

const app = express();

const cors = require("cors");

app.use(cors({
  origin: "https://nk2808.github.io"
}));

app.use(cors());
app.use(express.json());

const PORT = 5000;

const tempDir = path.join(__dirname, "temp");

if (!fs.existsSync(tempDir)) {
  fs.mkdirSync(tempDir, { recursive: true });
}

// ==================================================
// CLEANUP
// ==================================================

function cleanup(files) {
  for (const file of files) {
    try {
      if (file && fs.existsSync(file)) {
        fs.unlinkSync(file);
      }
    } catch (error) {
      console.log("Cleanup warning:", error.message);
    }
  }
}

// ==================================================
// RUN PROCESS WITH STDIN INPUT
// ==================================================

function runProcess(command, args, input = "") {
  return new Promise((resolve) => {
    const child = execFile(
      command,
      args,
      {
        timeout: 10000,
        windowsHide: true,
        maxBuffer: 1024 * 1024,
      },
      (error, stdout, stderr) => {
        resolve({
          error,
          stdout: stdout || "",
          stderr: stderr || "",
        });
      }
    );

    if (input) {
      child.stdin.write(input);
    }

    child.stdin.end();
  });
}

// ==================================================
// RUN CODE
// ==================================================

app.post("/run", async (req, res) => {
  const { language, code, input = "" } = req.body;

  if (!language || !code) {
    return res.status(400).json({
      error: "Language and code are required.",
    });
  }

  console.log(`Running ${language} code...`);
  console.log("Input:", JSON.stringify(input));

  const id =
    "cloudide_" +
    Date.now() +
    "_" +
    Math.random().toString(36).substring(2, 8);

  // ==================================================
  // PYTHON
  // ==================================================

  if (language === "Python") {
    const sourceFile = path.join(
      tempDir,
      `${id}.py`
    );

    fs.writeFileSync(sourceFile, code, "utf8");

    const result = await runProcess(
      "python",
      [sourceFile],
      input
    );

    cleanup([sourceFile]);

    if (result.error) {
      return res.json({
        output:
          result.stderr ||
          result.stdout ||
          result.error.message ||
          "Python execution failed.",
      });
    }

    return res.json({
      output:
        result.stdout.trim() || "No output",
    });
  }

  // ==================================================
  // C
  // ==================================================

  if (language === "C") {
    const sourceFile = path.join(
      tempDir,
      `${id}.c`
    );

    const executableFile = path.join(
      tempDir,
      `${id}.exe`
    );

    fs.writeFileSync(sourceFile, code, "utf8");

    console.log("Compiling C...");

    const compileResult = await runProcess(
      "gcc",
      [
        sourceFile,
        "-o",
        executableFile,
      ]
    );

    if (compileResult.error) {
      cleanup([
        sourceFile,
        executableFile,
      ]);

      return res.json({
        output:
          compileResult.stderr ||
          compileResult.stdout ||
          compileResult.error.message ||
          "C compilation failed.",
      });
    }

    console.log("C compilation successful.");

    const runResult = await runProcess(
      executableFile,
      [],
      input
    );

    cleanup([
      sourceFile,
      executableFile,
    ]);

    if (runResult.error) {
      return res.json({
        output:
          runResult.stderr ||
          runResult.stdout ||
          runResult.error.message ||
          "C execution failed.",
      });
    }

    return res.json({
      output:
        runResult.stdout.trim() || "No output",
    });
  }

  // ==================================================
  // C++
  // ==================================================

  if (language === "C++") {
    const sourceFile = path.join(
      tempDir,
      `${id}.cpp`
    );

    const executableFile = path.join(
      tempDir,
      `${id}.exe`
    );

    fs.writeFileSync(sourceFile, code, "utf8");

    console.log("Compiling C++...");

    const compileResult = await runProcess(
      "g++",
      [
        sourceFile,
        "-o",
        executableFile,
      ]
    );

    if (compileResult.error) {
      console.log(
        "C++ compilation failed:"
      );

      console.log(
        compileResult.stderr
      );

      cleanup([
        sourceFile,
        executableFile,
      ]);

      return res.json({
        output:
          compileResult.stderr ||
          compileResult.stdout ||
          compileResult.error.message ||
          "C++ compilation failed.",
      });
    }

    console.log(
      "C++ compilation successful."
    );

    console.log(
      "Running C++ program..."
    );

    const runResult = await runProcess(
      executableFile,
      [],
      input
    );

    cleanup([
      sourceFile,
      executableFile,
    ]);

    if (runResult.error) {
      console.log(
        "C++ execution failed:"
      );

      console.log(
        runResult.stderr ||
        runResult.error.message
      );

      return res.json({
        output:
          runResult.stderr ||
          runResult.stdout ||
          runResult.error.message ||
          "C++ execution failed.",
      });
    }

    return res.json({
      output:
        runResult.stdout.trim() ||
        "No output",
    });
  }

  // ==================================================
  // JAVA
  // ==================================================

  if (language === "Java") {
    const className = id;

    const sourceFile = path.join(
      tempDir,
      `${className}.java`
    );

    const classFile = path.join(
      tempDir,
      `${className}.class`
    );

    let javaCode = code;

    // Replace public class name
    if (
      /public\s+class\s+\w+/.test(javaCode)
    ) {
      javaCode = javaCode.replace(
        /public\s+class\s+\w+/,
        `public class ${className}`
      );
    }

    // If no class exists, wrap code
    else if (
      !/class\s+\w+/.test(javaCode)
    ) {
      javaCode =
        `public class ${className} {\n` +
        `public static void main(String[] args) {\n` +
        code +
        `\n}\n}`;
    }

    fs.writeFileSync(
      sourceFile,
      javaCode,
      "utf8"
    );

    console.log("Compiling Java...");

    const compileResult = await runProcess(
      "javac",
      [sourceFile]
    );

    if (compileResult.error) {
      cleanup([
        sourceFile,
        classFile,
      ]);

      return res.json({
        output:
          compileResult.stderr ||
          compileResult.stdout ||
          compileResult.error.message ||
          "Java compilation failed.",
      });
    }

    console.log(
      "Java compilation successful."
    );

    const runResult = await runProcess(
      "java",
      [
        "-cp",
        tempDir,
        className,
      ],
      input
    );

    cleanup([
      sourceFile,
      classFile,
    ]);

    if (runResult.error) {
      return res.json({
        output:
          runResult.stderr ||
          runResult.stdout ||
          runResult.error.message ||
          "Java execution failed.",
      });
    }

    return res.json({
      output:
        runResult.stdout.trim() ||
        "No output",
    });
  }

  return res.status(400).json({
    error:
      "Unsupported language: " +
      language,
  });
});

// ==================================================
// HEALTH CHECK
// ==================================================

app.get("/", (req, res) => {
  res.json({
    message:
      "Cloud IDE execution server is running.",

    supportedLanguages: [
      "Python",
      "C",
      "C++",
      "Java",
    ],
  });
});

// ==================================================
// START SERVER
// ==================================================

app.listen(PORT, () => {
  console.log(
    "===================================="
  );

  console.log(
    "Cloud IDE execution server running"
  );

  console.log(
    `http://localhost:${PORT}`
  );

  console.log(
    "Supported: Python, C, C++, Java"
  );

  console.log(
    "===================================="
  );
});
