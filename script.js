
let employees = [];
let attendanceData = [];
let payrollData = [];

let attendanceChart = null;
let payrollChart = null;
let selectedEmployeeId = null;

const timeOffRequests = {};
const attendanceRecords = {};

async function loadData() {
  try {
    const [empRes, attRes, payRes] = await Promise.all([
      fetch("employee_info.json"),
      fetch("attendance.json"),
      fetch("payroll_data.json")
    ]);

    const empJSON = await empRes.json();
    const attJSON = await attRes.json();
    const payJSON = await payRes.json();

    employees = empJSON.employeeInformation;
    attendanceData = attJSON.attendanceAndLeave;
    payrollData = payJSON.payrollData;

    populateDepartments();
    renderEmployees();
    renderPayrollSnapshot();

  } catch (error) {
    console.error("Error loading JSON:", error);
  }
}

function loginUser() {
  const user = document.getElementById("username").value.trim();
  const pass = document.getElementById("password").value.trim();
  if (user === "admin" && pass === "1234") {
    localStorage.setItem("loggedIn", "true");
    window.location.href = "index.html";
  } else {
    document.getElementById("login-message").textContent = "Invalid login details.";
  }
}

function logout() {
  localStorage.removeItem("loggedIn");
  window.location.href = "login.html";
}

if (typeof window !== 'undefined' && window.location.pathname.includes("index.html")) {
  if (localStorage.getItem("loggedIn") !== "true") {
    window.location.href = "login.html";
  }
}

function populateDepartments() {
  const select = document.getElementById("deptFilter");
  if (!select) return;

  const depts = Array.from(new Set(employees.map(e => e.department))).sort();
  depts.forEach(d => {
    const opt = document.createElement("option");
    opt.value = d;
    opt.textContent = d;
    select.appendChild(opt);
  });
}

function renderEmployees() {
  const container = document.getElementById("employee-list");
  if (!container) return;

  const q = (document.getElementById("searchInput")?.value || "").toLowerCase();
  const dept = document.getElementById("deptFilter")?.value || "";

  const filtered = employees.filter(e => {
    return (e.name.toLowerCase().includes(q) || e.position.toLowerCase().includes(q)) &&
           (dept === "" || e.department === dept);
  });

  container.innerHTML = "";

  if (filtered.length === 0) {
    container.innerHTML = `<div class="small-muted p-3">No employees found.</div>`;
    return;
  }

  filtered.forEach(emp => {
    const a = document.createElement("a");
    a.className = "list-group-item list-group-item-action d-flex justify-content-between align-items-start";
    a.href = "#";
    a.innerHTML = `
      <div>
        <div class="fw-semibold">${emp.name}</div>
        <div class="employee-meta">${emp.position} • ${emp.department}</div>
      </div>
      <div class="text-end">
        <button class="btn btn-sm btn-outline-primary me-2" onclick="event.stopPropagation(); selectEmployee(${emp.employeeId})">View</button>
        <button class="btn btn-sm btn-outline-success" onclick="event.stopPropagation(); generatePayslip(${emp.employeeId})">Payslip</button>
      </div>
    `;
    a.addEventListener("click", (ev) => { ev.preventDefault(); selectEmployee(emp.employeeId); });
    container.appendChild(a);
  });
}

