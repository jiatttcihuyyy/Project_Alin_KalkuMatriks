const matrixAContainer = document.getElementById("matrixA");
const matrixBContainer = document.getElementById("matrixB");
const matrixControls = {
    A: {
        container: matrixAContainer,
        rowsSelect: document.getElementById("matrixARows"),
        columnsSelect: document.getElementById("matrixAColumns"),
        rows: 3,
        columns: 3,
        values: Array.from({ length: 3 }, () => Array(3).fill("0"))
    },
    B: {
        container: matrixBContainer,
        rowsSelect: document.getElementById("matrixBRows"),
        columnsSelect: document.getElementById("matrixBColumns"),
        rows: 3,
        columns: 3,
        values: Array.from({ length: 3 }, () => Array(3).fill("0"))
    }
};
const resultTitle = document.getElementById("resultTitle");
const message = document.getElementById("message");
const resultContainer = document.getElementById("result");
const stepsContainer = document.getElementById("steps");
const inverseMethodSelect = document.getElementById("inverseMethod");
let activeOperation = null;
let activeMatrixTarget = "A";

function populateDimensionSelect(select, selectedValue) {
    for (let size = 1; size <= 5; size++) {
        const option = document.createElement("option");
        option.value = String(size);
        option.textContent = String(size);
        option.selected = size === selectedValue;
        select.appendChild(option);
    }
}

function normalizeMatrixInputPart(value) {
    let cleaned = value.replace(/[^\d.,-]/g, "");
    const isNegative = cleaned.startsWith("-");
    cleaned = cleaned.replace(/-/g, "");

    const decimalIndex = cleaned.search(/[.,]/);
    if (decimalIndex !== -1) {
        cleaned = cleaned.slice(0, decimalIndex + 1) +
            cleaned.slice(decimalIndex + 1).replace(/[.,]/g, "");
    }

    return (isNegative ? "-" : "") + cleaned;
}

function sanitizeMatrixInput(value) {
    const normalized = value.replace(/−/g, "-").replace(/[^\d.,/-]/g, "");
    const slashIndex = normalized.indexOf("/");
    if (slashIndex === -1) {
        return normalizeMatrixInputPart(normalized);
    }

    return normalizeMatrixInputPart(normalized.slice(0, slashIndex)) + "/" +
        normalizeMatrixInputPart(normalized.slice(slashIndex + 1));
}

function attachNumberInputSanitizer(input) {
    input.addEventListener("input", function () {
        const original = this.value;
        const cleaned = sanitizeMatrixInput(original);
        if (cleaned !== original) {
            const cursor = this.selectionStart;
            const sanitizedPrefix = sanitizeMatrixInput(original.slice(0, cursor));
            this.value = cleaned;
            const nextCursor = Math.min(cleaned.length, sanitizedPrefix.length);
            this.setSelectionRange(nextCursor, nextCursor);
        }
    });
}

function populateIndexSelect(select, maximum) {
    const selectedValue = Math.min(Number(select.value) || 1, maximum);
    select.innerHTML = "";
    for (let index = 1; index <= maximum; index++) {
        const option = document.createElement("option");
        option.value = String(index);
        option.textContent = String(index);
        option.selected = index === selectedValue;
        select.appendChild(option);
    }
}

function createMatrixInputs(container, name, rows, columns, values) {
    container.innerHTML = "";
    container.style.setProperty("--columns", columns);

    for (let row = 0; row < rows; row++) {
        for (let column = 0; column < columns; column++) {
            const input = document.createElement("input");
            input.className = "matrix-input";
            input.type = "text";
            input.inputMode = "text";
            input.value = values[row]?.[column] ?? "0";
            input.spellcheck = false;
            input.setAttribute("aria-label", "Matriks " + name + ", baris " + (row + 1) + ", kolom " + (column + 1));
            input.addEventListener("focus", function () {
                if (this.value === "0") {
                    this.select();
                }
            });
            input.addEventListener("keydown", function (event) {
                if (event.key !== "Enter") {
                    return;
                }

                event.preventDefault();
                const inputs = document.querySelectorAll(".matrix-input");
                const currentIndex = Array.prototype.indexOf.call(inputs, this);
                const nextInput = inputs[currentIndex + 1];
                if (nextInput) {
                    nextInput.focus();
                }
            });
            attachNumberInputSanitizer(input);
            container.appendChild(input);
        }
    }
}

