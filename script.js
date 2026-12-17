
// ==========================================
// FINTRACK - PERSONAL FINANCE TRACKER
// Developed by Amalkrishna A M
// ==========================================

// 1. Load saved data

function loadData(key, fallback) {
    try {
        return JSON.parse(localStorage.getItem(key)) ?? fallback;
    } catch {
        return fallback;
    }
}

let transactions = loadData("fintrack_transactions", []);
let budgets = loadData("fintrack_budgets", {});

let editingId = null;
let expenseChart = null;


// 2. Select HTML elements

const form = document.getElementById("transaction-form");
const description = document.getElementById("description");
const amount = document.getElementById("amount");
const type = document.getElementById("type");
const category = document.getElementById("category");
const date = document.getElementById("date");

const transactionList = document.getElementById("transaction-list");
const search = document.getElementById("search");

const budgetInput = document.getElementById("budget");
const budgetStatus = document.getElementById("budget-status");
const budgetProgress = document.getElementById("budget-progress");


// 3. Date and currency functions

function today() {
    const now = new Date();

    return `${now.getFullYear()}-${String(
        now.getMonth() + 1
    ).padStart(2, "0")}-${String(
        now.getDate()
    ).padStart(2, "0")}`;
}

function currentMonth() {
    return today().slice(0, 7);
}

date.value = today();

function currency(value) {
    return new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR"
    }).format(value);
}


// 4. Save data automatically

function saveData() {
    try {
        localStorage.setItem(
            "fintrack_transactions",
            JSON.stringify(transactions)
        );

        localStorage.setItem(
            "fintrack_budgets",
            JSON.stringify(budgets)
        );
    } catch {
        alert("Unable to save data in this browser.");
    }
}


// 5. Add or update transactions

form.addEventListener("submit", function(event) {

    event.preventDefault();

    const transactionAmount = Number(amount.value);

    if (
        !description.value.trim() ||
        !Number.isFinite(transactionAmount) ||
        transactionAmount <= 0 ||
        !date.value
    ) {
        alert("Please enter valid transaction details.");
        return;
    }

    const transaction = {
        id: editingId ?? (
            globalThis.crypto?.randomUUID?.() ??
            `${Date.now()}-${Math.random()}`
        ),
        description: description.value.trim(),
        amount: Math.round(transactionAmount * 100) / 100,
        type: type.value,
        category: category.value,
        date: date.value
    };

    if (editingId !== null) {

        transactions = transactions.map(item =>
            item.id === editingId ? transaction : item
        );

    } else {

        transactions.push(transaction);

    }

    resetForm();
    saveData();
    updateDashboard();

});


// 6. Reset transaction form

function resetForm() {

    editingId = null;

    form.reset();

    date.value = today();

    form.querySelector("button").textContent =
        "+ Add Transaction";

}


// 7. Calculate financial summary

function updateSummary() {

    let income = 0;
    let expenses = 0;

    transactions.forEach(transaction => {

        if (transaction.type === "income") {

            income += transaction.amount;

        } else {

            expenses += transaction.amount;

        }

    });

    const balance = income - expenses;

    const savingsRate = income > 0
        ? (balance / income) * 100
        : 0;

    document.getElementById("income").textContent =
        currency(income);

    document.getElementById("expense").textContent =
        currency(expenses);

    document.getElementById("balance").textContent =
        currency(balance);

    document.getElementById("savings").textContent =
        income > 0 ? savingsRate.toFixed(1) + "%" : "N/A";

}


// 8. Display transaction history

function displayTransactions() {

    transactionList.replaceChildren();

    const keyword = search.value.toLowerCase().trim();

    const filteredTransactions = transactions
        .filter(transaction => {

            return [
                transaction.description,
                transaction.category,
                transaction.type,
                transaction.date,
                transaction.amount
            ].some(value =>
                String(value).toLowerCase().includes(keyword)
            );

        })
        .sort((a, b) => b.date.localeCompare(a.date));


    if (filteredTransactions.length === 0) {

        const row = document.createElement("tr");
        const cell = document.createElement("td");

        cell.colSpan = 6;
        cell.style.textAlign = "center";
        cell.style.color = "#b4a7cf";
        cell.textContent = "No transactions found.";

        row.appendChild(cell);
        transactionList.appendChild(row);

        return;

    }


    filteredTransactions.forEach(transaction => {

        const row = document.createElement("tr");

        const values = [
            transaction.date,
            transaction.description,
            transaction.category,
            transaction.type,
            (transaction.type === "income" ? "+" : "-") +
                currency(transaction.amount)
        ];

        values.forEach((value, index) => {

            const cell = document.createElement("td");

            cell.textContent = value;

            if (index === 4) {

                cell.className =
                    transaction.type === "income"
                    ? "income-text"
                    : "expense-text";

            }

            row.appendChild(cell);

        });


        // Edit button

        const actionCell = document.createElement("td");

        const editButton = document.createElement("button");

        editButton.textContent = "Edit";
        editButton.className = "edit-btn";

        editButton.addEventListener("click", () => {
            editTransaction(transaction.id);
        });


        // Delete button

        const deleteButton = document.createElement("button");

        deleteButton.textContent = "Delete";
        deleteButton.className = "delete-btn";

        deleteButton.addEventListener("click", () => {
            deleteTransaction(transaction.id);
        });

        actionCell.append(editButton, deleteButton);

        row.appendChild(actionCell);

        transactionList.appendChild(row);

    });

}


// 9. Delete transaction

function deleteTransaction(id) {

    if (!confirm("Delete this transaction?")) {
        return;
    }

    transactions = transactions.filter(
        transaction => transaction.id !== id
    );

    if (editingId === id) {
        resetForm();
    }

    saveData();
    updateDashboard();

}