function selectEmployee(id) {
  selectedEmployeeId = id;

  const emp = employees.find(e => e.employeeId === id);
  const att = attendanceData.find(a => a.employeeId === id);
  const pay = payrollData.find(p => p.employeeId === id);

  document.getElementById("detail-name").textContent = emp.name;
  document.getElementById("detail-role").textContent = `${emp.position} • ${emp.department} • ${emp.contact}`;
  document.getElementById("generatePayslipBtn").disabled = false;


  const detailDiv = document.getElementById("detail-content");
  detailDiv.innerHTML = `
    <div class="row">
      <div class="col-md-6">
        <p><strong>Employee ID:</strong> ${emp.employeeId}</p>
        <p><strong>Salary (base):</strong> R${emp.salary.toLocaleString()}</p>
        <p><strong>Employment:</strong> ${emp.employmentHistory}</p>
      </div>
      <div class="col-md-6">
        <p><strong>Latest payroll:</strong> ${pay ? 'R' + pay.finalSalary.toLocaleString() : 'N/A'}</p>
        <p><strong>Hours worked:</strong> ${pay ? pay.hoursWorked : 'N/A'}</p>
        <p><strong>Leave deductions:</strong> ${pay ? pay.leaveDeductions : 'N/A'}</p>
      </div>
    </div>

    <hr>
    <h6>Recent leave requests</h6>
    ${
      att && att.leaveRequests.length
      ? att.leaveRequests.map(l =>
          `<div>${l.date} — ${l.reason} <span class="small-muted">(${l.status})</span></div>`
        ).join('')
      : "<div class='small-muted'>No leave requests</div>"
    }
  `;

  const counts = { Present: 0, Absent: 0 };
  if (att && att.attendance) {
    att.attendance.forEach(a => { counts[a.status] = (counts[a.status] || 0) + 1 });
  }
  const dynRecords = attendanceRecords[id] || [];
  dynRecords.forEach(r => { counts[r.status] = (counts[r.status] || 0) + 1 });
  renderAttendanceChart(Object.keys(counts), Object.values(counts));

  renderPayrollChart(pay ? pay.hoursWorked : 0, pay ? pay.finalSalary : 0);

  updateTimeOffList();
  updateAttendanceList();
}

function renderAttendanceChart(labels, values) {
  const ctx = document.getElementById("attendanceChart").getContext("2d");
  if (attendanceChart) attendanceChart.destroy();

  attendanceChart = new Chart(ctx, {
    type: "bar",
    data: {
      labels,
      datasets: [{
        label: "Days",
        data: values,
        backgroundColor: ["#4e73df", "#f44336"]
      }]
    },
    options: { plugins: { legend: { display: false } }, scales: { y: { beginAtZero: true } } }
  });
}

function renderPayrollChart(hours, salary) {
  const ctx = document.getElementById("payrollChart").getContext("2d");
  if (payrollChart) payrollChart.destroy();

  const hoursNum = Number(hours) || 0;
  const salaryNum = Number(salary) || 0;

  payrollChart = new Chart(ctx, {
    type: "bar",
    data: {
      labels: ["", ""], // No labels
      datasets: [{
        data: [hoursNum, salaryNum],
        backgroundColor: ["#1cc88a", "#36b9cc"]
      }]
    },
    options: { plugins: { legend: { display: false } }, scales: { y: { beginAtZero: true } } }
  });
}

function renderPayrollSnapshot() {
  const container = document.getElementById("payroll-snapshot");
  if (!container) return;

  let table = `
    <table class="table table-sm">
      <thead><tr><th>Name</th><th>Hours</th><th>Deductions</th><th>Final Salary</th></tr></thead>
      <tbody>
  `;

  payrollData.forEach(p => {
    const e = employees.find(emp => emp.employeeId === p.employeeId);
    table += `
      <tr>
        <td>${e.name}</td>
        <td>${p.hoursWorked}</td>
        <td>${p.leaveDeductions}</td>
        <td>R${p.finalSalary.toLocaleString()}</td>
      </tr>`;
  });

  table += "</tbody></table>";
  container.innerHTML = table;
}

