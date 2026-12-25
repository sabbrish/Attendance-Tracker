
// =====================================
// NEON ATTENDANCE GRAPH - UI.JS
// =====================================

// Sample attendance data
// Replace this with your actual database data
const attendanceData = [
    { date: "Dec 01", status: "present" },
    { date: "Dec 02", status: "present" },
    { date: "Dec 03", status: "absent" },
    { date: "Dec 04", status: "present" },
    { date: "Dec 05", status: "present" },
    { date: "Dec 06", status: "absent" },
    { date: "Dec 07", status: "present" },
    { date: "Dec 08", status: "present" },
    { date: "Dec 09", status: "absent" },
    { date: "Dec 10", status: "present" },
    { date: "Dec 11", status: "present" },
    { date: "Dec 12", status: "present" }
];

// Inject UI
const graphStyle = document.createElement("style");

graphStyle.textContent = `
.attendance-neon {
    background: #020604;
    border: 1px solid #174326;
    border-radius: 16px;
    padding: 24px;
    color: white;
    box-shadow: 0 0 25px #00ff5510;
    width: 100%;
    box-sizing: border-box;
}

.attendance-neon h2 {
    font-size: 21px;
    margin: 0 0 7px;
}

.attendance-neon .subtitle {
    color: #82958a;
    font-size: 13px;
}

.attendance-neon .chart-area {
    position: relative;
    height: 320px;
    margin-top: 20px;
    background: #000;
}

.attendance-neon canvas {
    width: 100%;
    height: 100%;
    display: block;
    cursor: crosshair;
    touch-action: pan-y;
}

.attendance-neon .chart-tooltip {
    display: none;
    position: absolute;
    z-index: 5;
    pointer-events: none;
    background: #07170c;
    border: 1px solid #00ff55;
    border-radius: 8px;
    padding: 12px;
    font-size: 12px;
    line-height: 1.8;
    box-shadow: 0 0 20px #00ff5550;
}

.attendance-neon .chart-stats {
    display: grid;
    grid-template-columns: repeat(3,1fr);
    gap: 12px;
    margin-top: 20px;
}

.attendance-neon .stat {
    background: #09150d;
    padding: 14px;
    border: 1px solid #183d23;
    border-radius: 10px;
}

.attendance-neon .stat span {
    color: #8ca494;
    font-size: 12px;
}

.attendance-neon .stat strong {
    display: block;
    margin-top: 8px;
    font-size: 22px;
}

@media(max-width:600px) {
    .attendance-neon { padding: 14px; }
    .attendance-neon .chart-area { height: 240px; }
    .attendance-neon .chart-stats { gap: 6px; }
    .attendance-neon .stat { padding: 9px; }
    .attendance-neon .stat strong { font-size: 17px; }
}
`;

document.head.appendChild(graphStyle);

// Create graph container
const graphUI = document.createElement("section");
graphUI.className = "attendance-neon";

graphUI.innerHTML = `
    <h2>Attendance Analytics</h2>
    <div class="subtitle">Live attendance performance overview</div>

    <div style="display:flex;gap:18px;margin-top:15px;font-size:12px">
        <span style="color:#00ff55">● Present</span>
        <span style="color:#ff3030">● Absent</span>
    </div>

    <div class="chart-area">
        <canvas id="neonAttendanceCanvas"></canvas>
        <div class="chart-tooltip" id="neonTooltip"></div>
    </div>

    <div class="chart-stats">
        <div class="stat">
            <span>Present</span>
            <strong style="color:#00ff55" id="neonPresent">0</strong>
        </div>
        <div class="stat">
            <span>Absent</span>
            <strong style="color:#ff3030" id="neonAbsent">0</strong>
        </div>
        <div class="stat">
            <span>Attendance</span>
            <strong style="color:#00ff55" id="neonPercentage">0%</strong>
        </div>
    </div>
`;

// Change this selector to your dashboard graph section
const graphParent =
    document.querySelector("#attendanceGraphContainer") ||
    document.querySelector(".dashboard") ||
    document.body;

graphParent.appendChild(graphUI);

const canvas = graphUI.querySelector("canvas");
const ctx = canvas.getContext("2d");
const tooltip = graphUI.querySelector(".chart-tooltip");

let graphPoints = [];
let activePoint = -1;

