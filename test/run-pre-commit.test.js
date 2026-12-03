'use strict';

/**
 * runPreCommit 单测：日志提示文案与返回语义（不依赖真实 python / pre-commit）。
 *
 * 通过注入 runner 模拟 pre-commit 进程结果，覆盖三条路径：
 *   1. 钩子安装 / 环境失败 → failureType=install
 *   2. 钩子检出告警 → failureType=check
 *   3. 全部通过 → 成功返回
 * 三类路径的提示都须指向 README「更多文档」章节。
 */

const assert = require('assert');
const { test } = require('node:test');

const { runPreCommit } = require('../src/index');

const MORE_DOCS_HINT = '请查阅项目 README 的「更多文档」章节';

/** 捕获 console.log 输出后执行 fn，返回 { logs, result }；异常时同样恢复 console。 */
async function capture(fn) {
  const logs = [];
  const origLog = console.log;
  console.log = (...args) => {
    logs.push(args.join(' '));
  };
  try {
    const result = await fn();
    return { logs, result };
  } finally {
    console.log = origLog;
  }
}

test('runPreCommit：钩子安装/环境失败时提示查阅 README 更多文档章节', async () => {
  const { logs, result } = await capture(() =>
    runPreCommit({ type: 'file', files: ['a.py'] }, async () => ({ status: 1, error: undefined, output: '' }))
  );

  assert.strictEqual(result.failed, true);
  assert.strictEqual(result.failureType, 'install');
  assert.ok(logs.some((line) => line.includes(MORE_DOCS_HINT)));
});

test('runPreCommit：检查出告警时提示查阅 README 更多文档章节', async () => {
  const output = [
    'trailing-whitespace...................................................Failed',
    '- hook id: trailing-whitespace',
    '- exit code: 1'
  ].join('\n');
  const { logs, result } = await capture(() =>
    runPreCommit({ type: 'file', files: ['a.py'] }, async () => ({ status: 1, error: undefined, output }))
  );

  assert.strictEqual(result.failed, true);
  assert.strictEqual(result.failureType, 'check');
  assert.ok(logs.some((line) => line.includes('pre-commit run --files a.py')));
  assert.ok(logs.some((line) => line.includes(MORE_DOCS_HINT)));
});

test('runPreCommit：检查通过时提示查阅 README 更多文档章节', async () => {
  const { logs, result } = await capture(() =>
    runPreCommit({ type: 'file', files: ['a.py'] }, async () => ({ status: 0, error: undefined, output: '' }))
  );

  assert.strictEqual(result.failed, false);
  assert.strictEqual(result.failureType, 'none');
  assert.ok(logs.some((line) => line.includes('[OK] pre-commit 检查通过')));
  assert.ok(logs.some((line) => line.includes(MORE_DOCS_HINT)));
});
