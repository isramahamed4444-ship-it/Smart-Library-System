
// ==========================================
// SMART LIBRARY MANAGEMENT SYSTEM
// JavaScript Application
// ==========================================

// DATABASE
const STORAGE_KEY = "smartLibraryData";

const defaultData = {
    books: [
        {id: "B001", title: "Introduction to Java", author: "James Gosling", category: "Programming", quantity: 10},
        {id: "B002", title: "Web Development", author: "Jon Duckett", category: "Technology", quantity: 8},
        {id: "B003", title: "Database Systems", author: "Thomas Connolly", category: "Computer Science", quantity: 6},
        {id: "B004", title: "English Grammar", author: "Raymond Murphy", category: "Language", quantity: 5},
        {id: "B005", title: "Artificial Intelligence", author: "Stuart Russell", category: "Technology", quantity: 7}
    ],
    students: [
        {id: "ST001", name: "Ahmed Mohamed", email: "ahmed@example.com", phone: "0637000001", department: "Information Technology"},
        {id: "ST002", name: "Amina Hassan", email: "amina@example.com", phone: "0637000002", department: "Business"},
        {id: "ST003", name: "Abdi Ali", email: "abdi@example.com", phone: "0637000003", department: "Computer Science"}
    ],
    categories: ["Programming", "Technology", "Computer Science", "Language", "Business", "Science"],
    loans: [],
    settings: {
        libraryName: "Smart Library",
        adminName: "Administrator"
    }
};

let data;

function loadData() {
    try {
        const saved = localStorage.getItem(STORAGE_KEY);
        data = saved ? JSON.parse(saved) : structuredClone(defaultData);

        if (!data || !Array.isArray(data.books) ||
            !Array.isArray(data.students) ||
            !Array.isArray(data.categories) ||
            !Array.isArray(data.loans)) {
            throw new Error("Invalid saved data");
        }

        data.settings = {
            ...defaultData.settings,
            ...(data.settings || {})
        };
    } catch (error) {
        console.error(error);
        data = structuredClone(defaultData);
        showToast("Saved data could not be read. Sample data loaded.");
    }
}

function saveData() {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch (error) {
        console.error(error);
        showToast("Unable to save data. Check browser storage.");
    }
}

// HELPERS

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[char]);
}

function generateId(prefix, collection) {
    let id;
    do {
        id = prefix + Date.now().toString().slice(-7) +
            Math.floor(Math.random() * 100);
    } while (collection.some(item => item.id === id));

    return id;
}

function formatDate(date) {
    return new Date(date + "T00:00:00").toLocaleDateString();
}

function today() {
    const date = new Date();
    const offset = date.getTimezoneOffset();
    return new Date(date.getTime() - offset * 60000)
        .toISOString().split("T")[0];
}

function showToast(message) {
    const toast = document.getElementById("toast");
    toast.textContent = message;
    toast.classList.add("show");

    clearTimeout(window.toastTimer);
    window.toastTimer = setTimeout(() => {
        toast.classList.remove("show");
    }, 2800);
}

// NAVIGATION

const navLinks = document.querySelectorAll(".nav-link[data-page]");
const pages = document.querySelectorAll(".page");

function navigateTo(pageName) {
    pages.forEach(page => page.classList.remove("active"));

    const selectedPage = document.getElementById(pageName);
    if (!selectedPage) return;

    selectedPage.classList.add("active");

    navLinks.forEach(link => {
        link.classList.toggle(
            "active",
            link.dataset.page === pageName
        );
    });

    const link = document.querySelector(
        `.nav-link[data-page="${pageName}"]`
    );

    document.getElementById("pageTitle").textContent =
        link ? link.querySelector("span").textContent : "Dashboard";

    document.getElementById("sidebar").classList.remove("open");

    refreshAll();
}

navLinks.forEach(link => {
    link.addEventListener("click", event => {
        event.preventDefault();
        navigateTo(link.dataset.page);
    });
});

document.querySelectorAll("[data-goto]").forEach(button => {
    button.addEventListener("click", () => {
        navigateTo(button.dataset.goto);
    });
});

