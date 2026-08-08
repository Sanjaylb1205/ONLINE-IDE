const express = require('express');
const router = express.Router();
router.use(express.json());
const axios = require('axios');
const { rateLimit } = require('../middlewares/rateLimit');

// We use the Judge0 CE public API since Piston became whitelist-only
const JUDGE0_API_URL = "https://ce.judge0.com/submissions?base64_encoded=false&wait=true";

// Mapping from our frontend language names to Judge0 language IDs
const LANGUAGE_MAP = {
    "python": 100, // Python 3.12.5
    "javascript": 102, // Node 22.08.0
    "typescript": 101, // TS 5.6.2
    "c": 103, // GCC 14.1.0
    "cpp": 105, // C++ GCC 14.1.0
    "java": 91, // JDK 17
    "csharp": 51, // Mono
    "rust": 108, // Rust 1.85.0
    "go": 107, // Go 1.23.5
    "kotlin": 111, // Kotlin 2.1.10
    "ruby": 72, // Ruby 2.7.0
    "swift": 83, // Swift 5.2.3
    "dart": 90, // Dart 2.19.2
    "perl": 85, // Perl 5.28.1
    "scala": 112, // Scala 3.4.2
    "sql": 82, // SQLite 3.27.2
    "julia": 78, // Julia 1.9.3
};

router.post('/', rateLimit, async (req, res) => {
    const { language, sourceCode, input, code: bodyCode, stdin: bodyStdin } = req.body;

    const code = bodyCode || sourceCode;
    const stdin = bodyStdin || input || "";

    if (!language || !code) {
        return res.status(400).json({ error: "Language and code are required." });
    }

    if (language === "mongodb") {
        return res.status(400).json({ 
            error: "MongoDB Runtime Unavailable. Configuration Required.",
            details: "MongoDB requires a real MongoDB environment which is not provided by the current sandbox."
        });
    }
    
    // HTML/CSS is handled by frontend iframe preview
    if (language === "html" || language === "css") {
        return res.status(400).json({ error: "HTML/CSS should be previewed locally." });
    }

    const langId = LANGUAGE_MAP[language];
    if (!langId) {
        return res.status(400).json({ error: `Unsupported language for execution: ${language}` });
    }

    try {
        const response = await axios.post(JUDGE0_API_URL, {
            language_id: langId,
            source_code: code,
            stdin: stdin || "",
            cpu_time_limit: 5.0,
            wall_time_limit: 10.0
        }, {
            headers: {
                "Content-Type": "application/json",
                "Accept": "application/json"
            },
            timeout: 12000 // 12 seconds max waiting for Judge0
        });

        const runResult = response.data;
        if (!runResult) {
            return res.status(500).json({ error: "Invalid response from execution engine." });
        }
        
        let output = "";
        
        // Include stdout
        if (runResult.stdout) {
            output += runResult.stdout;
        }
        
        // Include stderr
        if (runResult.stderr) {
            output += (output ? "\n" : "") + runResult.stderr;
        }
        
        // Include compile errors
        if (runResult.compile_output) {
            output += (output ? "\n" : "") + runResult.compile_output;
        }
        
        // Include status description if it's not "Accepted"
        if (runResult.status && runResult.status.description && runResult.status.description !== "Accepted") {
             output += (output ? "\n\n" : "") + `[Status: ${runResult.status.description}]`;
        }

        if (!output) {
            output = "Execution completed with no output.";
        }

        // Return structured format expected by frontend
        res.status(200).json({
            output: output.trim(),
            stdout: runResult.stdout || "",
            stderr: runResult.stderr || "",
            code: runResult.status ? runResult.status.id : 0, 
            signal: null,
            details: runResult.message || ""
        });
    } catch (error) {
        console.error("Execution engine error:", error.response?.data || error.message);
        res.status(500).json({ 
            error: "Execution engine failed.", 
            details: error.response?.data?.message || error.message 
        });
    }
});

module.exports = router;
