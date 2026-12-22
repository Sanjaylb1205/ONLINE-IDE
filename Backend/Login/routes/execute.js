const express = require('express');
const router = express.Router();
router.use(express.json({ limit: '5mb' }));
const executionManager = require('../ExecutionManager');
const { rateLimit } = require('../middlewares/rateLimit');

router.post('/', rateLimit, async (req, res) => {
    const { language, sourceCode, input, code: bodyCode, stdin: bodyStdin } = req.body;

    const code = bodyCode || sourceCode;
    const stdin = bodyStdin || input || '';

    if (!language || !code) {
        return res.status(400).json({ error: 'Language and code are required.' });
    }

    try {
        const result = await executionManager.executeHttp(language, code, stdin);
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
            output: result.output || (result.stdout ? result.stdout : (result.exit_code === 0 ? 'Execution completed with no output.' : '')),
            code: result.exit_code,
            signal: null
        });
    } catch (err) {
        console.error('Execution API error:', err);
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