document.getElementById("menuToggle").addEventListener("click", () => {
    document.getElementById("sidebar").classList.toggle("open");
});

// MODAL SYSTEM

const modalOverlay = document.getElementById("modalOverlay");
const modalTitle = document.getElementById("modalTitle");
const modalBody = document.getElementById("modalBody");

function openModal(title, content) {
    modalTitle.textContent = title;
    modalBody.innerHTML = content;
    modalOverlay.classList.add("show");
}

function closeModal() {
    modalOverlay.classList.remove("show");
    modalBody.innerHTML = "";
}

document.getElementById("closeModal").addEventListener("click", closeModal);

modalOverlay.addEventListener("click", event => {
    if (event.target === modalOverlay) closeModal();
});

function getCategoryOptions(selected = "") {
    return data.categories.map(category => `
        <option value="${escapeHTML(category)}"
            ${category === selected ? "selected" : ""}>
            ${escapeHTML(category)}
        </option>
    `).join("");
}

// ==========================================
// BOOK MANAGEMENT
// ==========================================

function renderBooks(search = "", category = "") {
    const tbody = document.getElementById("booksTable");

    const filtered = data.books.filter(book => {
        const text = `${book.id} ${book.title} ${book.author}`
            .toLowerCase();

        return text.includes(search.toLowerCase()) &&
            (!category || book.category === category);
    });

    if (!filtered.length) {
        tbody.innerHTML = `<tr><td colspan="7" class="empty-row">No books found.</td></tr>`;
        return;
    }

    tbody.innerHTML = filtered.map(book => {
        const borrowed = data.loans.filter(loan =>
            loan.bookId === book.id && loan.status === "Borrowed"
        ).length;

        const available = Math.max(0, book.quantity - borrowed);

        return `
            <tr>
                <td>${escapeHTML(book.id)}</td>
                <td>${escapeHTML(book.title)}</td>
                <td>${escapeHTML(book.author)}</td>
                <td>${escapeHTML(book.category)}</td>
                <td>${book.quantity}</td>
                <td>${available}</td>
                <td>
                    <button class="action-btn"
                        data-action="edit-book"
                        data-id="${escapeHTML(book.id)}"
                        title="Edit">
                        <i class="fas fa-edit"></i>
                    </button>
                    <button class="action-btn delete"
                        data-action="delete-book"
                        data-id="${escapeHTML(book.id)}"
                        title="Delete">
                        <i class="fas fa-trash"></i>
                    </button>
                </td>
            </tr>
        `;
    }).join("");
}

function showBookForm(book = null) {
    const editing = Boolean(book);

    openModal(editing ? "Edit Book" : "Add New Book", `
        <form id="bookForm">
            <div class="form-group">
                <label>Book Title</label>
                <input name="title" required maxlength="100"
                    value="${escapeHTML(book?.title || "")}"
                    placeholder="Enter book title">
            </div>

            <div class="form-group">
                <label>Author</label>
                <input name="author" required maxlength="80"
                    value="${escapeHTML(book?.author || "")}"
                    placeholder="Enter author name">
            </div>

            <div class="form-group">
                <label>Category</label>
                <select name="category" required>
                    ${getCategoryOptions(book?.category || "")}
                </select>
            </div>

            <div class="form-group">
                <label>Total Quantity</label>
                <input name="quantity" type="number"
                    min="${editing ? data.loans.filter(l =>
                        l.bookId === book.id && l.status === "Borrowed"
                    ).length : 1}"
                    max="100000" required
                    value="${book?.quantity ?? 1}">
            </div>

            <button class="primary-btn form-submit" type="submit">
                ${editing ? "Update Book" : "Save Book"}
            </button>
        </form>
    `);

    document.getElementById("bookForm").addEventListener("submit", event => {
        event.preventDefault();

        const form = new FormData(event.target);
        const title = form.get("title").trim();
        const author = form.get("author").trim();
        const category = form.get("category");
        const quantity = Number(form.get("quantity"));

        if (!title || !author || !category ||
            !Number.isInteger(quantity) || quantity < 1) {
            showToast("Please enter valid book information.");
            return;
        }

        if (editing) {
            const index = data.books.findIndex(b => b.id === book.id);
            if (index !== -1) {
                data.books[index] = {
                    ...data.books[index],
                    title, author, category, quantity
                };
            }
        } else {
            data.books.push({
                id: generateId("B", data.books),
                title, author, category, quantity
            });
        }

        saveData();
        closeModal();
        refreshAll();
        showToast(editing ? "Book updated successfully!" : "Book added successfully!");
    });
}