function createMatrix(container, rows, columns, name) {
    const inputs = container.querySelectorAll("input");
    const matrix = [];

    for (let row = 0; row < rows; row++) {
        matrix[row] = [];
        for (let column = 0; column < columns; column++) {
            const input = inputs[row * columns + column];
            const rawValue = input.value.trim();
            let value;

            if (rawValue === "") {
                value = 0;
            } else if (rawValue.includes("/")) {
                const parts = rawValue.split("/");
                const numerator = Number(parts[0].trim().replace(",", "."));
                const denominator = Number(parts[1].trim().replace(",", "."));
                if (parts.length !== 2 || parts[0].trim() === "" || parts[1].trim() === "" ||
                    !Number.isFinite(numerator) || !Number.isFinite(denominator)) {
                    input.focus();
                    input.select();
                    throw new Error(
                        "Pecahan di matriks " + name + ", baris " + (row + 1) + ", kolom " + (column + 1) +
                        " harus memiliki pembilang dan penyebut yang valid."
                    );
                }
                if (denominator === 0) {
                    input.focus();
                    input.select();
                    throw new Error(
                        "Penyebut pecahan di matriks " + name + ", baris " + (row + 1) + ", kolom " +
                        (column + 1) + " tidak boleh 0."
                    );
                }
                value = numerator / denominator;
            } else {
                value = Number(rawValue.replace(",", "."));
            }

            if (!Number.isFinite(value)) {
                input.focus();
                input.select();
                throw new Error(
                    "Matriks " + name + ", baris " + (row + 1) + ", kolom " + (column + 1) +
                    " harus berisi angka yang valid."
                );
            }
            matrix[row][column] = value;
        }
    }

    return matrix;
}

function readMatrixInputValues(container, rows, columns) {
    const inputs = container.querySelectorAll("input");
    const values = [];
    for (let row = 0; row < rows; row++) {
        values[row] = [];
        for (let column = 0; column < columns; column++) {
            values[row][column] = inputs[row * columns + column].value;
        }
    }
    return values;
}

function showMatrix(matrix) {
    const table = document.createElement("table");
    table.className = "result-matrix";
    const body = document.createElement("tbody");

    for (let row = 0; row < matrix.length; row++) {
        const tableRow = document.createElement("tr");
        for (let column = 0; column < matrix[row].length; column++) {
            const cell = document.createElement("td");
            appendTextWithFractions(cell, formatNumber(matrix[row][column]));
            tableRow.appendChild(cell);
        }
        body.appendChild(tableRow);
    }

    table.appendChild(body);
    resultContainer.appendChild(table);
}

function showSteps(title, lines) {
    const section = document.createElement("div");
    section.className = "steps";
    const heading = document.createElement("h3");
    heading.textContent = title;
    section.appendChild(heading);

    for (let i = 0; i < lines.length; i++) {
        const line = document.createElement("p");
        line.className = "step-line";
        appendTextWithFractions(line, lines[i]);
        section.appendChild(line);
    }

    stepsContainer.appendChild(section);
}

function appendTextWithFractions(element, text) {
    const matrixPattern = /\[\s*\[[^\]]*\](?:\s*,\s*\[[^\]]*\])*\s*\]/g;
    let lastIndex = 0;
    let matrixMatch;

    while ((matrixMatch = matrixPattern.exec(text)) !== null) {
        appendFractions(element, text.slice(lastIndex, matrixMatch.index));
        appendInlineMatrix(element, matrixMatch[0]);
        lastIndex = matrixPattern.lastIndex;
    }

    appendFractions(element, text.slice(lastIndex));
}

function appendFractions(element, text) {
    const fractionPattern = /([−-]?\d+)\/(\d+)/g;
    let lastIndex = 0;
    let match;

    while ((match = fractionPattern.exec(text)) !== null) {
        element.appendChild(document.createTextNode(text.slice(lastIndex, match.index)));

        const fraction = document.createElement("span");
        fraction.className = "fraction";
        const numerator = document.createElement("span");
        numerator.className = "fraction-numerator";
        numerator.textContent = match[1];
        const denominator = document.createElement("span");
        denominator.className = "fraction-denominator";
        denominator.textContent = match[2];
        fraction.append(numerator, denominator);
        element.appendChild(fraction);

        lastIndex = fractionPattern.lastIndex;
    }

    element.appendChild(document.createTextNode(text.slice(lastIndex)));
}

