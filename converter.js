
const dateInput = document.getElementById("date");
const calendarSelect = document.getElementById("calendar");
const convertBtn = document.getElementById("convertBtn");
const result = document.getElementById("result");

// نام ماه‌های قمری
const islamicMonths = [
    "محرم",
    "صفر",
    "ربیع‌الاول",
    "ربیع‌الثانی",
    "جمادی‌الاول",
    "جمادی‌الثانی",
    "رجب",
    "شعبان",
    "رمضان",
    "شوال",
    "ذی‌القعده",
    "ذی‌الحجه"
];

// جدول رسمی قمری ایران برای سال ۱۴۰۵
// تاریخ هر ردیف، شروع ماه قمری است.
const iranianIslamicStarts = [
    { date: "2026-03-21", year: 1447, month: 10 },
    { date: "2026-04-19", year: 1447, month: 11 },
    { date: "2026-05-18", year: 1447, month: 12 },
    { date: "2026-06-16", year: 1448, month: 1 },
    { date: "2026-07-16", year: 1448, month: 2 },
    { date: "2026-08-14", year: 1448, month: 3 },
    { date: "2026-09-13", year: 1448, month: 4 },
    { date: "2026-10-12", year: 1448, month: 5 },
    { date: "2026-11-11", year: 1448, month: 6 },
    { date: "2026-12-11", year: 1448, month: 7 },
    { date: "2027-01-10", year: 1448, month: 8 },
    { date: "2027-02-08", year: 1448, month: 9 },
    { date: "2027-03-10", year: 1448, month: 10 }
];

const iranianIslamicData = iranianIslamicStarts.map(item => ({
    ...item,
    timestamp: Date.parse(item.date + "T00:00:00Z")
}));

function toLatinDigits(value) {
    return value
        .replace(/[۰-۹]/g, d => "۰۱۲۳۴۵۶۷۸۹".indexOf(d))
        .replace(/[٠-٩]/g, d => "٠١٢٣٤٥٦٧٨٩".indexOf(d));
}

function updateDatePlaceholder() {
    const calendar = calendarSelect.value;

    if (calendar === "gregorian") {
        dateInput.placeholder = "مثلاً 2026/12/19";
    } else if (calendar === "jalali") {
        dateInput.placeholder = "مثلاً 1405/09/28";
    } else {
        dateInput.placeholder = "مثلاً 1448/06/29";
    }
}

calendarSelect.addEventListener("change", () => {
    updateDatePlaceholder();
    dateInput.value = "";
});

updateDatePlaceholder();

// تبدیل تاریخ به اجزای تقویم انتخابی
function getCalendarDate(date, calendar) {
    const locale = calendar === "jalali"
        ? "en-US-u-ca-persian-nu-latn"
        : "en-US-u-ca-gregory-nu-latn";

    const formatter = new Intl.DateTimeFormat(locale, {
        day: "numeric",
        month: "numeric",
        year: "numeric",
        timeZone: "UTC"
    });

    const parts = formatter.formatToParts(date);
    const values = {};

    parts.forEach(part => {
        if (part.type !== "literal") {
            values[part.type] = Number(part.value);
        }
    });

    return {
        day: values.day,
        month: values.month,
        year: values.year
    };
}

// پیدا کردن تاریخ میلادی از تاریخ شمسی
function findGregorianDate(target, calendar) {
    const approximate = target.year + 621;

    const start = Date.UTC(approximate - 2, 0, 1);
    const end = Date.UTC(approximate + 2, 11, 31);

    for (let time = start; time <= end; time += 86400000) {
        const date = new Date(time);
        const converted = getCalendarDate(date, calendar);

        if (
            converted.year === target.year &&
            converted.month === target.month &&
            converted.day === target.day
        ) {
            return date;
        }
    }

    return null;
}

// دریافت تاریخ قمری رسمی ایران از تاریخ میلادی
function getIranianIslamicDate(date) {
    const time = Date.UTC(
        date.getUTCFullYear(),
        date.getUTCMonth(),
        date.getUTCDate()
    );

    for (let i = iranianIslamicData.length - 1; i >= 0; i--) {
        const current = iranianIslamicData[i];

        if (time >= current.timestamp) {
            const day = Math.floor(
                (time - current.timestamp) / 86400000
            ) + 1;

            return {
                year: current.year,
                month: current.month,
                day: day
            };
        }
    }

    return null;
}

