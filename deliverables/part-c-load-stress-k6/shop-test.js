import http from 'k6/http';
import { check, sleep } from 'k6';

const BASE = 'http://localhost:3000';

const profiles = {
  smoke: [{ duration: '30s', target: 1 }],
  load: [
    { duration: '30s', target: 20 },
    { duration: '1m', target: 20 },
    { duration: '15s', target: 0 },
  ],
  stress: [
    { duration: '30s', target: 50 },
    { duration: '30s', target: 100 },
    { duration: '30s', target: 200 },
    { duration: '30s', target: 0 },
  ],
  // C3: spike profile - rises from 5 to 150 users within 10 seconds, then falls back
  spike: [
    { duration: '20s', target: 5 },    // baseline
    { duration: '10s', target: 150 },  // sudden surge
    { duration: '30s', target: 150 },  // hold the spike
    { duration: '10s', target: 5 },    // drop back
    { duration: '40s', target: 5 },    // recovery observation window
    { duration: '5s', target: 0 },
  ],
};

export const options = {
  stages: profiles[__ENV.PROFILE || 'smoke'],
  thresholds: {
    http_req_failed: ['rate<0.01'],
    http_req_duration: ['p(95)<500'],
    checks: ['rate>0.99'],
  },
};

export default function () {
  const home = http.get(`${BASE}/`);
  check(home, { 'home returns 200': (r) => r.status === 200 });

  const search = http.get(`${BASE}/rest/products/search?q=apple`);
  check(search, {
    'search returns 200': (r) => r.status === 200,
    'search has results': (r) => r.status === 200 && r.json('data').length > 0,
  });
  sleep(1);
}
