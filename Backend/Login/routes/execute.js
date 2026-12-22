const express = require('express');
const router = express.Router();
router.use(express.json({ limit: '5mb' }));
const executionManager = require('../ExecutionManager');
const { rateLimit } = require('../middlewares/rateLimit');

const MAX_CODE_BYTES = 5 * 1024 * 1024;

// Live runtime availability across all 43 configured languages
router.get('/runtimes', (req, res) => {
    try {
        const runtimes = executionManager.getRuntimeStatus();
        return res.status(200).json({ count: runtimes.length, runtimes });
    } catch (err) {
        console.error('Runtime status error:', err);
        return res.status(500).json({ error: err.message });
    }
});

router.post('/', rateLimit, async (req, res) => {
    const { language, sourceCode, input, code: bodyCode, stdin: bodyStdin } = req.body || {};

    const code = bodyCode !== undefined ? bodyCode : sourceCode;
    const stdin = bodyStdin !== undefined ? bodyStdin : (input || '');

    if (typeof language !== 'string' || !language.trim()) {
        return res.status(400).json({
            success: false,
            error: 'Language is required.',
            stdout: '',
            stderr: 'Language is required.',
            compile_output: '',
            exit_code: 1,
            status: 'Bad Request',
            code: 1
        });
    }

    if (typeof code !== 'string' || !code.trim()) {
        return res.status(400).json({
            success: false,
            error: 'Source code is required and cannot be empty.',
            stdout: '',
            stderr: 'Source code is required and cannot be empty.',
            compile_output: '',
            exit_code: 1,
            status: 'Bad Request',
            code: 1
        });
    }

    if (Buffer.byteLength(code, 'utf8') > MAX_CODE_BYTES) {
        return res.status(413).json({
            success: false,
            error: 'Source code exceeds the maximum allowed size of 5 MB.',
            stdout: '',
            stderr: 'Source code exceeds the maximum allowed size of 5 MB.',
            compile_output: '',
            exit_code: 1,
            status: 'Payload Too Large',
            code: 1
        });
    }

    try {
        const result = await executionManager.executeHttp(language, code, typeof stdin === 'string' ? stdin : String(stdin || ''));
        console.log(`[execute] lang=${language} exit=${result.exit_code} status="${result.status}" time=${result.execution_time || 'n/a'}s`);
        return res.status(200).json({
            success: result.success,
            stdout: result.stdout || '',
            stderr: result.stderr || '',
            compile_output: result.compile_output || '',
            exit_code: result.exit_code,
            status: result.status,
            execution_time: result.execution_time,
            memory: result.memory,
            error: result.error,
            output: result.output || '',
            code: result.exit_code,
            signal: null
        });
    } catch (err) {
        console.error(`[execute] API error [${language}]:`, err);
        return res.status(500).json({
            success: false,
            stdout: '',
            stderr: err.message,
            compile_output: '',
            exit_code: 1,
            status: 'Internal Server Error',
            execution_time: null,
            memory: null,
            error: err.message,
            output: `Execution error: ${err.message}`,
            code: 1,
            signal: null
        });
    }
});

module.exports = router;
