#!/bin/bash
# ── GCP Auto-Shutdown Script ──
# วางไฟล์นี้บนเครื่อง GCP Render Server: /opt/auto-shutdown.sh
# แล้วตั้ง cron: */2 * * * * /opt/auto-shutdown.sh >> /var/log/auto-shutdown.log 2>&1
#
# ทำงาน: เช็ค render queue ทุก 2 นาที
#   - ถ้ามีงาน active/waiting → reset timer (ไม่ปิด)
#   - ถ้าไม่มีงานนาน 8 นาทีติดต่อกัน → ปิดเครื่องอัตโนมัติ
#   - Safety net ป้องกันลืมปิดเครื่อง (ประหยัดค่า GCP)

RENDER_SERVER="http://localhost:3001"
IDLE_FILE="/tmp/render-idle-since"
MAX_IDLE_MINUTES=8

# Check if render server is running
if ! curl -s --max-time 5 "${RENDER_SERVER}/health" > /dev/null 2>&1; then
    echo "$(date): Render server not running, skip check"
    rm -f "$IDLE_FILE"
    exit 0
fi

# Check queue status via /queue-status endpoint (returns {"busy":N,"idle":true/false})
QUEUE_RESPONSE=$(curl -s --max-time 5 "${RENDER_SERVER}/queue-status" 2>/dev/null)
BUSY_COUNT=$(echo "$QUEUE_RESPONSE" | grep -oP '"busy"\s*:\s*\K[0-9]+' || echo "-1")

# If we couldn't parse the response, skip this check (don't shutdown on error)
if [ "$BUSY_COUNT" = "-1" ]; then
    echo "$(date): Could not reach /queue-status, skip check"
    exit 0
fi

if [ "$BUSY_COUNT" -gt 0 ]; then
    # Has active/waiting jobs — reset idle timer
    rm -f "$IDLE_FILE"
    echo "$(date): ${BUSY_COUNT} jobs in queue, server busy"
    exit 0
fi

# No active jobs — track idle time
if [ ! -f "$IDLE_FILE" ]; then
    date +%s > "$IDLE_FILE"
    echo "$(date): Queue empty, starting idle timer"
    exit 0
fi

IDLE_SINCE=$(cat "$IDLE_FILE")
NOW=$(date +%s)
IDLE_SECONDS=$((NOW - IDLE_SINCE))
IDLE_MINUTES=$((IDLE_SECONDS / 60))

echo "$(date): Idle for ${IDLE_MINUTES} minutes (max: ${MAX_IDLE_MINUTES})"

if [ "$IDLE_MINUTES" -ge "$MAX_IDLE_MINUTES" ]; then
    echo "$(date): IDLE TIMEOUT — shutting down server"
    rm -f "$IDLE_FILE"
    sudo shutdown -h now
fi