document.getElementById("addBookBtn").addEventListener("click", () => {
    showBookForm();
});

document.getElementById("bookSearch").addEventListener("input", event => {
    renderBooks(event.target.value, document.getElementById("bookFilter").value);
});

document.getElementById("bookFilter").addEventListener("change", event => {
    renderBooks(document.getElementById("bookSearch").value, event.target.value);
});

// ==========================================
// STUDENT MANAGEMENT
// ==========================================

function renderStudents(search = "") {
    const tbody = document.getElementById("studentsTable");

    const filtered = data.students.filter(student =>
        `${student.id} ${student.name} ${student.email} ${student.department}`
            .toLowerCase().includes(search.toLowerCase())
    );

    if (!filtered.length) {
        tbody.innerHTML = `<tr><td colspan="6" class="empty-row">No students found.</td></tr>`;
        return;
    }

    tbody.innerHTML = filtered.map(student => `
        <tr>
            <td>${escapeHTML(student.id)}</td>
            <td>${escapeHTML(student.name)}</td>
            <td>${escapeHTML(student.email)}</td>
            <td>${escapeHTML(student.phone)}</td>
            <td>${escapeHTML(student.department)}</td>
            <td>
                <button class="action-btn"
                    data-action="edit-student"
                    data-id="${escapeHTML(student.id)}">
                    <i class="fas fa-edit"></i>
                </button>
                <button class="action-btn delete"
                    data-action="delete-student"
                    data-id="${escapeHTML(student.id)}">
                    <i class="fas fa-trash"></i>
                </button>
            </td>
        </tr>
    `).join("");
}

function showStudentForm(student = null) {
    const editing = Boolean(student);

    openModal(editing ? "Edit Student" : "Register Student", `
        <form id="studentForm">
            <div class="form-group">
                <label>Full Name</label>
                <input name="name" required maxlength="80"
                    value="${escapeHTML(student?.name || "")}">
            </div>

            <div class="form-group">
                <label>Email Address</label>
                <input name="email" type="email" required maxlength="100"
                    value="${escapeHTML(student?.email || "")}">
            </div>

            <div class="form-group">
                <label>Phone Number</label>
                <input name="phone" required maxlength="25"
                    value="${escapeHTML(student?.phone || "")}">
            </div>

            <div class="form-group">
                <label>Department</label>
                <input name="department" required maxlength="80"
                    value="${escapeHTML(student?.department || "")}">
            </div>

            <button class="primary-btn form-submit" type="submit">
                ${editing ? "Update Student" : "Register Student"}
            </button>
        </form>
    `);

    document.getElementById("studentForm").addEventListener("submit", event => {
        event.preventDefault();

        const form = new FormData(event.target);
        const name = form.get("name").trim();
        const email = form.get("email").trim();
        const phone = form.get("phone").trim();
        const department = form.get("department").trim();

        if (!name || !email || !phone || !department) {
            showToast("Please complete all fields.");
            return;
        }

        if (data.students.some(s =>
            s.email.toLowerCase() === email.toLowerCase() &&
            s.id !== student?.id
        )) {
            showToast("This email is already registered.");
            return;
        }

        if (editing) {
            const index = data.students.findIndex(s => s.id === student.id);
            if (index !== -1) {
                data.students[index] = {
                    ...data.students[index],
                    name, email, phone, department
                };
            }
        } else {
            data.students.push({
                id: generateId("ST", data.students),
                name, email, phone, department
            });
        }

        saveData();
        closeModal();
        refreshAll();
        showToast(editing ? "Student updated!" : "Student registered!");
    });
}

document.getElementById("addStudentBtn").addEventListener("click", () => {
    showStudentForm();
});

