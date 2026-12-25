import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
delete process.env.GROQ_API_KEY;
const { server } = await import('../server.js');
const { demoResponse } = await import('../api/chat.js');
let base;
before(async () => { await new Promise(resolve => server.listen(0,'127.0.0.1',resolve)); base='http://127.0.0.1:'+server.address().port; });
after(() => new Promise(resolve=>server.close(resolve)));
test('serves the public interface and split assets; excludes source and environment', async () => {
  for (const p of ['/','/assets/css/style.css','/assets/js/app.js']) assert.equal((await fetch(base+p)).status,200,p);
  for (const p of ['/.env','/server.js','/package.json','/api/chat.js']) assert.equal((await fetch(base+p)).status,404,p);
});
test('local no-key mode and API respond without external services', async () => {
  assert.equal((await (await fetch(base+'/api/status')).json()).mode,'demo');
  const response=await fetch(base+'/api/chat',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({prompt:'Greet in English'})});
  assert.equal(response.status,200);const r=await response.json();assert.equal(r.demo,true);assert.match(JSON.parse(r.text).reply,/demo mode/);
});
test('demo replies in Hindi and summaries never claim real conversion', () => {
  assert.match(demoResponse('Speak ONLY in Hindi').reply,/डेमो/);
  const summary=demoResponse('Analyze this sales call transcript in English');
  assert.equal(summary.status,'Follow-up Required');assert.equal(summary.score,0);
});
test('rejects wrong method, invalid JSON and invalid prompt', async () => {
  assert.equal((await fetch(base+'/api/chat')).status,405);
  for(const body of ['not json','{"prompt":""}']) assert.equal((await fetch(base+'/api/chat',{method:'POST',headers:{'content-type':'application/json'},body})).status,400);
});
