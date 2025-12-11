let currentDate = new Date();
const calendar = document.getElementById('calendar');
const monthYear = document.getElementById('calendarMonthYear');

let attendanceData = null; 
let eventsData = []; 

let selectedDate = null;


async function loadData() {
    try {
        const response = await fetch('attendance.json');
        const data = await response.json();
        attendanceData = data.attendanceAndLeave;
        renderCalendar();
    } catch (error) {
        console.error("Error loading data:", error);
    }
}

function renderCalendar() {
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();

    monthYear.textContent = `${monthNames[month]} ${year}`;
    calendar.innerHTML = '';

    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    for (let i = 0; i < firstDay; i++) {
        calendar.appendChild(document.createElement('div'));
    }

    for (let day = 1; day <= daysInMonth; day++) {
        const dayDiv = document.createElement('div');
        dayDiv.textContent = day;
        const fullDate = `${year}-${String(month+1).padStart(2,'0')}-${String(day).padStart(2,'0')}`;

        
        const today = new Date();
        if (today.getDate() === day && today.getMonth() === month && today.getFullYear() === year) {
            dayDiv.classList.add('today');
        }

        
        if (attendanceData) {
            attendanceData.forEach(emp => {
                emp.leaveRequests.forEach(leave => {
                    if (leave.date === fullDate) {
                        const leaveSpan = document.createElement('div');
                        leaveSpan.className = 'leave';
                        leaveSpan.textContent = `${emp.name}: ${leave.status}`;
                        dayDiv.appendChild(leaveSpan);
                    }
                });
            });
        }

    
        eventsData.filter(ev => ev.date === fullDate).forEach(ev => {
            const eventSpan = document.createElement('div');
            eventSpan.className = 'leave';
            eventSpan.textContent = `${ev.employee}: ${ev.reason} (${ev.status})`;
            dayDiv.appendChild(eventSpan);
        });

        dayDiv.addEventListener('click', () => openEventModal(fullDate));
        calendar.appendChild(dayDiv);
    }
}

function openEventModal(date) {
    selectedDate = date;
    const modal = new bootstrap.Modal(document.getElementById('eventModal'));
    document.getElementById('eventEmployee').value = '';
    document.getElementById('eventReason').value = '';
    document.getElementById('eventStatus').value = 'Pending';
    modal.show();
}

document.getElementById('saveEventBtn').addEventListener('click', () => {
    const employee = document.getElementById('eventEmployee').value.trim();
    const reason = document.getElementById('eventReason').value.trim();
    const status = document.getElementById('eventStatus').value;

    if (!employee || !reason) return alert("Please fill all fields.");

    const existingIndex = eventsData.findIndex(ev => ev.date === selectedDate && ev.employee === employee);
    if (existingIndex !== -1) {
        eventsData[existingIndex] = { date: selectedDate, employee, reason, status };
    } else {
        eventsData.push({ date: selectedDate, employee, reason, status });
    }

    const modal = bootstrap.Modal.getInstance(document.getElementById('eventModal'));
    modal.hide();
    renderCalendar();
});

document.getElementById('prevMonth').addEventListener('click', () => {
    currentDate.setMonth(currentDate.getMonth() - 1);
    renderCalendar();
});
document.getElementById('nextMonth').addEventListener('click', () => {
    currentDate.setMonth(currentDate.getMonth() + 1);
    renderCalendar();
});

const monthNames = ["January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December"
];

window.addEventListener('DOMContentLoaded', loadData);
