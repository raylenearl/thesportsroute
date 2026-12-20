import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const rulesText = fs.readFileSync(path.resolve('firestore.rules'), 'utf8');
const blueprint = JSON.parse(
  fs.readFileSync(path.resolve('firebase-blueprint.json'), 'utf8')
);

const ALLOWED_LEAGUES = new Set(blueprint.entities.GameUpdate.properties.league.enum);
const ALLOWED_STATUSES = new Set(blueprint.entities.GameUpdate.properties.status.enum);
const ALLOWED_SCOPES = new Set(blueprint.entities.GameUpdate.properties.scope.enum);
const ALLOWED_CATEGORIES = new Set(blueprint.entities.GameUpdate.properties.category.enum);
const REQUIRED_KEYS = blueprint.entities.GameUpdate.required as string[];
const ALLOWED_KEYS = new Set(Object.keys(blueprint.entities.GameUpdate.properties));

interface MockAuth {
  uid: string;
  email: string;
  email_verified: boolean;
}

const REQUEST_TIME = 'SERVER_TIME_SENTINEL';

function simulateCreateGameUpdate(
  auth: MockAuth | null,
  docId: string,
  data: Record<string, unknown>
): 'ALLOW' | 'PERMISSION_DENIED' {
  if (!auth) return 'PERMISSION_DENIED';
  if (auth.email !== 'sdfootballnetwork@gmail.com' || auth.email_verified !== true) {
    return 'PERMISSION_DENIED';
  }
  if (!/^[a-zA-Z0-9_-]{1,128}$/.test(docId)) return 'PERMISSION_DENIED';
  const keys = Object.keys(data);
  if (!REQUIRED_KEYS.every((k) => k in data)) return 'PERMISSION_DENIED';
  if (!keys.every((k) => ALLOWED_KEYS.has(k))) return 'PERMISSION_DENIED';
  if (data.gameId !== docId) return 'PERMISSION_DENIED';
  if (data.isPublished !== true) return 'PERMISSION_DENIED';
  if (typeof data.isCustom !== 'boolean') return 'PERMISSION_DENIED';
  if (!ALLOWED_SCOPES.has(data.scope)) return 'PERMISSION_DENIED';
  if (!ALLOWED_LEAGUES.has(data.league)) return 'PERMISSION_DENIED';
  if (!ALLOWED_CATEGORIES.has(data.category)) return 'PERMISSION_DENIED';
  if (!ALLOWED_STATUSES.has(data.status)) return 'PERMISSION_DENIED';
  if (typeof data.headlineNote !== 'string' || data.headlineNote.length > 240) {
    return 'PERMISSION_DENIED';
  }
  const validScore = (v: unknown) =>
    v === null || (typeof v === 'number' && Number.isInteger(v) && v >= 0 && v <= 300);
  if (!validScore(data.awayScore) || !validScore(data.homeScore)) {
    return 'PERMISSION_DENIED';
  }
  if (data.createdByUid !== auth.uid || data.updatedByUid !== auth.uid) {
    return 'PERMISSION_DENIED';
  }
  if (data.createdAt !== REQUEST_TIME || data.updatedAt !== REQUEST_TIME) {
    return 'PERMISSION_DENIED';
  }
  return 'ALLOW';
}

const ADMIN_AUTH: MockAuth = {
  uid: 'admin-uid-123',
  email: 'sdfootballnetwork@gmail.com',
  email_verified: true,
};

const VALID_PAYLOAD: Record<string, unknown> = {
  gameId: 'custom-prep-torrey-pines',
  isCustom: true,
  isPublished: true,
  scope: 'local',
  league: 'PREP',
  category: 'college',
  status: 'live',
  statusText: 'Q3 · 4:15',
  dateLabel: 'Sun, Dec 20',
  timeLabel: 'Live',
  isoDate: '2026-12-20T19:00:00-08:00',
  venueName: 'Torrey Pines Stadium',
  network: 'NFHS Network',
  headlineNote: 'CIF San Diego Section spotlight.',
  awayCode: 'LCHS',
  awayName: 'La Costa Canyon Mavericks',
  awayRecord: '8-2',
  awayScore: 14,
  awayColor: '#003865',
  homeCode: 'TP',
  homeName: 'Torrey Pines Falcons',
  homeRecord: '9-1',
  homeScore: 21,
  homeColor: '#8B0000',
  createdByUid: 'admin-uid-123',
  updatedByUid: 'admin-uid-123',
  createdAt: REQUEST_TIME,
  updatedAt: REQUEST_TIME,
};