document.getElementById("studentSearch").addEventListener("input", event => {
    renderStudents(event.target.value);
});

// ==========================================
// BORROW AND RETURN
// ==========================================

function showBorrowForm() {
    const availableBooks = data.books.filter(book => {
        const borrowed = data.loans.filter(l =>
            l.bookId === book.id && l.status === "Borrowed"
        ).length;
        return book.quantity > borrowed;
    });

    if (!data.students.length || !availableBooks.length) {
        showToast("You need a registered student and an available book.");
        return;
    }

    openModal("Borrow a Book", `
        <form id="borrowForm">
            <div class="form-group">
                <label>Select Student</label>
                <select name="studentId" required>
                    <option value="">Choose Student</option>
                    ${data.students.map(student => `
                        <option value="${escapeHTML(student.id)}">
                            ${escapeHTML(student.name)}
                        </option>
                    `).join("")}
                </select>
            </div>

            <div class="form-group">
                <label>Select Book</label>
                <select name="bookId" required>
                    <option value="">Choose Book</option>
                    ${availableBooks.map(book => `
                        <option value="${escapeHTML(book.id)}">
                            ${escapeHTML(book.title)}
                        </option>
                    `).join("")}
                </select>
            </div>

            <div class="form-group">
                <label>Borrow Date</label>
                <input type="date" name="borrowDate"
                    value="${today()}" required>
            </div>

            <div class="form-group">
                <label>Due Date</label>
                <input type="date" name="dueDate"
                    value="${today()}" required>
            </div>

            <button class="primary-btn form-submit" type="submit">
                Confirm Borrowing
            </button>
        </form>
    `);

    const borrowDateInput = document.querySelector('[name="borrowDate"]');
    const dueDateInput = document.querySelector('[name="dueDate"]');

    borrowDateInput.addEventListener("change", () => {
        dueDateInput.min = borrowDateInput.value;
        if (dueDateInput.value < borrowDateInput.value) {
            dueDateInput.value = borrowDateInput.value;
        }
    });

    dueDateInput.min = today();

    document.getElementById("borrowForm").addEventListener("submit", event => {
        event.preventDefault();

        const form = new FormData(event.target);
        const studentId = form.get("studentId");
        const bookId = form.get("bookId");
        const borrowDate = form.get("borrowDate");
        const dueDate = form.get("dueDate");

        const book = data.books.find(b => b.id === bookId);
        const student = data.students.find(s => s.id === studentId);

        const borrowed = data.loans.filter(l =>
            l.bookId === bookId && l.status === "Borrowed"
        ).length;

        if (!book || !student || borrowed >= book.quantity ||
            !borrowDate || !dueDate || dueDate < borrowDate) {
            showToast("Invalid borrowing information.");
            return;
        }

        data.loans.push({
            id: generateId("LN", data.loans),
            studentId,
            bookId,
            borrowDate,
            dueDate,
            returnDate: "",
            status: "Borrowed"
        });

        saveData();
        closeModal();
        refreshAll();
        showToast("Book borrowed successfully!");
    });
}

document.getElementById("borrowBookBtn").addEventListener("click", showBorrowForm);

function renderLoans(search = "", status = "") {
    const tbody = document.getElementById("loansTable");

    const filtered = data.loans.filter(loan => {
        const student = data.students.find(s => s.id === loan.studentId);
        const book = data.books.find(b => b.id === loan.bookId);

        const text = `${loan.id} ${student?.name || ""} ${book?.title || ""}`
            .toLowerCase();

        return text.includes(search.toLowerCase()) &&
            (!status || loan.status === status);
    });

    if (!filtered.length) {
        tbody.innerHTML = `<tr><td colspan="7" class="empty-row">No transactions found.</td></tr>`;
        return;
    }

    tbody.innerHTML = filtered.map(loan => {
        const student = data.students.find(s => s.id === loan.studentId);
        const book = data.books.find(b => b.id === loan.bookId);

        const overdue = loan.status === "Borrowed" &&
            loan.dueDate < today();

        const status = loan.status === "Returned"
            ? "Returned" : overdue ? "Overdue" : "Borrowed";

        return `
            <tr>
                <td>${escapeHTML(loan.id)}</td>
                <td>${escapeHTML(student?.name || "Deleted Student")}</td>
                <td>${escapeHTML(book?.title || "Deleted Book")}</td>
                <td>${formatDate(loan.borrowDate)}</td>
                <td>${formatDate(loan.dueDate)}</td>
                <td>
                    <span class="status ${status.toLowerCase()}">${status}</span>
                </td>
                <td>
                    ${loan.status === "Borrowed" ? `
                        <button class="action-btn return"
                            data-action="return-book"
                            data-id="${escapeHTML(loan.id)}">
                            <i class="fas fa-undo"></i> Return
                        </button>
                    ` : `
                        <span style="color:#20a66b">Completed</span>
                    `}
                </td>
            </tr>
        `;
    }).join("");
}

