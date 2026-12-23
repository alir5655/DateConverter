
const dateInput = document.getElementById("date");
const calendarSelect = document.getElementById("calendar");
const convertBtn = document.getElementById("convertBtn");
const result = document.getElementById("result");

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

// داده‌های رسمی تقویم ایران در سال ۱۴۰۵
const officialStarts = [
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

const DAY = 86400000;

function utcTimestamp(date) {
    return Date.parse(date + "T00:00:00Z");
}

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

// تبدیل تاریخ به اجزای تقویم میلادی یا شمسی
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

// تبدیل تاریخ شمسی به میلادی
function findGregorianDate(target, calendar) {
    const approximate = target.year + 621;

    const start = Date.UTC(approximate - 2, 0, 1);
    const end = Date.UTC(approximate + 2, 11, 31);

    for (let time = start; time <= end; time += DAY) {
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

// داده‌های قمری
let islamicData = [];
let dataLoaded = false;
let dataLoading = null;
let dataLoadError = false;

// خواندن فایل قمری
async function loadIslamicData() {
    if (dataLoaded) return;
    if (dataLoading) return dataLoading;

    dataLoading = (async () => {
        try {
            const response = await fetch("qamari.txt?v=1", {
                cache: "no-store"
            });

            if (!response.ok) {
                throw new Error("qamari.txt not found");
            }

            const content = await response.text();
            const historical = [];

            content.split(/\r?\n/).forEach(line => {
                const match = line.match(
                    /^\s*(\d+)\/(\d+)\s+(\d{4}-\d{2}-\d{2})/
                );

                if (!match) return;

                const year = Number(match[1]);
                const month = Number(match[2]);
                const date = match[3];

                if (
                    year < 1 ||
                    month < 1 ||
                    month > 12 ||
                    !Number.isFinite(utcTimestamp(date))
                ) {
                    return;
                }

                historical.push({
                    date,
                    year,
                    month,
                    status: "historical",
                    timestamp: utcTimestamp(date)
                });
            });

            // ابتدا داده‌های تاریخی
            const records = new Map();

            historical.forEach(item => {
                records.set(
                    item.year + "/" + item.month,
                    item
                );
            });

            // سپس داده‌های رسمی ایران؛ این داده‌ها اولویت دارند
            officialStarts.forEach(item => {
                records.set(
                    item.year + "/" + item.month,
                    {
                        ...item,
                        status: "official",
                        timestamp: utcTimestamp(item.date)
                    }
                );
            });

            islamicData = Array.from(records.values())
                .sort((a, b) => a.timestamp - b.timestamp);

            // ساخت داده‌های تخمینی بعد از آخرین ماه رسمی
            const lastOfficial = [...islamicData]
                .reverse()
                .find(item => item.status === "official");

            if (!lastOfficial) {
                throw new Error("Official calendar data missing");
            }

            let year = lastOfficial.year;
            let month = lastOfficial.month;
            let timestamp = lastOfficial.timestamp;

            // ادامه محاسباتی تقویم قمری تا ۱۰۰ سال آینده
            while (year < lastOfficial.year + 100) {
                const leapYears = [
                    2, 5, 7, 10, 13,
                    16, 18, 21, 24, 26, 29
                ];

                const isLeapYear =
                    leapYears.includes(((year - 1) % 30) + 1);

                let monthLength = month % 2 === 1 ? 30 : 29;

                if (month === 12 && isLeapYear) {
                    monthLength = 30;
                }

                timestamp += monthLength * DAY;

                month++;

                if (month > 12) {
                    month = 1;
                    year++;
                }

                const date = new Date(timestamp)
                    .toISOString()
                    .slice(0, 10);

                const key = year + "/" + month;

                if (!records.has(key)) {
                    records.set(key, {
                        date,
                        year,
                        month,
                        status: "estimated",
                        timestamp
                    });
                }
            }

            islamicData = Array.from(records.values())
                .sort((a, b) => a.timestamp - b.timestamp);

            dataLoaded = true;

        } catch (error) {
            console.error(error);
            dataLoadError = true;
            throw error;
        }
    })();

    return dataLoading;
}

// پیدا کردن رکورد ماه قمری
function findIslamicMonth(year, month) {
    return islamicData.findIndex(item =>
        item.year === year &&
        item.month === month
    );
}

// تبدیل میلادی به قمری ایران
function getIranianIslamicDate(date) {
    const time = Date.UTC(
        date.getUTCFullYear(),
        date.getUTCMonth(),
        date.getUTCDate()
    );

    let left = 0;
    let right = islamicData.length - 1;
    let found = -1;

    while (left <= right) {
        const middle = Math.floor((left + right) / 2);

        if (islamicData[middle].timestamp <= time) {
            found = middle;
            left = middle + 1;
        } else {
            right = middle - 1;
        }
    }

    if (found === -1) return null;

    const current = islamicData[found];
    const next = islamicData[found + 1];

    if (!next || time >= next.timestamp) {
        return null;
    }

    const day = Math.floor(
        (time - current.timestamp) / DAY
    ) + 1;

    return {
        year: current.year,
        month: current.month,
        day,
        status: current.status
    };
}

// تبدیل قمری ایران به میلادی
function findIranianIslamicGregorianDate(target) {
    const index = findIslamicMonth(
        target.year,
        target.month
    );

    if (index === -1) return null;

    const current = islamicData[index];
    const next = islamicData[index + 1];

    if (!next) return null;

    const monthLength =
        (next.timestamp - current.timestamp) / DAY;

    if (
        !Number.isInteger(monthLength) ||
        target.day < 1 ||
        target.day > monthLength
    ) {
        return null;
    }

    return {
        date: new Date(
            current.timestamp + (target.day - 1) * DAY
        ),
        status: current.status
    };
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

// توضیح اعتبار داده قمری
function getStatusText(status) {
    if (status === "official") {
        return "رسمی ایران";
    }

    if (status === "historical") {
        return "داده تاریخی";
    }

    if (status === "estimated") {
        return "تخمینی";
    }

    return "";
}

// نمایش تاریخ قمری
function formatIranianIslamicDate(date) {
    const weekday = new Intl.DateTimeFormat("fa-IR", {
        weekday: "long",
        timeZone: "UTC"
    }).format(date);

    const islamic = getIranianIslamicDate(date);

    if (!islamic) return null;

    return {
        text:
            weekday + " " +
            islamic.day + " " +
            islamicMonths[islamic.month - 1] + " " +
            islamic.year,
        status: islamic.status
    };
}

// دکمه تبدیل
convertBtn.addEventListener("click", async () => {
    result.style.display = "block";
    result.textContent = "در حال بررسی تاریخ...";

    try {
        await loadIslamicData();
    } catch (error) {
        result.textContent =
            "فایل داده‌های قمری بارگذاری نشد. فایل qamari.txt باید کنار converter.js باشد.";
        return;
    }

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
    let inputStatus = null;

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

        if (!gregorianDate) {
            result.textContent = "تاریخ شمسی معتبر نیست.";
            return;
        }
    }

    // ورودی قمری
    else {
        const converted = findIranianIslamicGregorianDate(
            { year, month, day }
        );

        if (!converted) {
            result.textContent =
                "این تاریخ قمری معتبر نیست یا در محدوده داده‌های موجود قرار ندارد.";
            return;
        }

        gregorianDate = converted.date;
        inputStatus = converted.status;
    }

    const islamicDate =
        formatIranianIslamicDate(gregorianDate);

    const islamicText = islamicDate
        ? islamicDate.text
        : "داده قمری برای این تاریخ موجود نیست";

    const islamicStatus = islamicDate
        ? getStatusText(islamicDate.status)
        : "";

    const inputStatusText = inputStatus
        ? "اعتبار تاریخ ورودی قمری: " +
          getStatusText(inputStatus)
        : "";

    result.innerHTML =
        "<strong>میلادی:</strong> " +
        formatDate(gregorianDate, "gregorian") +

        "<br><strong>شمسی:</strong> " +
        formatDate(gregorianDate, "jalali") +

        "<br><strong>قمری ایران:</strong> " +
        islamicText +

        (islamicStatus
            ? " <small>(" + islamicStatus + ")</small>"
            : "") +

        (inputStatusText
            ? "<br><small>" + inputStatusText + "</small>"
            : "");
});

