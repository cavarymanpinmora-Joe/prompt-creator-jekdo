# Phase 2: B-ROLL Memory System (Supabase)

## เป้าหมาย
ป้องกัน B-ROLL ซ้ำข้ามคลิป โดยเก็บ keyword ของ setting/object ที่ใช้ไปแล้ว
แล้ว inject เป็น exclusion list ใน system prompt ก่อนสร้างสคริปต์ครั้งถัดไป

---

## สิ่งที่ต้องทำ (เรียงตามลำดับ)

### Step 1 — สร้าง Supabase Table

ไปที่ Supabase Dashboard → SQL Editor → รัน:

```sql
create table broll_history (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users(id) on delete cascade not null,
  keywords text[] not null,
  script_title text,
  created_at timestamptz default now()
);

-- Index สำหรับ query เร็ว
create index broll_history_user_id_idx on broll_history(user_id);
create index broll_history_created_at_idx on broll_history(created_at);

-- RLS: user เห็นแค่ข้อมูลตัวเอง
alter table broll_history enable row level security;

create policy "Users can read own broll history"
  on broll_history for select
  using (auth.uid() = user_id);

create policy "Users can insert own broll history"
  on broll_history for insert
  with check (auth.uid() = user_id);
```

---

### Step 2 — สร้าง API Route

สร้างไฟล์: `studio-web/src/app/api/broll-history/route.ts`

```typescript
import { createClient } from '@/lib/supabase/server';
import { NextRequest, NextResponse } from 'next/server';

// GET: ดึง keywords ที่ใช้ไปใน 30 วันล่าสุด
export async function GET() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ keywords: [] });

  const since = new Date();
  since.setDate(since.getDate() - 30);

  const { data } = await supabase
    .from('broll_history')
    .select('keywords')
    .eq('user_id', user.id)
    .gte('created_at', since.toISOString());

  const allKeywords = [...new Set((data ?? []).flatMap(r => r.keywords))];
  return NextResponse.json({ keywords: allKeywords });
}

// POST: บันทึก keywords หลังสร้างสคริปต์
export async function POST(req: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { keywords, script_title } = await req.json();
  if (!keywords?.length) return NextResponse.json({ ok: true });

  await supabase.from('broll_history').insert({
    user_id: user.id,
    keywords,
    script_title: script_title ?? null,
  });

  return NextResponse.json({ ok: true });
}
```

---

### Step 3 — สร้าง Helper Function: Parse B-ROLL Keywords

ใส่ใน `studio-web/src/lib/broll-utils.ts` (สร้างไฟล์ใหม่):

```typescript
// ดึง keyword หลักจาก B-ROLL descriptions ใน script
export function extractBrollKeywords(scriptText: string): string[] {
  const matches = scriptText.match(/\[B-ROLL:([^\]]+)\]/gi) ?? [];
  const keywords = new Set<string>();

  // keyword list ที่ต้องการ track
  const TRACK_TERMS = [
    'boardroom', 'corridor', 'chess', 'monitor', 'desk', 'vault',
    'helipad', 'elevator', 'rooftop', 'server room', 'library',
    'war room', 'scroll', 'armor', 'throne', 'candle', 'sword',
    'gym', 'stadium', 'highway', 'bridge', 'alley', 'forest',
    'pendulum', 'hourglass', 'mirror', 'clock', 'match', 'scales',
    'marina', 'wine cellar', 'trading floor', 'parking garage',
    'lecture hall', 'watchtower', 'palace gate', 'battlefield',
    'jet interior', 'boxing gym', 'stairwell', 'canal',
  ];

  for (const match of matches) {
    const lower = match.toLowerCase();
    for (const term of TRACK_TERMS) {
      if (lower.includes(term)) keywords.add(term);
    }
  }

  return [...keywords];
}
```

---

### Step 4 — แก้ไข handleGenerate ใน studio/script/page.tsx

**ส่วนที่ต้องเพิ่ม ตอนต้นของ handleGenerate (ก่อน callAI):**

```typescript
// ดึง B-ROLL keywords ที่ใช้ไปใน 30 วันล่าสุด
let brollExclusionClause = '';
try {
  const res = await fetch('/api/broll-history');
  const { keywords } = await res.json();
  if (keywords.length > 0) {
    brollExclusionClause = `\n\n=== [B-ROLL EXCLUSION — 30 วันล่าสุด] ===\n` +
      `⚠️ ห้ามใช้ setting/object เหล่านี้ใน B-ROLL เด็ดขาด (เพิ่งใช้ไป):\n` +
      keywords.map((k: string) => `✗ ${k}`).join('\n') +
      `\n=== จบ B-ROLL EXCLUSION ===`;
  }
} catch { /* offline — skip exclusion */ }
```

**เพิ่ม exclusion clause เข้าใน userPrompt:**
```typescript
// ใน userPrompt string ให้ต่อท้ายด้วย:
${brollExclusionClause}
```

**ส่วนที่ต้องเพิ่ม หลัง setScriptText(result) สำเร็จ:**

```typescript
// บันทึก B-ROLL keywords ที่ใช้ในสคริปต์นี้
try {
  const { extractBrollKeywords } = await import('@/lib/broll-utils');
  const usedKeywords = extractBrollKeywords(result);
  if (usedKeywords.length > 0) {
    await fetch('/api/broll-history', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        keywords: usedKeywords,
        script_title: topicInput.slice(0, 100),
      }),
    });
  }
} catch { /* non-critical — skip */ }
```

---

### Step 5 — ทดสอบ

1. สร้างสคริปต์คลิปที่ 1 → เช็ค Supabase table ว่ามี keywords บันทึกหรือไม่
2. สร้างสคริปต์คลิปที่ 2 → เช็ค prompt ว่ามี B-ROLL EXCLUSION section ปรากฏหรือไม่
3. ตรวจสอบว่า B-ROLL ในคลิปที่ 2 ไม่ซ้ำ setting กับคลิปที่ 1

---

## Flow สรุป

```
กดสร้าง Script
      ↓
GET /api/broll-history  ← ดึง keywords 30 วันล่าสุด
      ↓
inject "B-ROLL EXCLUSION" เข้าใน userPrompt
      ↓
AI generate script (หลีกเลี่ยง setting ที่ระบุ)
      ↓
parse B-ROLL keywords จาก output
      ↓
POST /api/broll-history  ← บันทึก keywords ใหม่
```

---

## Notes

- **Rolling 30 วัน**: วันที่ 31+ keywords เก่าจะหายออกจาก exclusion list อัตโนมัติ
- **ไม่กระทบ performance**: query ง่าย index ครบ ใช้เวลา < 100ms
- **Supabase Free Plan**: รองรับ 10+ user ได้สบาย (ดูการวิเคราะห์ในแชท)
- **Graceful fail**: ถ้า fetch ล้มเหลว (offline/error) ระบบยังทำงานได้ปกติ แค่ไม่มี exclusion
- **ไม่ต้อง UI เพิ่ม**: ทุกอย่างทำงาน background อัตโนมัติ