document.getElementById("loanSearch").addEventListener("input", event => {
    renderLoans(event.target.value, document.getElementById("loanFilter").value);
});

document.getElementById("loanFilter").addEventListener("change", event => {
    renderLoans(document.getElementById("loanSearch").value, event.target.value);
});

function returnBook(id) {
    const loan = data.loans.find(l => l.id === id);

    if (!loan || loan.status !== "Borrowed") return;

    if (!confirm("Confirm that this book has been returned?")) return;

    loan.status = "Returned";
    loan.returnDate = today();

    saveData();
    refreshAll();
    showToast("Book returned successfully!");
}

// ==========================================
// CATEGORY MANAGEMENT
// ==========================================

function renderCategories() {
    const grid = document.getElementById("categoryGrid");

    grid.innerHTML = data.categories.map(category => {
        const count = data.books.filter(b => b.category === category).length;

        return `
            <div class="category-card">
                <i class="fas fa-layer-group"></i>
                <h3>${escapeHTML(category)}</h3>
                <p>${count} books in this category</p>
                <br>
                <button class="action-btn delete"
                    data-action="delete-category"
                    data-id="${escapeHTML(category)}">
                    <i class="fas fa-trash"></i> Delete
                </button>
            </div>
        `;
    }).join("") || "<p>No categories available.</p>";
}

document.getElementById("addCategoryBtn").addEventListener("click", () => {
    openModal("Add New Category", `
        <form id="categoryForm">
            <div class="form-group">
                <label>Category Name</label>
                <input name="category" maxlength="50"
                    placeholder="Enter category name" required>
            </div>
            <button class="primary-btn form-submit" type="submit">
                Add Category
            </button>
        </form>
    `);

    document.getElementById("categoryForm").addEventListener("submit", event => {
        event.preventDefault();

        const category = new FormData(event.target)
            .get("category").trim();

        if (!category) return;

        if (data.categories.some(c =>
            c.toLowerCase() === category.toLowerCase()
        )) {
            showToast("Category already exists.");
            return;
        }

        data.categories.push(category);
        saveData();
        closeModal();
        refreshAll();
        showToast("Category added successfully!");
    });
});

// ==========================================
// TABLE ACTIONS
// ==========================================

document.addEventListener("click", event => {
    const button = event.target.closest("[data-action]");
    if (!button) return;

    const {action, id} = button.dataset;

    switch (action) {
        case "edit-book":
            showBookForm(data.books.find(b => b.id === id));
            break;

        case "delete-book": {
            const activeLoan = data.loans.some(l =>
                l.bookId === id && l.status === "Borrowed"
            );

            if (activeLoan) {
                showToast("Return this book before deleting it.");
                break;
            }

            if (confirm("Are you sure you want to delete this book?")) {
                data.books = data.books.filter(b => b.id !== id);
                saveData();
                refreshAll();
                showToast("Book deleted.");
            }
            break;
        }

        case "edit-student":
            showStudentForm(data.students.find(s => s.id === id));
            break;

        case "delete-student": {
            const activeLoan = data.loans.some(l =>
                l.studentId === id && l.status === "Borrowed"
            );

            if (activeLoan) {
                showToast("This student has an active loan.");
                break;
            }

            if (confirm("Delete this student?")) {
                data.students = data.students.filter(s => s.id !== id);
                saveData();
                refreshAll();
                showToast("Student deleted.");
            }
            break;
        }

        case "return-book":
            returnBook(id);
            break;

        case "delete-category": {
            const used = data.books.some(b => b.category === id);

            if (used) {
                showToast("Move or delete books in this category first.");
                break;
            }

            if (confirm("Delete this category?")) {
                data.categories = data.categories.filter(c => c !== id);
                saveData();
                refreshAll();
                showToast("Category deleted.");
            }
            break;
        }
    }
});