function appendInlineMatrix(element, matrixText) {
    const matrix = document.createElement("span");
    matrix.className = "inline-matrix";
    const openingBracket = document.createElement("span");
    openingBracket.className = "matrix-bracket";
    openingBracket.textContent = "[";
    matrix.appendChild(openingBracket);

    const table = document.createElement("table");
    table.className = "inline-matrix-table";
    const body = document.createElement("tbody");
    const rowPattern = /\[([^\[\]]*)\]/g;
    let rowMatch;

    while ((rowMatch = rowPattern.exec(matrixText)) !== null) {
        const tableRow = document.createElement("tr");
        const dividerIndex = rowMatch[1].indexOf("|");
        const values = dividerIndex === -1
            ? rowMatch[1].split(",")
            : rowMatch[1].slice(0, dividerIndex).split(",").concat(rowMatch[1].slice(dividerIndex + 1).split(","));
        const dividerColumn = dividerIndex === -1
            ? -1
            : rowMatch[1].slice(0, dividerIndex).split(",").length;

        values.forEach(function (value, columnIndex) {
            const cell = document.createElement("td");
            if (columnIndex === dividerColumn) {
                cell.className = "augmented-divider";
            }
            appendTextWithFractions(cell, value.trim());
            tableRow.appendChild(cell);
        });
        body.appendChild(tableRow);
    }

    table.appendChild(body);
    matrix.appendChild(table);

    const closingBracket = document.createElement("span");
    closingBracket.className = "matrix-bracket";
    closingBracket.textContent = "]";
    matrix.appendChild(closingBracket);
    element.appendChild(matrix);
}

function showInitialMatrices(entries) {
    const lines = entries.map(function (entry) {
        return entry.label + " = " + formatMatrixInline(entry.matrix);
    });
    showSteps("Matriks awal", lines);
}

function resetResult(title, text) {
    resultTitle.textContent = title;
    message.textContent = text;
    message.className = "message";
    resultContainer.innerHTML = "";
    stepsContainer.innerHTML = "";
}

function showError(text) {
    message.textContent = text;
    message.className = "message error";
}

function clearMatrices() {
    const inputs = document.querySelectorAll(".matrix-input");
    for (let i = 0; i < inputs.length; i++) {
        inputs[i].value = "0";
    }
    resetOperationSelection();
    resetResult("Hasil akan muncul di sini", "Matriks sudah dibersihkan. Pilih operasi untuk menghitung lagi.");
}

function resetOperationSelection() {
    activeOperation = null;
    activeMatrixTarget = "A";
    inverseMethodSelect.value = "adjoint";
    inverseMethodSelect.disabled = true;
    document.querySelectorAll("[data-operation]").forEach(function (button) {
        button.classList.remove("active");
    });
}

function renderMatrices() {
    Object.keys(matrixControls).forEach(function (name) {
        const matrix = matrixControls[name];
        createMatrixInputs(matrix.container, name, matrix.rows, matrix.columns, matrix.values);
    });
    resetOperationSelection();
    resetResult("Hasil akan muncul di sini", "Isi matriks, lalu pilih operasi yang ingin dihitung.");
}

function handleDimensionChange(name) {
    Object.keys(matrixControls).forEach(function (matrixName) {
        const matrix = matrixControls[matrixName];
        matrix.values = readMatrixInputValues(matrix.container, matrix.rows, matrix.columns);
    });

    const changedMatrix = matrixControls[name];
    changedMatrix.rows = Number(changedMatrix.rowsSelect.value);
    changedMatrix.columns = Number(changedMatrix.columnsSelect.value);
    changedMatrix.values = Array.from({ length: changedMatrix.rows }, function (_, row) {
        return Array.from({ length: changedMatrix.columns }, function (_, column) {
            return changedMatrix.values[row]?.[column] ?? "0";
        });
    });
    populateIndexSelect(document.getElementById("matrix" + name + "CofactorRow"), changedMatrix.rows);
    populateIndexSelect(document.getElementById("matrix" + name + "CofactorColumn"), changedMatrix.columns);

    renderMatrices();
}

Object.keys(matrixControls).forEach(function (name) {
    const matrix = matrixControls[name];
    populateDimensionSelect(matrix.rowsSelect, matrix.rows);
    populateDimensionSelect(matrix.columnsSelect, matrix.columns);
    populateIndexSelect(document.getElementById("matrix" + name + "CofactorRow"), matrix.rows);
    populateIndexSelect(document.getElementById("matrix" + name + "CofactorColumn"), matrix.columns);
    matrix.rowsSelect.addEventListener("change", function () {
        handleDimensionChange(name);
    });
    matrix.columnsSelect.addEventListener("change", function () {
        handleDimensionChange(name);
    });
});

document.querySelectorAll(".scalar-value").forEach(function (input) {
    input.addEventListener("focus", function () {
        this.select();
    });
    attachNumberInputSanitizer(input);
});
