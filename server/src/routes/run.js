import { Router } from 'express';
import Record from '../models/Record.js';
import { requireAuth } from '../middleware/auth.js';
import { HttpError, asyncHandler } from '../utils/httpError.js';
import { isRunnerConfigured, runCode } from '../services/judge0.js';
import { sha256 } from '../utils/helpers.js';

const router = Router();
router.use(requireAuth);

// Simple per-user rate limit: 20 runs per minute
const recentRuns = new Map();
function checkRate(userId) {
  const now = Date.now();
  const list = (recentRuns.get(userId) || []).filter((t) => now - t < 60000);
  if (list.length >= 20) throw new HttpError(429, 'Too many runs. Wait a minute and try again');
  list.push(now);
  recentRuns.set(userId, list);
}

// GET /api/run/status – is the code runner set up?
router.get('/status', (_req, res) => res.json({ configured: isRunnerConfigured() }));

// POST /api/run  { recordId, language, code, stdin }
// Runs the code; if it runs successfully, the output is saved on the record as "Verified".
router.post(
  '/',
  asyncHandler(async (req, res) => {
    if (!isRunnerConfigured()) {
      throw new HttpError(503, 'The code runner is not set up yet. Type your output in manually for now.');
    }
    const { recordId, language, code = '', stdin = '' } = req.body;
    if (!code.trim()) throw new HttpError(400, 'Write some code first');
    if (code.length > 100000) throw new HttpError(400, 'Code is too long');

    let record = null;
    if (recordId) {
      record = await Record.findById(recordId);
      if (!record || !record.student.equals(req.user._id)) throw new HttpError(404, 'Record not found');
      if (!['draft', 'changes_requested'].includes(record.status)) {
        throw new HttpError(400, 'This record is already submitted');
      }
    }

    checkRate(req.user._id.toString());
    const result = await runCode({ language: language || record?.language || 'c', code, stdin });

    if (record) {
      record.language = language || record.language;
      record.code = code;
      record.stdin = stdin;
      if (result.statusId === 3) {
        record.output = result.stdout;
        record.outputSource = 'executed';
        record.verifiedRun = {
          at: new Date(),
          codeHash: sha256(code),
          stdinHash: sha256(stdin),
          timeSec: result.timeSec,
          status: result.status,
        };
      }
      await record.save();
    }

    res.json({
      result,
      record: record ? { output: record.output, outputSource: record.outputSource, verifiedRun: record.verifiedRun } : null,
    });
  })
);

export default router;