function drawAttendanceGraph() {

    const rect = canvas.getBoundingClientRect();
    const W = rect.width;
    const H = rect.height;
    if (!W || !H) return;

    const dpr = window.devicePixelRatio || 1;

    canvas.width = W * dpr;
    canvas.height = H * dpr;

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);

    const left = 40;
    const right = 20;
    const top = 20;
    const bottom = 35;

    const graphW = W - left - right;
    const graphH = H - top - bottom;
    const baseY = H - bottom;

    // Background
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, W, H);

    // Neon grid
    ctx.strokeStyle = "#174526";
    ctx.lineWidth = 0.7;

    for (let i = 0; i <= 8; i++) {
        const y = top + graphH * i / 8;
        ctx.beginPath();
        ctx.moveTo(left, y);
        ctx.lineTo(W - right, y);
        ctx.stroke();
    }

    for (let i = 0; i <= 12; i++) {
        const x = left + graphW * i / 12;
        ctx.beginPath();
        ctx.moveTo(x, top);
        ctx.lineTo(x, baseY);
        ctx.stroke();
    }

    // Generate graph points
    graphPoints = attendanceData.map((item, i) => ({
        ...item,
        x: left + (attendanceData.length > 1
            ? graphW * i / (attendanceData.length - 1)
            : graphW / 2),
        y: item.status.toLowerCase() === "present"
            ? top + graphH * 0.18
            : top + graphH * 0.85
    }));

    // Draw colored graph areas
    for (let i = 0; i < graphPoints.length - 1; i++) {

        const p1 = graphPoints[i];
        const p2 = graphPoints[i + 1];

        const color = p1.status === "present"
            ? "#00ff45"
            : "#ff3030";

        const gradient = ctx.createLinearGradient(
            0, top, 0, baseY
        );

        gradient.addColorStop(0, color + "70");
        gradient.addColorStop(1, color + "00");

        ctx.beginPath();
        ctx.moveTo(p1.x, baseY);
        ctx.lineTo(p1.x, p1.y);
        ctx.lineTo(p2.x, p2.y);
        ctx.lineTo(p2.x, baseY);
        ctx.closePath();

        ctx.fillStyle = gradient;
        ctx.fill();

        // Glowing line
        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y);
        ctx.lineTo(p2.x, p2.y);

        ctx.strokeStyle = color;
        ctx.lineWidth = 2.5;
        ctx.shadowColor = color;
        ctx.shadowBlur = 18;
        ctx.stroke();
        ctx.shadowBlur = 0;
    }

    // Draw points
    graphPoints.forEach((p, i) => {

        const color = p.status === "present"
            ? "#00ff45"
            : "#ff3030";

        ctx.beginPath();
        ctx.arc(p.x, p.y, activePoint === i ? 7 : 4, 0, Math.PI * 2);

        ctx.fillStyle = color;
        ctx.shadowColor = color;
        ctx.shadowBlur = 15;
        ctx.fill();
        ctx.shadowBlur = 0;
    });

    // Cursor vertical line
    if (activePoint !== -1) {
        const p = graphPoints[activePoint];

        ctx.beginPath();
        ctx.moveTo(p.x, top);
        ctx.lineTo(p.x, baseY);

        ctx.strokeStyle = "#ffffff88";
        ctx.setLineDash([4, 5]);
        ctx.stroke();
        ctx.setLineDash([]);
    }

    // Labels
    ctx.font = "10px Arial";
    ctx.fillStyle = "#00ff55";
    ctx.fillText("PRESENT", 3, top + 5);

    ctx.fillStyle = "#ff3030";
    ctx.fillText("ABSENT", 3, baseY - 3);

    ctx.textAlign = "center";
    ctx.fillStyle = "#82958a";

    graphPoints.forEach((p, i) => {
        if (i % 2 === 0) {
            ctx.fillText(p.date, p.x, H - 10);
        }
    });

    ctx.textAlign = "left";

    updateAttendanceStats();
}

// Update summary
function updateAttendanceStats() {

    const present = attendanceData.filter(
        x => x.status.toLowerCase() === "present"
    ).length;

    const absent = attendanceData.length - present;

    const percent = attendanceData.length
        ? Math.round(present / attendanceData.length * 100)
        : 0;

    graphUI.querySelector("#neonPresent").textContent = present;
    graphUI.querySelector("#neonAbsent").textContent = absent;
    graphUI.querySelector("#neonPercentage").textContent = percent + "%";
}

// Mouse and touch cursor interaction
function moveGraphCursor(e) {

    const rect = canvas.getBoundingClientRect();
    const mouseX = e.clientX - rect.left;

    let closest = -1;
    let minDistance = Infinity;

    graphPoints.forEach((p, i) => {

        const distance = Math.abs(p.x - mouseX);

        if (distance < minDistance) {
            minDistance = distance;
            closest = i;
        }
    });

    if (closest !== -1 && minDistance < 40) {

        activePoint = closest;

        const p = graphPoints[closest];

        const color = p.status === "present"
            ? "#00ff55"
            : "#ff3030";

        tooltip.style.display = "block";
        tooltip.style.borderColor = color;

        tooltip.innerHTML = `
            <strong>${p.date}</strong><br>
            Status:
            <span style="color:${color}">
                ${p.status.toUpperCase()}
            </span><br>
            Attendance:
            ${p.status === "present" ? "100%" : "0%"}
        `;

        tooltip.style.left =
            Math.max(5, Math.min(p.x + 12, rect.width - 145)) + "px";

        tooltip.style.top =
            Math.max(5, p.y - 85) + "px";

    } else {
        activePoint = -1;
        tooltip.style.display = "none";
    }

    drawAttendanceGraph();
}

canvas.addEventListener("pointermove", moveGraphCursor);

canvas.addEventListener("pointerleave", () => {
    activePoint = -1;
    tooltip.style.display = "none";
    drawAttendanceGraph();
});

// Redraw when browser resizes
const graphObserver = new ResizeObserver(drawAttendanceGraph);
graphObserver.observe(canvas.parentElement);

// Initial render
drawAttendanceGraph();

console.log("Neon Attendance Graph Loaded Successfully!");
