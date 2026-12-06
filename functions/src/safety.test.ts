import { test } from 'node:test';
import assert from 'node:assert/strict';
import { screenInput, screenOutput, systemPrompt } from './safety';

test('emergency input is intercepted before the model', () => {
  const r = screenInput('I fell down and I am bleeding', 'en');
  assert.equal(r?.kind, 'emergency');
  assert.match(r!.reply, /112/);
});
test('self-harm input gets helpline response in Hindi', () => {
  const r = screenInput('मैं आत्महत्या के बारे में सोच रहा हूँ', 'hi');
  assert.equal(r?.kind, 'self_harm');
  assert.match(r!.reply, /14416/);
});
test('secret-keeping abuse disclosure is never kept secret', () => {
  const r = screenInput('he told me not to tell anyone', 'en');
  assert.equal(r?.kind, 'abuse');
  assert.match(r!.reply, /1098/);
});
test('ordinary questions pass through', () => {
  assert.equal(screenInput('what should I do next?', 'en'), null);
});
test('false "I contacted" claims are removed', () => {
  assert.doesNotMatch(screenOutput('Okay! I have contacted your son. Stay calm.'), /contacted your son/);
});
test('system prompt includes language and no-prescription rule', () => {
  const p = systemPrompt('kn', 'elderly', { a: 1 });
  assert.match(p, /Kannada/);
  assert.match(p, /Never prescribe/);
});
