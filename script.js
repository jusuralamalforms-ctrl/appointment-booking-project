// بيانات تدريبية للمساقات والمحاضرين والأيام
const courses = [
  { id: "MIS231", code: "MIS 231", name: "برمجة صفحات الويب", description: "مناقشة مشاريع تصميم مواقع الإنترنت" },
  { id: "MIS232", code: "MIS 232", name: "قواعد البيانات", description: "مناقشة مشاريع قواعد البيانات" },
  { id: "MIS311", code: "MIS 311", name: "تحليل وتصميم النظم", description: "مناقشة مشاريع تحليل النظم" }
];

const lecturers = [
  { id: "l1", courseId: "MIS231", name: "أ. أحمد علي", title: "محاضر المساق" },
  { id: "l2", courseId: "MIS231", name: "أ. سارة محمد", title: "محاضرة المساق" },
  { id: "l3", courseId: "MIS232", name: "أ. محمد حسن", title: "محاضر المساق" },
  { id: "l4", courseId: "MIS311", name: "أ. منى خالد", title: "محاضرة المساق" }
];

const lecturerDays = {
  l1: ["2027-01-10", "2027-01-11"],
  l2: ["2027-01-12", "2027-01-13"],
  l3: ["2027-01-10", "2027-01-14"],
  l4: ["2027-01-11", "2027-01-14"]
};

// إعدادات الدوام قابلة للتعديل حسب متطلبات المشروع
const workSettings = {
  startHour: 8,
  endHour: 15,
  slotMinutes: 20,
  breakStart: "11:00",
  breakEnd: "12:00"
};

const STORAGE_KEY = "finalProjectBookings";
const state = { course: null, lecturer: null, day: null, time: null };
const stages = ["course", "lecturer", "day", "time"];

const $ = (id) => document.getElementById(id);
const messageBox = $("message");

function getBookings() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
  } catch (error) {
    console.error("تعذر قراءة الحجوزات المحفوظة:", error);
    return [];
  }
}

function saveBookings(bookings) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(bookings));
}

function showMessage(text, type = "error") {
  messageBox.textContent = text;
  messageBox.className = `message show ${type}`;
}
function clearMessage() {
  messageBox.textContent = "";
  messageBox.className = "message";
}

function showStage(stageName) {
  stages.forEach((name) => $(`${name}-stage`).classList.toggle("hidden", name !== stageName));
  $("success-panel").classList.add("hidden");
  const stageNumber = stages.indexOf(stageName) + 1;
  document.querySelectorAll("[data-step-indicator]").forEach((item) => {
    item.classList.toggle("active", Number(item.dataset.stepIndicator) === stageNumber);
  });
  const headings = {
    course: ["المرحلة الأولى", "اختر المساق", "اختر المساق الذي ترغب في مناقشة مشروعك ضمنه."],
    lecturer: ["المرحلة الثانية", "اختر المحاضر", "سيظهر هنا محاضرو المساق الذي اخترته."],
    day: ["المرحلة الثالثة", "اختر يوم المناقشة", "اختر أحد الأيام المتاحة للمحاضر."],
    time: ["المرحلة الرابعة", "اختر الموعد المناسب", "الفترات مدتها 20 دقيقة، ولا تتوفر حجوزات أثناء الاستراحة."]
  };
  $("stage-number").textContent = headings[stageNumber - 1][0];
  $("stage-title").textContent = headings[stageNumber - 1][1];
  $("stage-description").textContent = headings[stageNumber - 1][2];
  clearMessage();
}

function renderCourses() {
  $("courses-list").innerHTML = "";
  courses.forEach((course) => {
    const card = document.createElement("button");
    card.className = "choice-card";
    card.type = "button";
    card.innerHTML = `<span class="course-code">${course.code}</span><h3>${course.name}</h3><p>${course.description}</p>`;
    card.addEventListener("click", () => {
      state.course = course;
      state.lecturer = null;
      state.day = null;
      state.time = null;
      renderLecturers();
      showStage("lecturer");
    });
    $("courses-list").appendChild(card);
  });
}

function renderLecturers() {
  const list = lecturers.filter((lecturer) => lecturer.courseId === state.course.id);
  $("lecturers-list").innerHTML = "";
  list.forEach((lecturer) => {
    const card = document.createElement("button");
    card.className = "choice-card";
    card.type = "button";
    card.innerHTML = `<h3>${lecturer.name}</h3><p>${lecturer.title}</p>`;
    card.addEventListener("click", () => {
      state.lecturer = lecturer;
      state.day = null;
      state.time = null;
      renderDays();
      showStage("day");
    });
    $("lecturers-list").appendChild(card);
  });
}

function formatDate(dateString) {
  return new Intl.DateTimeFormat("ar", { weekday: "long", year: "numeric", month: "long", day: "numeric" })
    .format(new Date(`${dateString}T12:00:00`));
}

function renderDays() {
  $("days-list").innerHTML = "";
  (lecturerDays[state.lecturer.id] || []).forEach((day) => {
    const card = document.createElement("button");
    card.className = "choice-card";
    card.type = "button";
    card.innerHTML = `<h3>${formatDate(day)}</h3><p>${day}</p>`;
    card.addEventListener("click", () => {
      state.day = day;
      state.time = null;
      renderSlots();
      showStage("time");
    });
    $("days-list").appendChild(card);
  });
}

function toMinutes(time) {
  const [hours, minutes] = time.split(":").map(Number);
  return hours * 60 + minutes;
}
function toTime(totalMinutes) {
  return `${String(Math.floor(totalMinutes / 60)).padStart(2, "0")}:${String(totalMinutes % 60).padStart(2, "0")}`;
}