// تبدیل تاریخ قمری ایران به میلادی
function findIranianIslamicGregorianDate(target) {
    const index = iranianIslamicData.findIndex(item =>
        item.year === target.year &&
        item.month === target.month
    );

    if (index === -1) {
        return null;
    }

    const current = iranianIslamicData[index];
    const next = iranianIslamicData[index + 1];

    const monthLength = next
        ? (next.timestamp - current.timestamp) / 86400000
        : 11;

    if (
        target.day < 1 ||
        target.day > monthLength
    ) {
        return null;
    }

    return new Date(
        current.timestamp + (target.day - 1) * 86400000
    );
}

// نمایش تاریخ میلادی و شمسی
function formatDate(date, calendar) {
    const locale = calendar === "gregorian"
        ? "fa-IR-u-ca-gregory-nu-latn"
        : "fa-IR-u-ca-persian-nu-latn";

    return new Intl.DateTimeFormat(locale, {
        weekday: "long",
        year: "numeric",
        month: "long",
        day: "numeric",
        timeZone: "UTC"
    }).format(date);
}

// نمایش تاریخ قمری ایران
function formatIranianIslamicDate(date) {
    const weekday = new Intl.DateTimeFormat("fa-IR", {
        weekday: "long",
        timeZone: "UTC"
    }).format(date);

    const islamic = getIranianIslamicDate(date);

    if (!islamic) {
        return null;
    }

    return (
        weekday + " " +
        islamic.day + " " +
        islamicMonths[islamic.month - 1] + " " +
        islamic.year
    );
}

// دکمه تبدیل تاریخ
convertBtn.addEventListener("click", () => {
    result.style.display = "block";

    const selectedCalendar = calendarSelect.value;
    const rawDate = toLatinDigits(dateInput.value.trim());

    const parts = rawDate.split(/[\/.-]/).map(Number);

    if (
        parts.length !== 3 ||
        parts.some(n => !Number.isInteger(n) || n <= 0)
    ) {
        result.textContent =
            "لطفاً تاریخ را به شکل سال/ماه/روز وارد کنید.";
        return;
    }

    const [year, month, day] = parts;

    if (month > 12 || day > 31) {
        result.textContent = "تاریخ واردشده معتبر نیست.";
        return;
    }

    let gregorianDate;

    // ورودی میلادی
    if (selectedCalendar === "gregorian") {
        gregorianDate = new Date(
            Date.UTC(year, month - 1, day)
        );

        if (
            gregorianDate.getUTCFullYear() !== year ||
            gregorianDate.getUTCMonth() !== month - 1 ||
            gregorianDate.getUTCDate() !== day
        ) {
            result.textContent = "تاریخ میلادی معتبر نیست.";
            return;
        }
    }

    // ورودی شمسی
    else if (selectedCalendar === "jalali") {
        gregorianDate = findGregorianDate(
            { year, month, day },
            "jalali"
        );
    }

    // ورودی قمری رسمی ایران
    else {
        gregorianDate = findIranianIslamicGregorianDate(
            { year, month, day }
        );
    }

    if (!gregorianDate) {
        result.textContent =
            "تاریخ معتبر نیست یا در محدوده جدول رسمی قمری ۱۴۰۵ قرار ندارد.";
        return;
    }

    const islamicDate =
        formatIranianIslamicDate(gregorianDate);

    if (!islamicDate) {
        result.textContent =
            "جدول رسمی قمری فعلاً فقط بازه سال ۱۴۰۵ را پوشش می‌دهد.";
        return;
    }

    result.innerHTML =
        "<strong>میلادی:</strong> " +
        formatDate(gregorianDate, "gregorian") +

        "<br><strong>شمسی:</strong> " +
        formatDate(gregorianDate, "jalali") +

        "<br><strong>قمری ایران:</strong> " +
        islamicDate;
});