// ==========================================
// DASHBOARD
// ==========================================

function updateDashboard() {
    const totalBooks = data.books.reduce((sum, book) =>
        sum + book.quantity, 0
    );

    const activeLoans = data.loans.filter(l =>
        l.status === "Borrowed"
    ).length;

    const returned = data.loans.filter(l =>
        l.status === "Returned"
    ).length;

    const overdue = data.loans.filter(l =>
        l.status === "Borrowed" && l.dueDate < today()
    ).length;

    const available = Math.max(0, totalBooks - activeLoans);

    document.getElementById("totalBooks").textContent = totalBooks;
    document.getElementById("totalStudents").textContent = data.students.length;
    document.getElementById("borrowedBooks").textContent = activeLoans;
    document.getElementById("availableBooks").textContent = available;

    document.getElementById("activeLoans").textContent = activeLoans;
    document.getElementById("returnedLoans").textContent = returned;
    document.getElementById("overdueLoans").textContent = overdue;

    const recent = [...data.books].slice(-5).reverse();

    document.getElementById("recentBooksTable").innerHTML =
        recent.map(book => {
            const borrowed = data.loans.filter(l =>
                l.bookId === book.id && l.status === "Borrowed"
            ).length;

            const available = book.quantity > borrowed;

            return `
                <tr>
                    <td>${escapeHTML(book.title)}</td>
                    <td>${escapeHTML(book.author)}</td>
                    <td>${escapeHTML(book.category)}</td>
                    <td>
                        <span class="status ${available ? "available" : "borrowed"}">
                            ${available ? "Available" : "Unavailable"}
                        </span>
                    </td>
                </tr>
            `;
        }).join("") || `<tr><td colspan="4" class="empty-row">No books added yet.</td></tr>`;

    document.getElementById("overviewContent").innerHTML = `
        <div>
            <div class="overview-label">
                <span>Available Books</span>
                <strong>${available}</strong>
            </div>
            <div class="progress-track">
                <div class="progress-fill"
                    style="width:${totalBooks ? available / totalBooks * 100 : 0}%">
                </div>
            </div>
        </div>

        <div>
            <div class="overview-label">
                <span>Borrowed Books</span>
                <strong>${activeLoans}</strong>
            </div>
            <div class="progress-track">
                <div class="progress-fill"
                    style="width:${totalBooks ? activeLoans / totalBooks * 100 : 0}%;background:#ed9b35">
                </div>
            </div>
        </div>

        <div>
            <div class="overview-label">
                <span>Returned Transactions</span>
                <strong>${returned}</strong>
            </div>
            <div class="progress-track">
                <div class="progress-fill"
                    style="width:${data.loans.length ? returned / data.loans.length * 100 : 0}%;background:#20a66b">
                </div>
            </div>
        </div>
    `;
}

// ==========================================
// REPORTS
// ==========================================

function updateReports() {
    document.getElementById("reportBooks").textContent =
        data.books.reduce((sum, b) => sum + b.quantity, 0);

    document.getElementById("reportStudents").textContent =
        data.students.length;

    document.getElementById("reportReturns").textContent =
        data.loans.filter(l => l.status === "Returned").length;

    document.getElementById("reportLoans").textContent =
        data.loans.length;

    document.getElementById("categoryReport").innerHTML =
        data.categories.map(category => {
            const count = data.books
                .filter(b => b.category === category)
                .reduce((sum, b) => sum + b.quantity, 0);

            const total = data.books.reduce((sum, b) =>
                sum + b.quantity, 0
            );

            return `
                <div style="margin-top:20px">
                    <div class="overview-label">
                        <span>${escapeHTML(category)}</span>
                        <strong>${count} books</strong>
                    </div>
                    <div class="progress-track">
                        <div class="progress-fill"
                            style="width:${total ? count / total * 100 : 0}%">
                        </div>
                    </div>
                </div>
            `;
        }).join("") || "<p>No categories available.</p>";
}

