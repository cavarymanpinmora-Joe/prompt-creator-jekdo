#!/bin/bash
# ── GCP Auto-Shutdown Script ──
# วางไฟล์นี้บนเครื่อง GCP Render Server: /opt/auto-shutdown.sh
# แล้วตั้ง cron: */5 * * * * /opt/auto-shutdown.sh
#
# ทำงาน: เช็ค render server ทุก 5 นาที
#   - ถ้าไม่มีงาน active นาน 15 นาทีติดต่อกัน → ปิดเครื่องอัตโนมัติ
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

# Check for active jobs
ACTIVE_JOBS=$(curl -s --max-time 5 "${RENDER_SERVER}/status" 2>/dev/null | grep -c '"active"\|"waiting"\|"uploading"' || echo "0")

if [ "$ACTIVE_JOBS" -gt 0 ]; then
    # Has active jobs — reset idle timer
    rm -f "$IDLE_FILE"
    echo "$(date): ${ACTIVE_JOBS} active jobs, server busy"
    exit 0
fi

# No active jobs — track idle time
if [ ! -f "$IDLE_FILE" ]; then
    date +%s > "$IDLE_FILE"
    echo "$(date): No active jobs, starting idle timer"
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