async function generatePayslip(id) {
  const empId = id || selectedEmployeeId;
  if (!empId) return alert("Select an employee first.");

  const emp = employees.find(e => e.employeeId === empId);
  const pay = payrollData.find(p => p.employeeId === empId);

  const { jsPDF } = window.jspdf;
  const doc = new jsPDF({ unit: "pt", format: "a4" });

  let y = 40;

  doc.setFontSize(16);
  doc.text("ModernTech Solutions - Payslip", 40, y); y += 30;

  doc.setFontSize(12);
  doc.text(`Name: ${emp.name}`, 40, y); y += 15;
  doc.text(`Employee ID: ${emp.employeeId}`, 40, y); y += 15;
  doc.text(`Department: ${emp.department}`, 40, y); y += 15;
  doc.text(`Position: ${emp.position}`, 40, y); y += 22;

  doc.text(`Base Salary: R${emp.salary.toLocaleString()}`, 40, y); y += 15;
  doc.text(`Hours Worked: ${pay.hoursWorked}`, 40, y); y += 15;
  doc.text(`Leave Deductions: ${pay.leaveDeductions}`, 40, y); y += 15;

  doc.setFontSize(14);
  doc.text(`Final Salary: R${pay.finalSalary.toLocaleString()}`, 40, y);

  doc.save(`Payslip_${emp.name.replace(/\s+/g, "_")}.pdf`);
}

document.getElementById("requestTimeOffBtn")?.addEventListener("click", () => {
  if (!selectedEmployeeId) return alert("Select an employee first.");
  const date = document.getElementById("timeOffDate").value;
  if (!date) return alert("Select a date for time-off.");

  const reason = prompt("Enter reason for time-off:");
  if (!reason) return;

  if (!timeOffRequests[selectedEmployeeId]) timeOffRequests[selectedEmployeeId] = [];
  timeOffRequests[selectedEmployeeId].push({ date, reason, status: "Pending" });

  updateTimeOffList();
});

function updateTimeOffList() {
  const listDiv = document.getElementById("timeOffList");
  const requests = timeOffRequests[selectedEmployeeId] || [];

  if (requests.length === 0) {
    listDiv.innerHTML = "No time-off requests yet.";
    return;
  }

  listDiv.innerHTML = requests.map(r => `
    <div>
      <span>${r.date} — ${r.reason} <small class="text-muted">(${r.status})</small></span>
      <button class="btn btn-sm btn-outline-success" onclick="approveTimeOff('${r.date}')">Approve</button>
    </div>
  `).join("");
}

window.approveTimeOff = function(date) {
  const requests = timeOffRequests[selectedEmployeeId];
  const req = requests.find(r => r.date === date);
  if (req) req.status = "Approved";
  updateTimeOffList();
};

// Attendance
document.getElementById("markAttendanceBtn")?.addEventListener("click", () => {
  if (!selectedEmployeeId) return alert("Select an employee first.");

  const status = document.getElementById("attendanceStatus").value;
  const today = new Date().toISOString().split("T")[0];

  if (!attendanceRecords[selectedEmployeeId]) attendanceRecords[selectedEmployeeId] = [];
  attendanceRecords[selectedEmployeeId].push({ date: today, status });

  updateAttendanceList();
  renderAttendanceChartFromRecords();
});

function updateAttendanceList() {
  const listDiv = document.getElementById("attendanceList");
  const records = attendanceRecords[selectedEmployeeId] || [];

  if (records.length === 0) {
    listDiv.innerHTML = "No attendance records yet.";
    return;
  }

  listDiv.innerHTML = records.map(r => `<div>${r.date} — ${r.status}</div>`).join("");
}

function renderAttendanceChartFromRecords() {
  const baseAtt = attendanceData.find(a => a.employeeId === selectedEmployeeId)?.attendance || [];
  const records = attendanceRecords[selectedEmployeeId] || [];
  const counts = { Present: 0, Absent: 0 };

  baseAtt.forEach(a => { counts[a.status] = (counts[a.status] || 0) + 1 });
  records.forEach(r => { counts[r.status] = (counts[r.status] || 0) + 1 });

  renderAttendanceChart(Object.keys(counts), Object.values(counts));
}

document.addEventListener("DOMContentLoaded", loadData);