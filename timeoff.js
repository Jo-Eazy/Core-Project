let attendanceData = [];

async function loadTimeOffData() {
    try {
        const response = await fetch('attendance.json');
        const data = await response.json();
        attendanceData = data.attendanceAndLeave;
        renderTable();
    } catch (error) {
        console.error("Error loading data:", error);
    }
}

function renderTable() {
    const tbody = document.querySelector('#leaveTable tbody');
    tbody.innerHTML = '';

    attendanceData.forEach(emp => {
        emp.leaveRequests.forEach((leave, index) => {
            const tr = document.createElement('tr');

            tr.innerHTML = `
                <td>${emp.name}</td>
                <td>${leave.date}</td>
                <td>${leave.reason}</td>
                <td id="status-${emp.employeeId}-${index}">${leave.status}</td>
                <td>
                    <button class="btn btn-sm btn-approve me-1" onclick="updateStatus(${emp.employeeId}, ${index}, 'Approved')">Approve</button>
                    <button class="btn btn-sm btn-reject" onclick="updateStatus(${emp.employeeId}, ${index}, 'Rejected')">Reject</button>
                </td>
            `;
            tbody.appendChild(tr);
        });
    });
}

function updateStatus(empId, index, status) {
    const employee = attendanceData.find(emp => emp.employeeId === empId);
    if (!employee) return;
    employee.leaveRequests[index].status = status;
    document.getElementById(`status-${empId}-${index}`).textContent = status;
}

window.addEventListener('DOMContentLoaded', loadTimeOffData);