// ==========================================
// EXPORT CSV
// ==========================================

function downloadCSV(filename, rows) {
    const csv = rows.map(row =>
        row.map(value =>
            `"${String(value ?? "").replace(/"/g, '""')}"`
        ).join(",")
    ).join("\r\n");

    const blob = new Blob(["\uFEFF" + csv], {
        type: "text/csv;charset=utf-8;"
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = filename;
    link.click();

    URL.revokeObjectURL(url);
}

document.getElementById("exportReportBtn").addEventListener("click", () => {
    const rows = [
        ["Transaction ID", "Student", "Book", "Borrow Date", "Due Date", "Return Date", "Status"],
        ...data.loans.map(loan => [
            loan.id,
            data.students.find(s => s.id === loan.studentId)?.name || "Deleted Student",
            data.books.find(b => b.id === loan.bookId)?.title || "Deleted Book",
            loan.borrowDate,
            loan.dueDate,
            loan.returnDate,
            loan.status
        ])
    ];

    downloadCSV("library-report.csv", rows);
    showToast("Report exported successfully!");
});

// ==========================================
// SETTINGS AND BACKUP
// ==========================================

function loadSettings() {
    document.getElementById("libraryName").value =
        data.settings.libraryName;

    document.getElementById("adminName").value =
        data.settings.adminName;
}

document.getElementById("saveSettingsBtn").addEventListener("click", () => {
    const libraryName = document.getElementById("libraryName").value.trim();
    const adminName = document.getElementById("adminName").value.trim();

    if (!libraryName || !adminName) {
        showToast("Please complete the settings.");
        return;
    }

    data.settings.libraryName = libraryName;
    data.settings.adminName = adminName;

    saveData();
    document.querySelector(".brand h2").textContent = libraryName;
    document.querySelector(".admin-profile strong").textContent = adminName;

    showToast("Settings saved successfully!");
});

function backupData() {
    const blob = new Blob(
        [JSON.stringify(data, null, 2)],
        {type: "application/json"}
    );

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "smart-library-backup.json";
    link.click();

    URL.revokeObjectURL(url);
    showToast("Backup downloaded!");
}

document.getElementById("backupBtn").addEventListener("click", backupData);

document.getElementById("resetDataBtn").addEventListener("click", () => {
    const answer = confirm(
        "This will delete all library records and restore the sample data. Continue?"
    );

    if (!answer) return;

    data = structuredClone(defaultData);
    saveData();
    loadSettings();
    refreshAll();

    document.querySelector(".brand h2").textContent =
        data.settings.libraryName;

    document.querySelector(".admin-profile strong").textContent =
        data.settings.adminName;

    showToast("Library data has been reset.");
});

// ==========================================
// REFRESH EVERYTHING
// ==========================================

function refreshAll() {
    updateDashboard();
    renderBooks(
        document.getElementById("bookSearch").value,
        document.getElementById("bookFilter").value
    );
    renderStudents(document.getElementById("studentSearch").value);
    renderLoans(
        document.getElementById("loanSearch").value,
        document.getElementById("loanFilter").value
    );
    renderCategories();
    updateReports();

    document.getElementById("bookFilter").innerHTML =
        '<option value="">All Categories</option>' +
        getCategoryOptions();

    document.getElementById("bookFilter").value =
        document.getElementById("bookFilter").value;
}

// ==========================================
// START APPLICATION
// ==========================================

function initializeApp() {
    loadData();

    document.getElementById("currentDate").textContent =
        new Date().toLocaleDateString("en-US", {
            weekday: "short",
            year: "numeric",
            month: "short",
            day: "numeric"
        });

    loadSettings();

    document.querySelector(".brand h2").textContent =
        data.settings.libraryName;

    document.querySelector(".admin-profile strong").textContent =
        data.settings.adminName;

    refreshAll();
}

initializeApp();