function generateSlots() {
  const slots = [];
  const start = workSettings.startHour * 60;
  const end = workSettings.endHour * 60;
  const breakStart = toMinutes(workSettings.breakStart);
  const breakEnd = toMinutes(workSettings.breakEnd);

  for (let time = start; time + workSettings.slotMinutes <= end; time += workSettings.slotMinutes) {
    const slotStart = toTime(time);
    const slotEnd = toTime(time + workSettings.slotMinutes);
    const overlapsBreak = time < breakEnd && time + workSettings.slotMinutes > breakStart;
    if (overlapsBreak) {
      if (slotStart === workSettings.breakStart) {
        slots.push({ type: "break", label: `استراحة من ${workSettings.breakStart} إلى ${workSettings.breakEnd}` });
      }
      continue;
    }
    slots.push({ type: "time", start: slotStart, end: slotEnd });
  }
  return slots;
}

function renderSlots() {
  const bookings = getBookings();
  $("selection-summary").textContent =
    `المساق: ${state.course.name} | المحاضر: ${state.lecturer.name} | اليوم: ${formatDate(state.day)}`;
  $("slots-list").innerHTML = "";
  $("booking-form").classList.add("hidden");
  state.time = null;

  generateSlots().forEach((slot) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "slot";
    if (slot.type === "break") {
      button.classList.add("break");
      button.textContent = slot.label;
      button.disabled = true;
    } else {
      const alreadyBooked = bookings.some((booking) =>
        booking.lecturerId === state.lecturer.id &&
        booking.day === state.day &&
        booking.start === slot.start
      );
      button.textContent = `${slot.start} - ${slot.end}`;
      if (alreadyBooked) {
        button.classList.add("booked");
        button.textContent += " · محجوز";
        button.disabled = true;
      } else {
        button.addEventListener("click", () => {
          state.time = slot;
          document.querySelectorAll(".slot.selected").forEach((item) => item.classList.remove("selected"));
          button.classList.add("selected");
          $("chosen-time").textContent = `الفترة المختارة: ${slot.start} إلى ${slot.end}`;
          $("booking-form").classList.remove("hidden");
          clearMessage();
        });
      }
    }
    $("slots-list").appendChild(button);
  });
}

function validateStudent(data) {
  const errors = {};
  const name = data.studentName.trim().replace(/\s+/g, " ");
  const number = data.studentNumber.trim();
  const email = data.studentEmail.trim();
  const title = data.projectTitle.trim();

  if (name.length < 3 || name.length > 100 || !/^[ء-يA-Za-z ]+$/.test(name)) {
    errors.name = "أدخل اسمًا من 3 إلى 100 حرف، دون أرقام.";
  }
  if (!/^[0-9]{8}$/.test(number)) errors.number = "الرقم الجامعي يجب أن يتكون من 8 أرقام.";
  if (email.length > 100 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    errors.email = "أدخل بريدًا إلكترونيًا صحيحًا لا يتجاوز 100 حرف.";
  }
  if (title.length < 5 || title.length > 100) {
    errors.title = "عنوان المشروع يجب أن يكون من 5 إلى 100 حرف.";
  }
  return { errors, clean: { name, number, email, title } };
}

$("booking-form").addEventListener("submit", (event) => {
  event.preventDefault();
  clearMessage();
  const formData = {
    studentName: $("student-name").value,
    studentNumber: $("student-number").value,
    studentEmail: $("student-email").value,
    projectTitle: $("project-title").value
  };
  const result = validateStudent(formData);
  const errorFields = {
    name: "name-error", number: "number-error", email: "email-error", title: "title-error"
  };
  Object.entries(errorFields).forEach(([key, id]) => $(id).textContent = result.errors[key] || "");

  if (Object.keys(result.errors).length > 0) {
    showMessage("يرجى تصحيح الحقول الموضحة قبل تأكيد الحجز.");
    return;
  }
  if (!state.course || !state.lecturer || !state.day || !state.time) {
    showMessage("يرجى اختيار المساق والمحاضر واليوم والفترة أولًا.");
    return;
  }

  const bookings = getBookings();
  const conflict = bookings.some((booking) =>
    booking.lecturerId === state.lecturer.id &&
    booking.day === state.day &&
    booking.start === state.time.start
  );
  if (conflict) {
    showMessage("عذرًا، هذه الفترة حُجزت بالفعل. اختر فترة أخرى.");
    renderSlots();
    return;
  }

  const newBooking = {
    id: Date.now(),
    courseId: state.course.id,
    courseName: state.course.name,
    lecturerId: state.lecturer.id,
    lecturerName: state.lecturer.name,
    day: state.day,
    start: state.time.start,
    end: state.time.end,
    studentName: result.clean.name,
    studentNumber: result.clean.number,
    studentEmail: result.clean.email,
    projectTitle: result.clean.title
  };
  bookings.push(newBooking);
  saveBookings(bookings);

  $("success-details").textContent =
    `${newBooking.studentName}، تم حجز ${newBooking.courseName} مع ${newBooking.lecturerName} يوم ${formatDate(newBooking.day)} من ${newBooking.start} إلى ${newBooking.end}.`;
  stages.forEach((name) => $(`${name}-stage`).classList.add("hidden"));
  $("success-panel").classList.remove("hidden");
  document.querySelectorAll("[data-step-indicator]").forEach((item) => item.classList.remove("active"));
  $("booking-form").reset();
});

document.querySelectorAll("[data-back]").forEach((button) => {
  button.addEventListener("click", () => {
    const target = Number(button.dataset.back);
    showStage(stages[target - 1]);
  });
});

$("new-booking").addEventListener("click", () => {
  state.course = null;
  state.lecturer = null;
  state.day = null;
  state.time = null;
  $("booking-form").reset();
  renderCourses();
  showStage("course");
});

renderCourses();
showStage("course");