// 10. Edit transaction

function editTransaction(id) {

    const transaction = transactions.find(
        item => item.id === id
    );

    if (!transaction) {
        return;
    }

    description.value = transaction.description;
    amount.value = transaction.amount;
    type.value = transaction.type;
    category.value = transaction.category;
    date.value = transaction.date;

    editingId = id;

    form.querySelector("button").textContent =
        "Update Transaction";

    form.scrollIntoView({
        behavior: "smooth",
        block: "center"
    });

}


// 11. Set monthly budget

document.getElementById("set-budget")
    .addEventListener("click", function() {

        const value = Number(budgetInput.value);

        if (!Number.isFinite(value) || value <= 0) {

            alert("Please enter a valid budget.");
            return;

        }

        budgets[currentMonth()] = value;

        saveData();
        updateBudget();

    });


// 12. Calculate monthly expenses

function monthlyExpenses() {

    return transactions
        .filter(transaction =>
            transaction.type === "expense" &&
            transaction.date.startsWith(currentMonth())
        )
        .reduce(
            (total, transaction) =>
                total + transaction.amount,
            0
        );

}


// 13. Update budget progress

function updateBudget() {

    const monthlyBudget = Number(
        budgets[currentMonth()] || 0
    );

    const expenses = monthlyExpenses();

    if (monthlyBudget <= 0) {

        budgetStatus.textContent =
            "No budget set for this month.";

        budgetStatus.style.color = "#b4a7cf";
        budgetProgress.style.width = "0%";

        return;

    }

    const percentage =
        (expenses / monthlyBudget) * 100;

    budgetProgress.style.width =
        Math.min(percentage, 100) + "%";

    budgetStatus.textContent =
        currency(expenses) + " / " +
        currency(monthlyBudget) +
        " (" + percentage.toFixed(1) + "% used)";


    if (percentage > 100) {

        budgetProgress.style.background = "#fb7185";

        budgetStatus.style.color = "#fb7185";

        budgetStatus.textContent +=
            " — Budget exceeded!";

    } else if (percentage >= 80) {

        budgetProgress.style.background = "#fbbf24";

        budgetStatus.style.color = "#fbbf24";

        budgetStatus.textContent +=
            " — Approaching limit";

    } else {

        budgetProgress.style.background = "#a78bfa";

        budgetStatus.style.color = "#34d399";

    }

}


// 14. Expense breakdown chart

function updateChart() {

    const categories = {};

    transactions.forEach(transaction => {

        if (transaction.type === "expense") {

            categories[transaction.category] =
                (categories[transaction.category] || 0)
                + transaction.amount;

        }

    });

    const labels = Object.keys(categories);
    const values = Object.values(categories);

    const canvas = document.getElementById("expense-chart");

    if (expenseChart) {

        expenseChart.destroy();

    }

    if (typeof Chart === "undefined") {

        canvas.style.display = "none";
        return;

    }

    const hasExpenses = values.length > 0;

    expenseChart = new Chart(canvas, {

        type: "doughnut",

        data: {

            labels: hasExpenses
                ? labels
                : ["No expenses yet"],

            datasets: [{

                data: hasExpenses ? values : [1],

                backgroundColor: hasExpenses
                    ? [
                        "#a78bfa",
                        "#34d399",
                        "#fb7185",
                        "#fbbf24",
                        "#60a5fa",
                        "#f472b6",
                        "#2dd4bf",
                        "#fb923c",
                        "#818cf8",
                        "#a3e635"
                    ]
                    : ["#41335b"],

                borderColor: "#251b3d",
                borderWidth: 3,
                hoverOffset: 8

            }]

        },

        options: {

            responsive: true,

            cutout: "70%",

            plugins: {

                legend: {

                    position: "bottom",

                    labels: {

                        color: "#f5f3ff",
                        padding: 18,
                        usePointStyle: true

                    }

                },

                tooltip: {

                    enabled: hasExpenses,

                    callbacks: {

                        label: function(context) {

                            return context.label + ": " +
                                currency(context.raw);

                        }

                    }

                }

            }

        }

    });

}


// 15. Search transactions

search.addEventListener(
    "input",
    displayTransactions
);


// 16. Export financial records as CSV

function csvCell(value) {

    let text = String(value);

    // Prevent spreadsheet formula injection

    if (/^[\s]*[=+\-@]/.test(text)) {

        text = "'" + text;

    }

    return '"' + text.replace(/"/g, '""') + '"';

}

document.getElementById("export-csv")
    .addEventListener("click", function() {

        if (transactions.length === 0) {

            alert("No transactions available to export.");
            return;

        }

        const rows = [

            [
                "Date",
                "Description",
                "Category",
                "Type",
                "Amount (INR)"
            ],

            ...transactions.map(transaction => [

                transaction.date,
                transaction.description,
                transaction.category,
                transaction.type,
                transaction.amount.toFixed(2)

            ])

        ];

        const csv = rows
            .map(row => row.map(csvCell).join(","))
            .join("\r\n");

        const blob = new Blob(
            ["\uFEFF", csv],
            { type: "text/csv;charset=utf-8;" }
        );

        const url = URL.createObjectURL(blob);

        const link = document.createElement("a");

        link.href = url;

        link.download =
            "FinTrack_Report_" + today() + ".csv";

        document.body.appendChild(link);

        link.click();

        link.remove();

        setTimeout(() => URL.revokeObjectURL(url), 1000);

    });


// 17. Update entire dashboard

function updateDashboard() {

    updateSummary();
    displayTransactions();
    updateBudget();
    updateChart();

}


// 18. Initialize application

budgetInput.value = budgets[currentMonth()] || "";

updateDashboard();