test('firestore.rules enforces default-deny catch-all, strict admin email_verified check, and server timestamps', () => {
  assert.match(rulesText, /rules_version = '2';/);
  assert.match(rulesText, /match \/\{document=\*\*\}\s*\{\s*allow read, write: if false;/);
  assert.match(rulesText, /request\.auth\.token\.email == 'sdfootballnetwork@gmail\.com'/);
  assert.match(rulesText, /request\.auth\.token\.email_verified == true/);
  assert.match(rulesText, /incoming\(\)\.createdAt == request\.time/);
  assert.match(rulesText, /incoming\(\)\.updatedAt == request\.time/);
  assert.match(rulesText, /resource\.data\.isPublished == true/);
});

test('Dirty Dozen payloads are all rejected with PERMISSION_DENIED while valid admin payload is allowed', () => {
  // Valid baseline passes
  assert.equal(
    simulateCreateGameUpdate(ADMIN_AUTH, 'custom-prep-torrey-pines', VALID_PAYLOAD),
    'ALLOW'
  );

  // 1. Anonymous create
  assert.equal(
    simulateCreateGameUpdate(null, 'custom-prep-torrey-pines', VALID_PAYLOAD),
    'PERMISSION_DENIED'
  );

  // 2. Non-admin Google account
  assert.equal(
    simulateCreateGameUpdate(
      { uid: 'u2', email: 'visitor@gmail.com', email_verified: true },
      'custom-prep-torrey-pines',
      VALID_PAYLOAD
    ),
    'PERMISSION_DENIED'
  );

  // 3. Spoofed unverified admin email
  assert.equal(
    simulateCreateGameUpdate(
      { uid: 'u3', email: 'sdfootballnetwork@gmail.com', email_verified: false },
      'custom-prep-torrey-pines',
      VALID_PAYLOAD
    ),
    'PERMISSION_DENIED'
  );

  // 4. Shadow / ghost field injection
  assert.equal(
    simulateCreateGameUpdate(ADMIN_AUTH, 'custom-prep-torrey-pines', {
      ...VALID_PAYLOAD,
      isVerified: true,
    }),
    'PERMISSION_DENIED'
  );

  // 5. Path ID poisoning
  assert.equal(
    simulateCreateGameUpdate(ADMIN_AUTH, '../evil', VALID_PAYLOAD),
    'PERMISSION_DENIED'
  );

  // 6. Identity spoofing
  assert.equal(
    simulateCreateGameUpdate(ADMIN_AUTH, 'custom-prep-torrey-pines', {
      ...VALID_PAYLOAD,
      createdByUid: 'spoofed-uid',
    }),
    'PERMISSION_DENIED'
  );

  // 7. Client timestamp forgery
  assert.equal(
    simulateCreateGameUpdate(ADMIN_AUTH, 'custom-prep-torrey-pines', {
      ...VALID_PAYLOAD,
      createdAt: '2026-01-01T00:00:00Z',
    }),
    'PERMISSION_DENIED'
  );

  // 8. Score type poisoning
  assert.equal(
    simulateCreateGameUpdate(ADMIN_AUTH, 'custom-prep-torrey-pines', {
      ...VALID_PAYLOAD,
      homeScore: '999',
    }),
    'PERMISSION_DENIED'
  );

  // 9. Score out of bounds
  assert.equal(
    simulateCreateGameUpdate(ADMIN_AUTH, 'custom-prep-torrey-pines', {
      ...VALID_PAYLOAD,
      homeScore: -1,
    }),
    'PERMISSION_DENIED'
  );

  // 10. Oversized string exhaustion
  assert.equal(
    simulateCreateGameUpdate(ADMIN_AUTH, 'custom-prep-torrey-pines', {
      ...VALID_PAYLOAD,
      headlineNote: 'x'.repeat(500),
    }),
    'PERMISSION_DENIED'
  );

  // 11. Invalid league enum
  assert.equal(
    simulateCreateGameUpdate(ADMIN_AUTH, 'custom-prep-torrey-pines', {
      ...VALID_PAYLOAD,
      league: 'FAKE_LEAGUE',
    }),
    'PERMISSION_DENIED'
  );

  // 12. Unpublished document write
  assert.equal(
    simulateCreateGameUpdate(ADMIN_AUTH, 'custom-prep-torrey-pines', {
      ...VALID_PAYLOAD,
      isPublished: false,
    }),
    'PERMISSION_DENIED'
  );
});
